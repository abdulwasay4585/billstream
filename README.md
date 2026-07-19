# BillStream SaaS Enterprise Billing Infrastructure

> "Precision is the product."

A production-grade, high-performance SaaS billing engine demonstrating advanced full-stack architecture, real-time analytics pipelines, and GAAP-compliant accounting ledger flows.

---

## Architecture Overview

BillStream is built on a distributed, decoupled microservice design:
- **Frontend Dashboard (`/frontend`)**: A static Single Page Application (SPA) built with React 18, Vite, and Tailwind CSS. Featuring dark mode aesthetics, interactive Recharts graphs, and responsive layout scaling.
- **Billing Core API (`/services/billing-core`)**: An Express.js backend managing customer records, subscription logic, products, and invoices. Integrated with parameter validation, rate limiting, and JWT authentication.
- **Ingestion Engine (`/services/meter-ingest`)**: A high-throughput Go service listening for meter usage events, featuring token-bucket rate limiting and in-memory credential caching.

```
┌─────────────────────────────────────────────────────────────┐
│                   React Frontend (Vite)                      │
│  Marketing · Dashboard · Customers · Invoices · Analytics   │
│  Pricing Builder · DevTools · Webhooks · Settings          │
└────────────┬────────────────────────────┬───────────────────┘
             │ REST API                   │ REST API
             ▼                            ▼
┌────────────────────────┐    ┌───────────────────────────┐
│  Billing Core (Node)   │    │  Meter Ingest (Go)         │
│  Port 3001             │    │  Port 3002                 │
│  Customers · Invoices  │    │  High-throughput ingestion │
│  Subscriptions · Auth  │    │  POST /api/v1/events       │
│  Analytics · Webhooks  │    │  Batch ingestion           │
└──────────┬─────────────┘    └───────────┬───────────────┘
           │                              │
    ┌──────┼──────────────────────────────┤
    │      │                              │
    ▼      ▼                              ▼
PostgreSQL Redis                     Kafka → ClickHouse
(OLTP)    (Cache)                   (Event streaming)  (OLAP)
```

---

##  Key Enterprise Features

### 1. GAAP-Compliant Revenue Recognition (ASC 606) & Ledger
- **Amortization Schedules**: Automatic calculation of Recognized vs. Deferred SaaS revenue over subscription periods.
- **Double-Entry General Ledger**: Structured charts mapping to Accounts Receivable (A/R), SaaS Revenue, and Contract Liabilities.
- **ERP Integration Simulator**: NetSuite SuiteTalk API and QuickBooks Online connector sync reporting.

### 2. Real Server-Side PDF Invoices
- Dynamic billing PDF templates generated via `pdfkit` featuring corporate header branding, net terms, items layout, taxes, and remittance instructions.
- Instant download buttons on the Invoice drawer and hosted **Customer Portal**.

### 3. Credit Notes & Goodwill Adjustments
- Ability to issue partial, recurring, or full-amount credit adjustments to reduce active invoice totals.
- Balance deductions persisted directly in PostgreSQL with automated status checks.

### 4. Interactive Coupons & Discounts
- Manage percent-off, fixed-cash, and repeating-duration promotional coupons.
- Integrated discount engine applied directly during invoice generation cycles.

### 5. AI Analytics Copilot Panel
- **Churn Predictions**: Dynamics ML-based classification engine scanning payment delays and event volume drops.
- **Anomaly Detection**: Standard deviation scan on ClickHouse usage streams to alert developers of hourly consumption spikes.
- **MRR Elasticity Simulator**: Scenario simulator predicting net revenue impact on price increases.

### 6. Workspace Quota Alarms & Alerts
- Real-time event consumption alarms with configurable threshold levels (e.g. notify at 80% limit).

---

##  Running Locally (No Docker Required)

```bash
# Terminal 1: Frontend (React/Vite)
cd frontend && npm run dev
# → http://localhost:5173

# Terminal 2: Billing Core API (Node.js/Express)
cd services/billing-core && npm run dev
# → http://localhost:3001

# Terminal 3: Meter Ingest (Go)
cd services/meter-ingest && go run main.go
# → http://localhost:3002
```

> Without active databases running, backends automatically enter a **seed mock mode** serving realistic test data.

##  Running with Docker

Ensure Docker and Docker Compose are installed, then run:
```bash
docker compose up -d
```

### Exposed Services:
* `http://localhost:5173`  Vite Dashboard
* `http://localhost:3001`  Node API Server
* `http://localhost:3002`  Go Ingest Server
* `localhost:5432`  PostgreSQL
* `localhost:6379`  Redis Cache
* `localhost:9092`  Kafka Broker
* `localhost:8123`  ClickHouse HTTP

---

Built with ❤️ by [Abdul Wasay](https://awak.epizy.com/)
