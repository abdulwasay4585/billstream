import bcrypt from 'bcryptjs';
import { db } from './client';
import dotenv from 'dotenv';

dotenv.config();

const DEMO_TENANT = '00000000-0000-0000-0000-000000000001';

async function seed() {
  console.log('🌱 Seeding database...');

  try {
    // 1. Clean up existing tables to prevent key conflict errors
    console.log('🧹 Cleaning existing tables...');
    await db.query(`
      TRUNCATE TABLE payments, webhook_deliveries, webhooks, audit_logs, 
      invoice_line_items, invoices, subscriptions, coupons, prices, products, 
      meters, api_keys, users, tenants CASCADE
    `);

    // 2. Insert Default Tenant
    console.log('🏢 Seeding tenant...');
    await db.query(`
      INSERT INTO tenants (id, name, slug, billing_email, plan, default_currency, timezone, is_active)
      VALUES ($1, 'Acme Corp', 'acme', 'billing@acme.com', 'growth', 'USD', 'UTC', TRUE)
    `, [DEMO_TENANT]);

    // 3. Hash admin123 password and Insert Owner User
    console.log('👤 Seeding admin user...');
    const passwordHash = await bcrypt.hash('admin123', 10);
    await db.query(`
      INSERT INTO users (id, tenant_id, email, password_hash, full_name, role, is_active)
      VALUES ('00000000-0000-0000-0000-000000000002', $1, 'admin@acme.com', $2, 'Admin User', 'owner', TRUE)
    `, [DEMO_TENANT, passwordHash]);

    // 4. Seed Meters (Telemetry configurations)
    console.log('📊 Seeding usage meters...');
    const meterResult = await db.query(`
      INSERT INTO meters (tenant_id, name, event_key, aggregation, created_at)
      VALUES 
        ($1, 'API Call Ingress', 'api_calls', 'count', NOW()),
        ($1, 'Cloud Storage Volume', 'storage_gb', 'max', NOW()),
        ($1, 'VCPU Compute Seconds', 'compute_seconds', 'sum', NOW())
      RETURNING id, event_key
    `, [DEMO_TENANT]);

    const meterMap = new Map(meterResult.rows.map(r => [r.event_key, r.id]));

    // 5. Seed Products
    console.log('📦 Seeding catalog products...');
    const productResult = await db.query(`
      INSERT INTO products (tenant_id, name, description, is_active)
      VALUES 
        ($1, 'API Access Gateway', 'Infrastructure routing API access plan', TRUE),
        ($1, 'Enterprise Storage Vault', 'Encrypted file storage capacity', TRUE),
        ($1, 'Compute Instance Node', 'Dedicated node compute clusters', TRUE)
      RETURNING id, name
    `, [DEMO_TENANT]);

    const productMap = new Map(productResult.rows.map(r => [r.name, r.id]));

    // 6. Seed Prices
    console.log('💰 Seeding rates and prices...');
    
    // API Access Price (Usage-based, $0.001 per call)
    await db.query(`
      INSERT INTO prices (tenant_id, product_id, nickname, currency, billing_period, pricing_model, unit_amount, meter_id, is_active)
      VALUES ($1, $2, 'Standard API Usage', 'USD', 'month', 'usage', 10, $3, TRUE)
    `, [DEMO_TENANT, productMap.get('API Access Gateway') || productResult.rows[0].id, meterMap.get('api_calls')]);

    // Storage Price (Tiered Volume)
    await db.query(`
      INSERT INTO prices (tenant_id, product_id, nickname, currency, billing_period, pricing_model, unit_amount, tiers, meter_id, is_active)
      VALUES ($1, $2, 'Volumetric Storage Tiers', 'USD', 'month', 'tiered', NULL, $3, $4, TRUE)
    `, [
      DEMO_TENANT, 
      productMap.get('Enterprise Storage Vault') || productResult.rows[1].id, 
      JSON.stringify([
        { from: 0, to: 100, unit_amount: 50 },     // $0.50 per GB up to 100GB
        { from: 101, to: 1000, unit_amount: 35 },  // $0.35 per GB up to 1000GB
        { from: 1001, to: null, unit_amount: 20 }   // $0.20 per GB above 1000GB
      ]),
      meterMap.get('storage_gb')
    ]);

    // Flat Enterprise Rate
    await db.query(`
      INSERT INTO prices (tenant_id, product_id, nickname, currency, billing_period, pricing_model, unit_amount, is_active)
      VALUES ($1, $2, 'Enterprise Subscription', 'USD', 'month', 'flat', 9900, TRUE)
    `, [DEMO_TENANT, productMap.get('Compute Instance Node') || productResult.rows[2].id]);

    // 7. Seed Sample Customers
    console.log('👥 Seeding test customers...');
    const custResult = await db.query(`
      INSERT INTO customers (tenant_id, email, name, company, currency, metadata)
      VALUES 
        ($1, 'billing@globex.com', 'Globex LLC', 'Globex Corporation', 'USD', '{"segment":"enterprise"}'),
        ($1, 'finance@dundermifflin.com', 'Dunder Mifflin', 'Dunder Mifflin Paper Company', 'USD', '{"segment":"mid-market"}'),
        ($1, 'accounts@acme.com', 'Acme Corp Client', 'Acme Systems', 'USD', '{"segment":"commercial"}')
      RETURNING id, name
    `, [DEMO_TENANT]);

    console.log('✅ Seeding completed successfully!');
  } catch (err: any) {
    console.error('❌ Seeding failed:', err.message || err);
    process.exit(1);
  } finally {
    await db.end();
  }
}

seed();
