import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronRight, Cpu, BrainCircuit, LineChart,
  ShieldCheck, ArrowLeft, ArrowUpRight, Copy, Check
} from 'lucide-react';
import Footer from '../components/Footer';

const Logo = () => (
  <div className="flex items-center gap-3">
    <div className="flex items-end gap-[3px]">
      <div className="w-[5px] h-5 bg-revenue-green rounded-full" />
      <div className="w-[5px] h-7 bg-revenue-green rounded-full" />
      <div className="w-[5px] h-4 bg-revenue-green rounded-full" />
    </div>
    <span className="font-heading font-bold text-xl tracking-tight text-white">BillStream</span>
    <span className="text-[10px] font-mono bg-brand-border border border-brand-border px-1.5 py-0.5 rounded text-text-muted">DOCS</span>
  </div>
);

type DocSection = {
  id: string;
  title: string;
  category: string;
  content: React.ReactNode;
};

export default function Docs() {
  const [activeSection, setActiveSection] = useState('intro');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const sections: DocSection[] = [
    {
      id: 'intro',
      category: 'GETTING STARTED',
      title: 'Introduction',
      content: (
        <div className="space-y-6">
          <h1 className="font-heading text-3xl font-bold text-white">Introduction to BillStream</h1>
          <p className="text-text-secondary leading-relaxed">
            BillStream SaaS is a high-performance, developer-first billing infrastructure and revenue recognition engine. 
            Designed as a flexible headless API with a powerful management dashboard, it allows growing B2B software companies to rapidly deploy complex billing models—like usage-based pricing, hybrid tiers, and custom enterprise contracts—without writing custom billing logic.
          </p>
          <div className="p-4 border border-brand-border bg-brand-surface rounded-card flex gap-4 items-start">
            <Cpu className="text-revenue-green shrink-0 mt-1" size={20} />
            <div>
              <h4 className="font-semibold text-white mb-1">Developer-First Focus</h4>
              <p className="text-sm text-text-muted leading-relaxed">
                BillStream acts as the source of truth for entitlements, usage metering, and invoicing, abstracting gateway complexities. Simply stream events, and let BillStream handle the rest.
              </p>
            </div>
          </div>
          <h2 className="font-heading text-xl font-bold text-white mt-8">Core Value Proposition</h2>
          <ul className="space-y-3 list-disc pl-5 text-text-secondary">
            <li><strong className="text-white">Zero Revenue Leakage:</strong> Accurate, sub-millisecond event aggregation ensures you bill for every single drop of API usage.</li>
            <li><strong className="text-white">Pricing Agility:</strong> Instantly launch flat-rate, tiered, volume, or hybrid pricing structures without developer cycles.</li>
            <li><strong className="text-white">Compliance out of the box:</strong> Fully automated ASC 606 / IFRS 15 deferred revenue reporting and global tax routing.</li>
          </ul>
        </div>
      )
    },
    {
      id: 'architecture',
      category: 'GETTING STARTED',
      title: 'Architecture Overview',
      content: (
        <div className="space-y-6">
          <h1 className="font-heading text-3xl font-bold text-white">System Architecture</h1>
          <p className="text-text-secondary leading-relaxed">
            BillStream uses a highly reliable split-plane architecture to handle millions of usage events per second while ensuring transactional consistency for financial logic.
          </p>
          
          <div className="my-8 border border-brand-border bg-brand-app rounded-card p-6">
            <h3 className="font-mono text-xs text-text-muted uppercase mb-4">Ingestion & Aggregation Pipeline</h3>
            <div className="flex flex-col md:flex-row items-center justify-between gap-4 font-mono text-xs text-center text-white">
              <div className="flex-1 w-full p-3 border border-brand-border bg-brand-surface rounded">
                <span className="text-analytics-cyan font-bold block mb-1">Client Ingestion</span>
                HTTP JSON Payload
              </div>
              <ChevronRight className="rotate-90 md:rotate-0 text-text-muted" size={16} />
              <div className="flex-1 w-full p-3 border border-brand-border bg-brand-surface rounded">
                <span className="text-revenue-green font-bold block mb-1">Go Ingest Engine</span>
                Idempotency Check
              </div>
              <ChevronRight className="rotate-90 md:rotate-0 text-text-muted" size={16} />
              <div className="flex-1 w-full p-3 border border-brand-border bg-brand-surface rounded">
                <span className="text-warning-amber font-bold block mb-1">Kafka Broker</span>
                Zero Data Loss Queue
              </div>
              <ChevronRight className="rotate-90 md:rotate-0 text-text-muted" size={16} />
              <div className="flex-1 w-full p-3 border border-brand-border bg-brand-surface rounded">
                <span className="text-info-purple font-bold block mb-1">ClickHouse OLAP</span>
                Hourly Aggregates MV
              </div>
            </div>
          </div>

          <h2 className="font-heading text-xl font-bold text-white mt-8">Component Breakdown</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 border border-brand-border bg-brand-surface rounded-card">
              <span className="font-mono text-xs text-revenue-green block mb-1">METERING (Go)</span>
              <p className="text-xs text-text-secondary leading-relaxed">
                High-throughput Go service listening for ingestion events, validating signatures, verifying idempotency keys, and routing straight to Kafka.
              </p>
            </div>
            <div className="p-4 border border-brand-border bg-brand-surface rounded-card">
              <span className="font-mono text-xs text-analytics-cyan block mb-1">BILLING CORE (Node.js)</span>
              <p className="text-xs text-text-secondary leading-relaxed">
                Handles user authentication, product catalogs, subscription states, manual customer changes, and invoice generation cycles.
              </p>
            </div>
            <div className="p-4 border border-brand-border bg-brand-surface rounded-card">
              <span className="font-mono text-xs text-warning-amber block mb-1">OLAP STORE (ClickHouse)</span>
              <p className="text-xs text-text-secondary leading-relaxed">
                Stores raw events and pre-aggregates them using materialized views to fetch aggregated usage in milliseconds when invoicing.
              </p>
            </div>
            <div className="p-4 border border-brand-border bg-brand-surface rounded-card">
              <span className="font-mono text-xs text-info-purple block mb-1">MESSAGE QUEUE (Kafka)</span>
              <p className="text-xs text-text-secondary leading-relaxed">
                Buffers high-volume events during traffic bursts to guarantee that no billing events are ever lost.
              </p>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'quickstart',
      category: 'GETTING STARTED',
      title: 'Quickstart Guide',
      content: (
        <div className="space-y-6">
          <h1 className="font-heading text-3xl font-bold text-white">Developer Quickstart</h1>
          <p className="text-text-secondary leading-relaxed">
            Get up and running with event ingestion in under 5 minutes.
          </p>

          <h2 className="font-heading text-lg font-bold text-white mt-8">1. Set Up an Ingestion Key</h2>
          <p className="text-sm text-text-secondary">
            Log in to the BillStream Dashboard, head to <strong>Developer Tools &gt; API Keys</strong>, and copy your default secret key.
          </p>

          <h2 className="font-heading text-lg font-bold text-white mt-6">2. Define a Meter</h2>
          <p className="text-sm text-text-secondary">
            Create a meter definition inside the dashboard or programmatically. Let's create an API calls meter:
          </p>

          <div className="relative border border-brand-border bg-brand-app rounded-card p-4 font-mono text-xs text-text-secondary">
            <button 
              onClick={() => copyToClipboard(`curl -X POST http://localhost:3001/api/v1/meters \\\n  -H "Authorization: Bearer bs_live_..." \\\n  -H "Content-Type: application/json" \\\n  -d '{\n    "name": "API Requests",\n    "slug": "api_calls",\n    "aggregation": "SUM"\n  }'`, 'qs-1')}
              className="absolute top-3 right-3 text-text-muted hover:text-white transition-colors"
            >
              {copiedId === 'qs-1' ? <Check size={14} className="text-revenue-green" /> : <Copy size={14} />}
            </button>
            <pre>{`curl -X POST http://localhost:3001/api/v1/meters \\
  -H "Authorization: Bearer bs_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "name": "API Requests",
    "slug": "api_calls",
    "aggregation": "SUM"
  }'`}</pre>
          </div>

          <h2 className="font-heading text-lg font-bold text-white mt-6">3. Send Usage Events</h2>
          <p className="text-sm text-text-secondary">
            Send raw usage records to the high-performance Go ingestion endpoint. Always include an <code className="text-white bg-brand-border px-1 rounded font-mono">idempotency_key</code> to prevent double charging.
          </p>

          <div className="relative border border-brand-border bg-brand-app rounded-card p-4 font-mono text-xs text-text-secondary">
            <button 
              onClick={() => copyToClipboard(`curl -X POST http://localhost:3002/api/v1/events \\\n  -H "Authorization: Bearer bs_live_..." \\\n  -H "Content-Type: application/json" \\\n  -d '[\n    {\n      "customer_id": "cus_dev_01",\n      "meter": "api_calls",\n      "value": 1,\n      "idempotency_key": "idemp_key_unique_uuid_9988"\n    }\n  ]'`, 'qs-2')}
              className="absolute top-3 right-3 text-text-muted hover:text-white transition-colors"
            >
              {copiedId === 'qs-2' ? <Check size={14} className="text-revenue-green" /> : <Copy size={14} />}
            </button>
            <pre>{`curl -X POST http://localhost:3002/api/v1/events \\
  -H "Authorization: Bearer bs_live_..." \\
  -H "Content-Type: application/json" \\
  -d '[
    {
      "customer_id": "cus_dev_01",
      "meter": "api_calls",
      "value": 1,
      "idempotency_key": "idemp_key_unique_uuid_9988"
    }
  ]'`}</pre>
          </div>
        </div>
      )
    },
    {
      id: 'pricing',
      category: 'CORE CONCEPTS',
      title: 'Pricing Catalog Builder',
      content: (
        <div className="space-y-6">
          <h1 className="font-heading text-3xl font-bold text-white">Pricing Catalog</h1>
          <p className="text-text-secondary leading-relaxed">
            BillStream offers support for complex B2B billing models out-of-the-box, letting you configure packages dynamically in the admin catalog.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
            <div className="p-5 border border-brand-border bg-brand-surface rounded-card">
              <h3 className="font-semibold text-white mb-2">Flat Rate</h3>
              <p className="text-xs text-text-muted leading-relaxed mb-3">
                Simple monthly/annual fixed subscription. The customer pays $99/mo regardless of their metrics.
              </p>
              <span className="font-mono text-xs bg-brand-border px-2 py-0.5 rounded text-revenue-green">Standard SaaS</span>
            </div>
            
            <div className="p-5 border border-brand-border bg-brand-surface rounded-card">
              <h3 className="font-semibold text-white mb-2">Tiered Billing</h3>
              <p className="text-xs text-text-muted leading-relaxed mb-3">
                Pricing is determined by the tier they reach. E.g. Tier 1 (1-100 seats) is $10/seat, Tier 2 (101-500) is $8/seat.
              </p>
              <span className="font-mono text-xs bg-brand-border px-2 py-0.5 rounded text-revenue-green">Seat-based scaling</span>
            </div>

            <div className="p-5 border border-brand-border bg-brand-surface rounded-card">
              <h3 className="font-semibold text-white mb-2">Metered Usage</h3>
              <p className="text-xs text-text-muted leading-relaxed mb-3">
                Pay-as-you-go based directly on tracked events. E.g. $0.005 per raw usage event processed.
              </p>
              <span className="font-mono text-xs bg-brand-border px-2 py-0.5 rounded text-revenue-green">Developer Platforms</span>
            </div>

            <div className="p-5 border border-brand-border bg-brand-surface rounded-card">
              <h3 className="font-semibold text-white mb-2">Hybrid (Base + Overage)</h3>
              <p className="text-xs text-text-muted leading-relaxed mb-3">
                A fixed base fee that includes a set quota, with tiered overage rates for anything beyond that.
              </p>
              <span className="font-mono text-xs bg-brand-border px-2 py-0.5 rounded text-revenue-green">Enterprise standard</span>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'ai-features',
      category: 'AI FEATURES',
      title: 'AI Billing Intelligence',
      content: (
        <div className="space-y-6">
          <h1 className="font-heading text-3xl font-bold text-white">AI Billing Engine</h1>
          <p className="text-text-secondary leading-relaxed">
            BillStream incorporates intelligence modules directly into the billing lifecycle, offering predictive analysis and auto-remediation.
          </p>

          <div className="space-y-4 mt-6">
            <div className="p-5 border border-brand-border bg-brand-surface rounded-card flex gap-4">
              <BrainCircuit className="text-analytics-cyan shrink-0" size={24} />
              <div>
                <h3 className="font-semibold text-white mb-1">Churn Prediction</h3>
                <p className="text-xs text-text-muted leading-relaxed">
                  Machine learning algorithms monitor tenant usage drop-offs, payment retries, and page interaction drops. By analyzing customer trends, the model flags accounts at risk of churn with an active retention alert.
                </p>
              </div>
            </div>

            <div className="p-5 border border-brand-border bg-brand-surface rounded-card flex gap-4">
              <LineChart className="text-revenue-green shrink-0" size={24} />
              <div>
                <h3 className="font-semibold text-white mb-1">Revenue Impact Simulation</h3>
                <p className="text-xs text-text-muted leading-relaxed">
                  Simulate potential price changes before updating your catalog. The AI pricing analyzer runs your historical customer usage profiles against the proposed prices, letting you forecast MRR/ARR adjustments.
                </p>
              </div>
            </div>

            <div className="p-5 border border-brand-border bg-brand-surface rounded-card flex gap-4">
              <ShieldCheck className="text-warning-amber shrink-0" size={24} />
              <div>
                <h3 className="font-semibold text-white mb-1">Usage Anomaly Detection</h3>
                <p className="text-xs text-text-muted leading-relaxed">
                  Prevents "bill shock" by analyzing real-time event frequency. If a customer's API usage spikes abnormally (e.g. infinite loop in a script), BillStream can pause aggregation and alert your team to prevent incorrect charges.
                </p>
              </div>
            </div>
          </div>
        </div>
      )
    },
    {
      id: 'compliance',
      category: 'FINANCE & ERP',
      title: 'Revenue Recognition (ASC 606)',
      content: (
        <div className="space-y-6">
          <h1 className="font-heading text-3xl font-bold text-white">ASC 606 & IFRS 15 Compliance</h1>
          <p className="text-text-secondary leading-relaxed">
            For growing enterprise companies, compliance is critical. BillStream automatically builds ASC 606 revenue recognition schedules for all billing events, deferred monthly.
          </p>
          
          <div className="p-5 border border-brand-border bg-brand-surface rounded-card">
            <h3 className="font-semibold text-white mb-2">Automated Deferred Schedules</h3>
            <p className="text-xs text-text-muted leading-relaxed mb-4">
              When an annual invoice is paid, BillStream handles the amortization automatically, allocating the earned revenue across 12 monthly slots while keeping the rest in a deferred revenue liability ledger.
            </p>
            <div className="bg-brand-app border border-brand-border rounded p-4 font-mono text-xs">
              <div className="flex justify-between border-b border-brand-border pb-2 text-text-muted">
                <span>Month</span>
                <span>Recognized Revenue</span>
                <span>Deferred Revenue</span>
              </div>
              <div className="flex justify-between py-1.5 text-text-secondary">
                <span>Month 1 (Current)</span>
                <span className="text-revenue-green">$1,000.00</span>
                <span>$11,000.00</span>
              </div>
              <div className="flex justify-between py-1.5 text-text-secondary">
                <span>Month 2</span>
                <span className="text-revenue-green">$1,000.00</span>
                <span>$10,000.00</span>
              </div>
              <div className="flex justify-between py-1.5 text-text-secondary">
                <span>... Month 12</span>
                <span className="text-revenue-green">$1,000.00</span>
                <span>$0.00</span>
              </div>
            </div>
          </div>
        </div>
      )
    }
  ];

  return (
    <div className="min-h-screen bg-brand-app text-text-primary flex flex-col">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 h-16 border-b border-brand-border bg-brand-primary/95 backdrop-blur-md z-40 px-6 flex items-center justify-between">
        <Link to="/"><Logo /></Link>
        <div className="flex items-center gap-4">
          <Link to="/" className="text-sm text-text-secondary hover:text-white transition-colors flex items-center gap-1.5">
            <ArrowLeft size={14} /> Back<span className="hidden sm:inline"> to Marketing</span>
          </Link>
          <Link to="/api-reference" className="text-sm font-semibold text-revenue-green hover:underline flex items-center gap-1">
            API Reference <ArrowUpRight size={14} />
          </Link>
          <Link to="/dashboard" className="bg-brand-elevated border border-brand-border px-3.5 py-1.5 rounded-btn text-xs font-semibold hover:border-text-secondary text-white transition-colors">
            Dashboard
          </Link>
        </div>
      </header>

      {/* Body Layout */}
      <div className="flex-1 pt-16 flex flex-col md:flex-row max-w-7xl mx-auto w-full">
        {/* Sidebar */}
        <aside className="w-full md:w-64 border-r border-brand-border p-6 shrink-0 md:sticky md:top-16 md:h-[calc(100vh-64px)] overflow-y-auto bg-brand-app">
          {/* Search Input */}
          <div className="mb-6">
            <input 
              type="text" 
              placeholder="Search documentation..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-brand-surface border border-brand-border px-3.5 py-2 rounded-input text-xs font-sans text-text-primary placeholder:text-text-muted focus:outline-none focus:border-revenue-green"
            />
          </div>

          <div className="space-y-6">
            {['GETTING STARTED', 'CORE CONCEPTS', 'AI FEATURES', 'FINANCE & ERP'].map((category) => {
              const filtered = sections.filter(
                (s) => s.category === category && s.title.toLowerCase().includes(searchQuery.toLowerCase())
              );
              if (filtered.length === 0) return null;
              return (
                <div key={category}>
                  <div className="text-[10px] font-mono font-bold tracking-wider text-text-muted mb-2">{category}</div>
                  <div className="space-y-1">
                    {filtered.map((s) => (
                      <button
                        key={s.id}
                        onClick={() => setActiveSection(s.id)}
                        className={`w-full text-left px-3 py-2 rounded text-xs font-medium transition-colors ${
                          activeSection === s.id 
                            ? 'bg-brand-surface border-l-2 border-revenue-green text-white font-semibold' 
                            : 'text-text-secondary hover:bg-brand-surface/50 hover:text-white'
                        }`}
                      >
                        {s.title}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Content Area */}
        <main className="flex-1 p-8 md:p-12 overflow-y-auto max-w-3xl flex flex-col justify-between">
          <div className="flex-1 pb-16">
            {sections.find((s) => s.id === activeSection)?.content || (
              <div className="text-center py-20 text-text-muted">
                Select a section from the sidebar.
              </div>
            )}
          </div>
          <Footer />
        </main>
      </div>
    </div>
  );
}
