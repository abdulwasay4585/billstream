-- ClickHouse schema for BillStream usage events
-- This runs on ClickHouse container startup

CREATE DATABASE IF NOT EXISTS billstream_events;

USE billstream_events;

-- ─── Raw usage events ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS usage_events (
    id UUID DEFAULT generateUUIDv4(),
    tenant_id String,
    customer_id String,
    meter String,
    value Float64,
    idempotency_key String,
    properties Map(String, String),
    event_timestamp DateTime64(3, 'UTC'),
    ingested_at DateTime64(3, 'UTC') DEFAULT now64()
)
ENGINE = ReplacingMergeTree(ingested_at)
PARTITION BY toYYYYMM(event_timestamp)
ORDER BY (tenant_id, customer_id, meter, idempotency_key)
TTL toDateTime(event_timestamp) + INTERVAL 2 YEAR
SETTINGS index_granularity = 8192;

-- ─── Aggregated usage by hour ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS usage_hourly (
    tenant_id String,
    customer_id String,
    meter String,
    hour DateTime,
    total_value AggregateFunction(sum, Float64),
    event_count AggregateFunction(count, UInt64)
)
ENGINE = AggregatingMergeTree()
PARTITION BY toYYYYMM(hour)
ORDER BY (tenant_id, customer_id, meter, hour)
SETTINGS index_granularity = 8192;

-- ─── Materialized view: auto-aggregate events into hourly buckets ──────────────
CREATE MATERIALIZED VIEW IF NOT EXISTS usage_hourly_mv
TO usage_hourly
AS
SELECT
    tenant_id,
    customer_id,
    meter,
    toStartOfHour(event_timestamp) AS hour,
    sumState(value) AS total_value,
    countState() AS event_count
FROM usage_events
GROUP BY tenant_id, customer_id, meter, hour;

-- ─── API request logs (from Go ingest layer) ──────────────────────────────────
CREATE TABLE IF NOT EXISTS api_request_logs (
    id UUID DEFAULT generateUUIDv4(),
    tenant_id String,
    api_key_env LowCardinality(String),
    method LowCardinality(String),
    path String,
    status_code UInt16,
    latency_ms Float32,
    request_ts DateTime64(3, 'UTC') DEFAULT now64()
)
ENGINE = MergeTree()
PARTITION BY toYYYYMM(request_ts)
ORDER BY (tenant_id, request_ts)
TTL toDateTime(request_ts) + INTERVAL 90 DAY
SETTINGS index_granularity = 8192;

SELECT 'ClickHouse BillStream schema initialized.' AS message;
