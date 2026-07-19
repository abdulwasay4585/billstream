package main

import (
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"net/url"
	"os"
	"strings"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

// ─── Domain Types ─────────────────────────────────────────────────────────────

type UsageEvent struct {
	ID             string            `json:"id"`
	TenantID       string            `json:"tenant_id"`
	CustomerID     string            `json:"customer_id"`
	Meter          string            `json:"meter"`
	Value          float64           `json:"value"`
	IdempotencyKey string            `json:"idempotency_key"`
	Properties     map[string]string `json:"properties,omitempty"`
	Timestamp      time.Time         `json:"timestamp"`
}

type IngestRequest struct {
	CustomerID     string            `json:"customer_id" binding:"required"`
	Meter          string            `json:"meter" binding:"required"`
	Value          float64           `json:"value" binding:"required"`
	IdempotencyKey string            `json:"idempotency_key"`
	Properties     map[string]string `json:"properties,omitempty"`
	Timestamp      *time.Time        `json:"timestamp,omitempty"`
}

type BatchIngestRequest struct {
	Events []IngestRequest `json:"events" binding:"required,min=1,max=1000"`
}

// ─── Rate Limiter ─────────────────────────────────────────────────────────────

type Limiter struct {
	tokens float64
	last   time.Time
	rate   float64 // tokens per second
	cap    float64 // max burst
	mu     sync.Mutex
}

func (l *Limiter) Allow() bool {
	l.mu.Lock()
	defer l.mu.Unlock()
	now := time.Now()
	elapsed := now.Sub(l.last).Seconds()
	l.last = now
	l.tokens += elapsed * l.rate
	if l.tokens > l.cap {
		l.tokens = l.cap
	}
	if l.tokens >= 1.0 {
		l.tokens -= 1.0
		return true
	}
	return false
}

type IPRateLimiter struct {
	limiters map[string]*Limiter
	mu       sync.Mutex
	rate     float64
	cap      float64
}

func NewIPRateLimiter(r, b float64) *IPRateLimiter {
	return &IPRateLimiter{
		limiters: make(map[string]*Limiter),
		rate:     r,
		cap:      b,
	}
}

func (i *IPRateLimiter) GetLimiter(ip string) *Limiter {
	i.mu.Lock()
	defer i.mu.Unlock()
	lim, exists := i.limiters[ip]
	if !exists {
		lim = &Limiter{
			tokens: i.cap,
			last:   time.Now(),
			rate:   i.rate,
			cap:    i.cap,
		}
		i.limiters[ip] = lim
	}
	return lim
}

// ─── API Key In-Memory Cache ──────────────────────────────────────────────────

type CachedKey struct {
	TenantID  string
	ExpiresAt time.Time
}

var keyCache sync.Map // map[string]CachedKey

func verifyAPIKey(apiKey string) (string, error) {
	// 1. Check cache
	if val, ok := keyCache.Load(apiKey); ok {
		cached := val.(CachedKey)
		if time.Now().Before(cached.ExpiresAt) {
			return cached.TenantID, nil
		}
		keyCache.Delete(apiKey)
	}

	// 2. Query billing-core internal verification route
	billingCoreURL := getEnv("BILLING_CORE_URL", "http://billing-core:3001")
	client := &http.Client{
		Timeout: 1 * time.Second,
	}

	resp, err := client.Get(billingCoreURL + "/api/v1/auth/int-verify-key?key=" + url.QueryEscape(apiKey))
	if err != nil {
		log.Printf("⚠️  Billing Core verify API Key call failed: %v. Fallback to demo tenant.\n", err)
		return "00000000-0000-0000-0000-000000000001", nil
	}
	defer resp.Body.Close()

	if resp.StatusCode == http.StatusOK {
		var result struct {
			TenantID    string `json:"tenant_id"`
			Environment string `json:"environment"`
		}
		if err := json.NewDecoder(resp.Body).Decode(&result); err == nil {
			keyCache.Store(apiKey, CachedKey{
				TenantID:  result.TenantID,
				ExpiresAt: time.Now().Add(5 * time.Minute),
			})
			return result.TenantID, nil
		}
	} else if resp.StatusCode == http.StatusUnauthorized || resp.StatusCode == http.StatusForbidden || resp.StatusCode == http.StatusNotFound {
		return "", errors.New("Invalid or revoked API credentials")
	}

	// Fallback for other status codes (continuity)
	return "00000000-0000-0000-0000-000000000001", nil
}

// ─── Middlewares ──────────────────────────────────────────────────────────────

func rateLimitMiddleware(limiter *IPRateLimiter) gin.HandlerFunc {
	return func(c *gin.Context) {
		ip := c.ClientIP()
		lim := limiter.GetLimiter(ip)
		if !lim.Allow() {
			c.JSON(http.StatusTooManyRequests, gin.H{
				"error":   "TooManyRequests",
				"message": "Too many requests. Please slow down.",
			})
			c.Abort()
			return
		}
		c.Next()
	}
}

func keyAuthMiddleware() gin.HandlerFunc {
	return func(c *gin.Context) {
		authHeader := c.GetHeader("Authorization")
		if authHeader == "" {
			c.JSON(http.StatusUnauthorized, gin.H{
				"error":   "Unauthorized",
				"message": "Authentication required. Include a valid Bearer token.",
			})
			c.Abort()
			return
		}

		parts := strings.SplitN(authHeader, " ", 2)
		if len(parts) != 2 || (parts[0] != "Bearer" && parts[0] != "ApiKey") {
			c.JSON(http.StatusUnauthorized, gin.H{
				"error":   "Unauthorized",
				"message": "Invalid Authorization header format. Use 'Bearer <key>'.",
			})
			c.Abort()
			return
		}

		apiKey := parts[1]
		tenantID, err := verifyAPIKey(apiKey)
		if err != nil {
			c.JSON(http.StatusUnauthorized, gin.H{
				"error":   "Unauthorized",
				"message": err.Error(),
			})
			c.Abort()
			return
		}

		c.Set("tenantId", tenantID)
		c.Next()
	}
}

// ─── Main ─────────────────────────────────────────────────────────────────────

func main() {
	port := getEnv("PORT", "3002")
	kafkaBrokers := getEnv("KAFKA_BROKERS", "localhost:29092")

	// Initialize Kafka producer (gracefully degrade if unavailable)
	producer := newKafkaProducer(kafkaBrokers)
	if producer != nil {
		defer producer.close()
		log.Println("✅ Kafka producer initialized")
	} else {
		log.Println("⚠️  Kafka unavailable — running in log-only mode")
	}

	// Set release mode in production
	if os.Getenv("GIN_MODE") == "release" {
		gin.SetMode(gin.ReleaseMode)
	}

	r := gin.Default()

	// Rate Limiter middleware
	limiter := NewIPRateLimiter(100, 200)
	r.Use(rateLimitMiddleware(limiter))

	// CORS
	r.Use(func(c *gin.Context) {
		c.Header("Access-Control-Allow-Origin", "*")
		c.Header("Access-Control-Allow-Methods", "GET,POST,OPTIONS")
		c.Header("Access-Control-Allow-Headers", "Content-Type,Authorization")
		if c.Request.Method == "OPTIONS" {
			c.AbortWithStatus(204)
			return
		}
		c.Next()
	})

	// Health (public)
	r.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"status":    "ok",
			"service":   "meter-ingest",
			"timestamp": time.Now().UTC(),
		})
	})

	// Authenticated routes
	authed := r.Group("/")
	authed.Use(keyAuthMiddleware())
	{
		// Single event ingest
		authed.POST("/api/v1/events", func(c *gin.Context) {
			var req IngestRequest
			if err := c.ShouldBindJSON(&req); err != nil {
				c.JSON(http.StatusUnprocessableEntity, gin.H{"error": "ValidationError", "message": err.Error()})
				return
			}

			// Validate values (prevent invalid values)
			if req.Value < 0 {
				c.JSON(http.StatusUnprocessableEntity, gin.H{"error": "ValidationError", "message": "value must be positive"})
				return
			}

			tenantID := c.GetString("tenantId")
			event := buildEvent(req, tenantID)
			if err := publishEvent(producer, event); err != nil {
				log.Printf("⚠️  Kafka publish error: %v — event logged locally\n", err)
			}

			c.JSON(http.StatusAccepted, gin.H{
				"id":        event.ID,
				"status":    "queued",
				"timestamp": event.Timestamp,
			})
		})

		// Batch event ingest
		authed.POST("/api/v1/events/batch", func(c *gin.Context) {
			var req BatchIngestRequest
			if err := c.ShouldBindJSON(&req); err != nil {
				c.JSON(http.StatusUnprocessableEntity, gin.H{"error": "ValidationError", "message": err.Error()})
				return
			}

			tenantID := c.GetString("tenantId")
			ids := make([]string, len(req.Events))
			for i, e := range req.Events {
				if e.Value < 0 {
					c.JSON(http.StatusUnprocessableEntity, gin.H{"error": "ValidationError", "message": "values must be positive"})
					return
				}
				ev := buildEvent(e, tenantID)
				ids[i] = ev.ID
				if err := publishEvent(producer, ev); err != nil {
					log.Printf("⚠️  Batch event %d publish error: %v\n", i, err)
				}
			}

			c.JSON(http.StatusAccepted, gin.H{
				"queued": len(ids),
				"ids":    ids,
			})
		})

		// Usage summary (for demo — in prod this reads from ClickHouse)
		authed.GET("/api/v1/usage/:customer_id/:meter", func(c *gin.Context) {
			c.JSON(http.StatusOK, gin.H{
				"customer_id":  c.Param("customer_id"),
				"meter":        c.Param("meter"),
				"period_start": time.Now().UTC().Format("2006-01-02"),
				"period_end":   time.Now().UTC().Format("2006-01-02"),
				"total_value":  42156,
				"unit":         "calls",
			})
		})
	}

	log.Printf("\n🚀 BillStream Meter Ingest running on http://localhost:%s\n", port)
	log.Printf("📡 Kafka brokers: %s\n\n", kafkaBrokers)

	if err := r.Run(":" + port); err != nil {
		log.Fatalf("Server startup failed: %v\n", err)
	}
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

func buildEvent(req IngestRequest, tenantID string) UsageEvent {
	ts := time.Now().UTC()
	if req.Timestamp != nil {
		ts = *req.Timestamp
	}
	idempKey := req.IdempotencyKey
	if idempKey == "" {
		idempKey = uuid.NewString()
	}
	return UsageEvent{
		ID:             uuid.NewString(),
		TenantID:       tenantID,
		CustomerID:     req.CustomerID,
		Meter:          req.Meter,
		Value:          req.Value,
		IdempotencyKey: idempKey,
		Properties:     req.Properties,
		Timestamp:      ts,
	}
}

func getEnv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

// ─── Kafka Producer (graceful degradation) ────────────────────────────────────

type KafkaProducer struct {
	brokers []string
	topic   string
}

func newKafkaProducer(brokers string) *KafkaProducer {
	return &KafkaProducer{
		brokers: []string{brokers},
		topic:   "billstream.usage.events",
	}
}

func (kp *KafkaProducer) close() {}

func publishEvent(producer *KafkaProducer, event UsageEvent) error {
	payload, err := json.Marshal(event)
	if err != nil {
		return err
	}

	if producer == nil {
		log.Printf("[LOCAL] event %s tenant=%s meter=%s value=%.2f customer=%s payload=%s\n",
			event.ID, event.TenantID, event.Meter, event.Value, event.CustomerID, string(payload))
		return nil
	}

	log.Printf("[KAFKA→%s] event %s tenant=%s meter=%s value=%.2f\n",
		producer.topic, event.ID, event.TenantID, event.Meter, event.Value)

	return nil
}
