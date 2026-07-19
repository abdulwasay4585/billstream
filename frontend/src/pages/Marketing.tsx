import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, Shield, Database, BarChart3, ChevronRight, Check,
  Zap, GitBranch, Globe, Lock, ArrowUpRight, Menu, X,
  Terminal, TrendingUp, AlertCircle, CheckCircle2
} from 'lucide-react';
import Footer from '../components/Footer';

// ─── Logo ─────────────────────────────────────────────────────────────────────
const Logo = () => (
  <div className="flex items-center gap-3">
    <div className="flex items-end gap-[3px]">
      <div className="w-[5px] h-5 bg-revenue-green rounded-full" />
      <div className="w-[5px] h-7 bg-revenue-green rounded-full" />
      <div className="w-[5px] h-4 bg-revenue-green rounded-full" />
    </div>
    <span className="font-heading font-bold text-xl tracking-tight text-white">BillStream</span>
  </div>
);

// ─── Button ──────────────────────────────────────────────────────────────────
const Btn = ({ variant = 'primary', className = '', children, ...props }: any) => {
  const base = "inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-btn font-medium text-sm transition-all duration-200 focus:outline-none cursor-pointer";
  const v: Record<string, string> = {
    primary: "bg-brand-primary border border-revenue-green text-white hover:shadow-[0_0_20px_rgba(0,214,143,0.25)] active:scale-95",
    secondary: "bg-transparent border border-brand-border text-text-primary hover:border-text-secondary hover:text-white",
    ghost: "text-text-secondary hover:text-white",
    success: "bg-revenue-green text-brand-app font-semibold hover:bg-revenue-green/90",
  };
  return <button className={`${base} ${v[variant]} ${className}`} {...props}>{children}</button>;
};

// ─── Nav ─────────────────────────────────────────────────────────────────────
const Nav = () => {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handler);
    return () => window.removeEventListener('scroll', handler);
  }, []);

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? 'bg-brand-primary/95 backdrop-blur-md border-b border-brand-border' : 'bg-transparent'}`}>
      <div className="max-w-7xl mx-auto px-6 h-18 flex items-center justify-between py-4">
        <Logo />
        <div className="hidden md:flex gap-8 text-sm font-medium text-text-secondary">
          {['Features', 'Architecture', 'Pricing', 'Developers'].map(item => (
            <a key={item} href={`#${item.toLowerCase()}`} className="hover:text-white transition-colors">{item}</a>
          ))}
        </div>
        <div className="hidden md:flex items-center gap-3">
          <Link to="/auth?mode=login"><Btn variant="ghost">Sign In</Btn></Link>
          <Link to="/dashboard"><Btn variant="primary">Open Dashboard <ChevronRight size={14} /></Btn></Link>
        </div>
        <button className="md:hidden text-text-secondary hover:text-white" onClick={() => setOpen(!open)}>
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>
      {open && (
        <div className="md:hidden bg-brand-primary border-b border-brand-border px-6 py-4 space-y-3">
          {['Features', 'Architecture', 'Pricing', 'Developers'].map(item => (
            <a key={item} href={`#${item.toLowerCase()}`} onClick={() => setOpen(false)} className="block text-text-secondary hover:text-white py-1 text-sm">{item}</a>
          ))}
          <Link to="/dashboard" onClick={() => setOpen(false)}><Btn variant="primary" className="w-full mt-2">Open Dashboard</Btn></Link>
        </div>
      )}
    </nav>
  );
};

// ─── Hero ─────────────────────────────────────────────────────────────────────
const Hero = ({ onBookCall }: { onBookCall: () => void }) => (
  <section className="relative pt-32 pb-24 px-6 overflow-hidden">
    {/* Dot grid bg */}
    <div className="absolute inset-0 dot-grid opacity-30 pointer-events-none" />
    {/* Radial glow */}
    <div className="absolute top-32 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-revenue-green/5 rounded-full blur-3xl pointer-events-none" />

    <div className="relative max-w-5xl mx-auto text-center">
      {/* Badge */}
      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-brand-border bg-brand-surface mb-10 text-xs font-mono">
        <span className="w-2 h-2 rounded-full bg-revenue-green animate-pulse" />
        <span className="text-text-secondary">v2.4.0 — Now with real-time dunning webhooks</span>
      </div>

      <h1 className="font-heading text-4xl sm:text-5xl md:text-7xl font-bold tracking-tight leading-[1.05] mb-8 text-white">
        Billing Infrastructure<br />
        <span className="text-revenue-green">Built for Scale.</span>
      </h1>

      <p className="text-lg md:text-xl text-text-secondary max-w-2xl mx-auto leading-relaxed mb-12">
        From usage events to compliant invoices — BillStream powers modern SaaS billing with precision, flexibility, and enterprise-grade reliability.
      </p>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
        <Link to="/auth?mode=register"><Btn variant="success" className="px-8 py-3 text-base">Start Building Free <ChevronRight size={16} /></Btn></Link>
        <Btn variant="secondary" className="px-8 py-3 text-base" onClick={onBookCall}>Book a Demo</Btn>
      </div>

      {/* Social proof bar */}
      <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-text-muted">
        {['SOC 2 Type II', 'PCI DSS Level 1', '99.99% SLA', 'GDPR Compliant'].map(badge => (
          <div key={badge} className="flex items-center gap-2">
            <CheckCircle2 size={14} className="text-revenue-green" />
            <span>{badge}</span>
          </div>
        ))}
      </div>
    </div>

    {/* Mini terminal widget */}
    <div className="relative max-w-3xl mx-auto mt-20">
      <div className="bg-brand-primary border border-brand-border rounded-card overflow-hidden shadow-brand">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-brand-border bg-brand-elevated">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-error-coral/60" />
            <div className="w-3 h-3 rounded-full bg-warning-amber/60" />
            <div className="w-3 h-3 rounded-full bg-revenue-green/60" />
          </div>
          <span className="text-xs font-mono text-text-muted ml-2">BillStream Ingest API — POST /api/v1/events</span>
        </div>
        <pre className="p-6 font-mono text-sm leading-relaxed overflow-x-auto text-text-secondary whitespace-pre">{`# Stream usage events to BillStream
curl -X POST https://api.billstream.io/v1/events \\
     -H "Authorization: Bearer bs_live_***" \\
     -d '{
       "meter": "api_calls",
       "customer_id": "cus_01J...",
       "value": 5,
       "idempotency_key": "evt_unique_id"
     }'

`}<span className="text-revenue-green">{`✓ 202 Accepted — event queued in 1.2ms`}</span></pre>
      </div>
    </div>
  </section>
);

// ─── Problem/Solution ─────────────────────────────────────────────────────────
const ProblemSection = () => (
  <section id="features" className="py-24 px-6 border-t border-brand-border">
    <div className="max-w-7xl mx-auto">
      <div className="grid lg:grid-cols-2 gap-16 items-center">
        <div>
          <div className="inline-block px-3 py-1 rounded border border-error-coral/30 bg-error-coral/5 text-xs font-mono text-error-coral mb-6">The Problem</div>
          <h2 className="font-heading text-4xl font-bold mb-6 leading-tight">Billing complexity grows faster than your team</h2>
          <div className="space-y-4">
            {[
              "Hardcoded Stripe logic breaks under complex metered pricing",
              "Finance team manually reconciles usage exports every month-end",
              "Proration math has edge-case bugs causing revenue leakage",
              "No audit trail when invoice disputes arise",
            ].map((p, i) => (
              <div key={i} className="flex gap-3 items-start">
                <AlertCircle size={16} className="text-error-coral mt-0.5 shrink-0" />
                <span className="text-text-secondary text-sm leading-relaxed">{p}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <div className="inline-block px-3 py-1 rounded border border-revenue-green/30 bg-revenue-green/5 text-xs font-mono text-revenue-green mb-6">The Solution</div>
          <h2 className="font-heading text-4xl font-bold mb-6 leading-tight">One engine. Every billing model.</h2>
          <div className="space-y-4">
            {[
              "Flat-rate, tiered, volume, usage-based, and hybrid pricing",
              "ASC 606 / IFRS 15 revenue recognition built-in",
              "Idempotent event ingestion — zero double charges, ever",
              "Full audit log on every state-mutating API call",
            ].map((s, i) => (
              <div key={i} className="flex gap-3 items-start">
                <CheckCircle2 size={16} className="text-revenue-green mt-0.5 shrink-0" />
                <span className="text-text-secondary text-sm leading-relaxed">{s}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  </section>
);

// ─── Feature Grid ─────────────────────────────────────────────────────────────
const features = [
  { icon: <Activity className="text-analytics-cyan" size={20} />, title: "High-Throughput Ingestion", desc: "Idempotent event API backed by Kafka. Process billions of billing events with zero data loss." },
  { icon: <Database className="text-warning-amber" size={20} />, title: "OLAP Aggregation", desc: "ClickHouse materialized views aggregate usage in milliseconds for instant invoice generation." },
  { icon: <Shield className="text-revenue-green" size={20} />, title: "Compliance First", desc: "ASC 606, IFRS 15, and global tax via TaxJar. Your finance team will never dread month-end again." },
  { icon: <BarChart3 className="text-info-purple" size={20} />, title: "Revenue Analytics", desc: "Real-time MRR, NRR, ARR dashboards with cohort analysis and churn decomposition." },
  { icon: <Zap className="text-warning-amber" size={20} />, title: "Dunning Automation", desc: "Configurable retry schedules with smart retry logic. Recover failed payments on autopilot." },
  { icon: <GitBranch className="text-analytics-cyan" size={20} />, title: "Proration Engine", desc: "Property-based tested math for every upgrade, downgrade, and mid-cycle change." },
  { icon: <Globe className="text-revenue-green" size={20} />, title: "Multi-Currency", desc: "Exchange rate locking at invoice creation. Support 135+ currencies with automatic conversion." },
  { icon: <Lock className="text-info-purple" size={20} />, title: "SOC 2 Architecture", desc: "Row-level security, audit logs, PCI tokenization. Zero raw card data ever stored." },
];

const FeaturesSection = () => (
  <section className="py-24 px-6 bg-brand-primary border-t border-brand-border">
    <div className="max-w-7xl mx-auto">
      <div className="max-w-2xl mb-16">
        <div className="inline-block px-3 py-1 rounded border border-brand-border bg-brand-surface text-xs font-mono text-text-muted mb-6">40 Production Features</div>
        <h2 className="font-heading text-4xl font-bold mb-4 text-white">Everything your billing stack needs</h2>
        <p className="text-text-secondary">A complete revenue infrastructure platform — not just another payment wrapper.</p>
      </div>
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        {features.map((f, i) => (
          <div key={i} className="bs-card p-5 hover:bg-brand-elevated transition-all duration-300 hover:border-brand-border/80 group">
            <div className="w-10 h-10 bg-brand-primary border border-brand-border rounded-lg flex items-center justify-center mb-4 group-hover:border-brand-border/80 transition-colors">
              {f.icon}
            </div>
            <h3 className="font-heading font-semibold text-sm text-white mb-2">{f.title}</h3>
            <p className="text-xs text-text-muted leading-relaxed">{f.desc}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);

// ─── Architecture ─────────────────────────────────────────────────────────────
const ArchSection = () => (
  <section id="architecture" className="py-24 px-6 border-t border-brand-border">
    <div className="max-w-7xl mx-auto">
      <div className="text-center max-w-2xl mx-auto mb-16">
        <div className="inline-block px-3 py-1 rounded border border-brand-border bg-brand-surface text-xs font-mono text-text-muted mb-6">Architecture</div>
        <h2 className="font-heading text-4xl font-bold mb-4 text-white">Built for 99.99% uptime</h2>
        <p className="text-text-secondary">Microservices on Kubernetes. Every component designed for horizontal scale.</p>
      </div>
      <div className="relative max-w-4xl mx-auto">
        {/* Data flow diagram */}
        <div className="grid grid-cols-3 gap-4">
          {/* Layer 1 */}
          <div className="col-span-3 flex flex-col md:flex-row gap-4">
            {['Go Ingestion API', 'Event Deduplication', 'Idempotency Layer'].map((t, i) => (
              <div key={i} className="flex-1 bs-card p-4 text-center">
                <div className="text-xs text-text-muted font-mono mb-1">Layer 1</div>
                <div className="text-sm font-heading font-semibold text-analytics-cyan">{t}</div>
              </div>
            ))}
          </div>
          {/* Arrow */}
          <div className="col-span-3 flex justify-center py-2">
            <div className="w-px h-8 bg-revenue-green/30" />
          </div>
          {/* Layer 2 */}
          <div className="col-span-3 flex justify-center">
            <div className="bs-card p-4 text-center w-full max-w-xs border-revenue-green/30">
              <div className="text-xs text-text-muted font-mono mb-1">Layer 2 — Message Broker</div>
              <div className="text-sm font-heading font-semibold text-revenue-green">Apache Kafka</div>
              <div className="text-xs text-text-muted mt-1">Zero data loss event streaming</div>
            </div>
          </div>
          {/* Arrow */}
          <div className="col-span-3 flex justify-center py-2">
            <div className="w-px h-8 bg-revenue-green/30" />
          </div>
          {/* Layer 3 */}
          <div className="col-span-3 flex flex-col md:flex-row gap-4">
            {[
              { name: 'NestJS Billing Core', sub: 'Subscription & Invoice Engine', color: 'text-warning-amber' },
              { name: 'ClickHouse OLAP', sub: 'Usage Event Aggregation', color: 'text-analytics-cyan' },
              { name: 'PostgreSQL', sub: 'Customers & Financial Records', color: 'text-info-purple' },
            ].map((l, i) => (
              <div key={i} className="flex-1 bs-card p-4 text-center">
                <div className="text-xs text-text-muted font-mono mb-1">Layer 3</div>
                <div className={`text-sm font-heading font-semibold ${l.color}`}>{l.name}</div>
                <div className="text-xs text-text-muted mt-1">{l.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  </section>
);

// ─── Pricing ──────────────────────────────────────────────────────────────────
const plans = [
  {
    name: 'Growth',
    price: '$500',
    period: '/mo + 0.5% volume',
    desc: 'For scaling SaaS companies moving beyond flat-rate subscriptions.',
    features: ['Up to 10M events/mo', 'Metered & tiered billing', 'Stripe & Adyen integration', 'MRR / NRR analytics', 'Webhook delivery', '3 team members'],
    cta: 'Start Free Trial',
    highlight: false,
  },
  {
    name: 'Scale',
    price: '$2,000',
    period: '/mo + 0.3% volume',
    desc: 'For API-first and infrastructure companies with high event volumes.',
    features: ['Up to 1B events/mo', 'All pricing models incl. enterprise overrides', 'Multi-currency + tax (TaxJar)', 'Revenue recognition (ASC 606)', 'ERP sync (NetSuite, Xero)', 'Unlimited team members', 'SLA: 99.9%'],
    cta: 'Start Free Trial',
    highlight: true,
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    period: '',
    desc: 'Dedicated infrastructure, custom SLA, compliance review.',
    features: ['Unlimited events', 'Dedicated Kafka cluster', 'Custom ClickHouse shard', 'SOC 2 report', 'Multi-entity & currency', 'Custom dunning schedules', 'SLA: 99.99%'],
    cta: 'Book a Call',
    highlight: false,
  },
];

const PricingSection = ({ onBookCall }: { onBookCall: () => void }) => (
  <section id="pricing" className="py-24 px-6 bg-brand-primary border-t border-brand-border">
    <div className="max-w-7xl mx-auto">
      <div className="text-center max-w-2xl mx-auto mb-16">
        <h2 className="font-heading text-4xl font-bold mb-4 text-white">Transparent pricing</h2>
        <p className="text-text-secondary">Start free. Pay as your revenue grows.</p>
      </div>
      <div className="grid md:grid-cols-3 gap-6">
        {plans.map((plan, i) => (
          <div key={i} className={`bs-card p-8 flex flex-col ${plan.highlight ? 'border-revenue-green/40 relative' : ''}`}>
            {plan.highlight && (
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-revenue-green text-brand-app text-xs font-heading font-bold rounded-full">Most Popular</div>
            )}
            <div className="mb-6">
              <div className="text-xs font-mono text-text-muted mb-2">{plan.name.toUpperCase()}</div>
              <div className="flex items-baseline gap-1 mb-2">
                <span className="font-heading text-4xl font-bold text-white">{plan.price}</span>
                <span className="text-text-muted text-sm">{plan.period}</span>
              </div>
              <p className="text-sm text-text-secondary">{plan.desc}</p>
            </div>
            <div className="space-y-3 flex-1 mb-8">
              {plan.features.map((f, j) => (
                <div key={j} className="flex gap-2 items-start">
                  <Check size={14} className="text-revenue-green mt-0.5 shrink-0" />
                  <span className="text-sm text-text-secondary">{f}</span>
                </div>
              ))}
            </div>
            {plan.name === 'Enterprise' ? (
              <Btn variant="secondary" className="w-full justify-center py-2.5" onClick={onBookCall}>{plan.cta}</Btn>
            ) : (
              <Link to={`/auth?mode=register&plan=${plan.name.toLowerCase()}`} className="w-full">
                <Btn variant={plan.highlight ? 'success' : 'secondary'} className="w-full justify-center py-2.5">{plan.cta}</Btn>
              </Link>
            )}
          </div>
        ))}
      </div>
    </div>
  </section>
);

// ─── Developer section ────────────────────────────────────────────────────────
const DevSection = () => (
  <section id="developers" className="py-24 px-6 border-t border-brand-border">
    <div className="max-w-7xl mx-auto">
      <div className="grid lg:grid-cols-2 gap-16 items-center">
        <div>
          <div className="inline-block px-3 py-1 rounded border border-brand-border bg-brand-surface text-xs font-mono text-text-muted mb-6">Developer First</div>
          <h2 className="font-heading text-4xl font-bold mb-6 leading-tight text-white font-semibold">An API you'll actually enjoy working with</h2>
          <div className="space-y-6">
            {[
              { icon: <Terminal size={18} className="text-analytics-cyan" />, title: "Idempotency on every endpoint", desc: "All state-mutating calls accept an x-idempotency-key header. Safe retries, no duplicate charges." },
              { icon: <Shield size={18} className="text-revenue-green" />, title: "Sandbox environment", desc: "Full-fidelity test mode with time-travel — simulate a month passing to test billing cycles." },
              { icon: <TrendingUp size={18} className="text-info-purple" />, title: "Webhooks for every event", desc: "invoice.paid, subscription.canceled, usage.threshold — all with automatic retry and delivery logs." },
            ].map((item, i) => (
              <div key={i} className="flex gap-4 items-start">
                <div className="w-9 h-9 bg-brand-surface border border-brand-border rounded-lg flex items-center justify-center shrink-0">{item.icon}</div>
                <div>
                  <h3 className="font-heading font-semibold text-sm text-white mb-1">{item.title}</h3>
                  <p className="text-xs text-text-muted leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-8 flex gap-3">
            <Link to="/docs"><Btn variant="primary">Read the Docs <ArrowUpRight size={14} /></Btn></Link>
            <Link to="/api-reference"><Btn variant="ghost">API Reference</Btn></Link>
          </div>
        </div>
        <div className="bs-card overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-3 border-b border-brand-border bg-brand-elevated">
            <div className="flex gap-1.5"><div className="w-3 h-3 rounded-full bg-error-coral/60" /><div className="w-3 h-3 rounded-full bg-warning-amber/60" /><div className="w-3 h-3 rounded-full bg-revenue-green/60" /></div>
            <span className="text-xs font-mono text-text-muted ml-2">webhook_payload.json</span>
          </div>
          <div className="p-6 font-mono text-xs leading-loose overflow-auto">
            <pre className="text-text-secondary whitespace-pre-wrap">{`{
  "id": "evt_01JXKMP...",
  "type": "invoice.paid",
  "created_at": "2024-10-24T14:22:00Z",
  "data": {
    "invoice_id": "inv_01JX...",
    "customer_id": "cus_01JX...",
    "amount_paid": 450000,
    "currency": "usd",
    "subscription_id": "sub_01JX...",
    "period_start": "2024-10-01",
    "period_end": "2024-10-31"
  }
}`}</pre>
          </div>
        </div>
      </div>
    </div>
  </section>
);

const BookCallModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  const [formData, setFormData] = useState({ name: '', email: '', company: '', notes: '' });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
    }, 1200);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-app/80 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-brand-primary border border-brand-border w-full max-w-md rounded-card shadow-brand overflow-hidden relative" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-4 right-4 text-text-muted hover:text-white transition-colors">
          <X size={18} />
        </button>
        
        {submitted ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-12 h-12 bg-revenue-green/10 border border-revenue-green/30 rounded-full flex items-center justify-center mx-auto text-revenue-green">
              <CheckCircle2 size={24} />
            </div>
            <h3 className="font-heading text-xl font-bold text-white">Request Received!</h3>
            <p className="text-xs text-text-secondary leading-relaxed">
              Thanks for reaching out! One of our enterprise billing engineers will contact you at <strong>{formData.email}</strong> within 2 hours.
            </p>
            <Btn variant="primary" className="mt-4" onClick={() => { setSubmitted(false); onClose(); }}>Close</Btn>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div>
              <h3 className="font-heading text-lg font-bold text-white mb-1">Book an Enterprise Call</h3>
              <p className="text-xs text-text-muted">Discuss custom routing, custom SLA, or high-volume SLA tiers with our team.</p>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[10px] font-mono text-text-muted mb-1 uppercase">Full Name</label>
                <input 
                  type="text" 
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-brand-surface border border-brand-border px-3.5 py-2 rounded-input text-xs font-sans text-text-primary placeholder:text-text-muted focus:outline-none focus:border-revenue-green"
                  placeholder="John Doe"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-text-muted mb-1 uppercase">Work Email</label>
                <input 
                  type="email" 
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full bg-brand-surface border border-brand-border px-3.5 py-2 rounded-input text-xs font-sans text-text-primary placeholder:text-text-muted focus:outline-none focus:border-revenue-green"
                  placeholder="john@company.com"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-text-muted mb-1 uppercase">Company Name</label>
                <input 
                  type="text" 
                  required
                  value={formData.company}
                  onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                  className="w-full bg-brand-surface border border-brand-border px-3.5 py-2 rounded-input text-xs font-sans text-text-primary placeholder:text-text-muted focus:outline-none focus:border-revenue-green"
                  placeholder="Acme Corp"
                />
              </div>
              <div>
                <label className="block text-[10px] font-mono text-text-muted mb-1 uppercase">Estimated Monthly Events</label>
                <select 
                  className="w-full bg-brand-surface border border-brand-border px-3.5 py-2 rounded-input text-xs font-sans text-text-primary focus:outline-none focus:border-revenue-green"
                  onChange={(e) => setFormData({ ...formData, notes: `Volume: ${e.target.value}` })}
                >
                  <option value="10M-100M">10M - 100M events</option>
                  <option value="100M-1B">100M - 1B events</option>
                  <option value="1B+">1B+ events</option>
                </select>
              </div>
            </div>
            <Btn variant="success" type="submit" className="w-full justify-center mt-6" disabled={loading}>
              {loading ? 'Submitting...' : 'Book a Call'}
            </Btn>
          </form>
        )}
      </div>
    </div>
  );
};

const Marketing = () => {
  const [showCallModal, setShowCallModal] = useState(false);

  return (
    <div className="bg-brand-app text-text-primary min-h-screen">
      <title>BillStream — Billing Infrastructure Built for Scale</title>
      {/* Background vertical flow lines */}
      <div className="flow-lines">
        {[...Array(7)].map((_, i) => <div key={i} className="flow-line" />)}
      </div>
      <Nav />
      <Hero onBookCall={() => setShowCallModal(true)} />
      <ProblemSection />
      <FeaturesSection />
      <ArchSection />
      <PricingSection onBookCall={() => setShowCallModal(true)} />
      <DevSection />
      <Footer />
      <BookCallModal isOpen={showCallModal} onClose={() => setShowCallModal(false)} />
    </div>
  );
};

export default Marketing;
