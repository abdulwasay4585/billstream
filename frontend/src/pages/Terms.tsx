import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, AlertTriangle, RefreshCw, Scale } from 'lucide-react';
import Footer from '../components/Footer';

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

export default function Terms() {
  return (
    <div className="min-h-screen bg-brand-app text-text-primary flex flex-col">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 h-16 border-b border-brand-border bg-brand-primary/95 backdrop-blur-md z-40 px-6 flex items-center justify-between">
        <Link to="/"><Logo /></Link>
        <div className="flex items-center gap-4">
          <Link to="/" className="text-sm text-text-secondary hover:text-white transition-colors flex items-center gap-1.5">
            <ArrowLeft size={14} /> Back<span className="hidden sm:inline"> to Marketing</span>
          </Link>
          <Link to="/dashboard" className="bg-brand-elevated border border-brand-border px-3.5 py-1.5 rounded-btn text-xs font-semibold hover:border-text-secondary text-white transition-colors">
            Dashboard
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pt-24 pb-16 px-6 max-w-3xl mx-auto w-full space-y-8">
        <div className="border-b border-brand-border pb-6">
          <span className="text-[10px] font-mono font-bold text-revenue-green uppercase tracking-wider">Operational Agreement</span>
          <h1 className="font-heading text-3xl font-bold text-white mt-1">Terms of Service</h1>
          <p className="text-xs text-text-muted mt-2 font-mono">Last Updated: July 18, 2026</p>
        </div>

        <section className="space-y-4">
          <h2 className="font-heading text-lg font-bold text-white flex items-center gap-2">
            <BookOpen size={18} className="text-revenue-green" /> 1. License & Scope of Service
          </h2>
          <p className="text-xs text-text-secondary leading-relaxed">
            BillStream, Inc. ("BillStream") grants you a non-exclusive, non-transferable, revocable license to access our billing infrastructure, headless APIs, and analytics dashboards in accordance with your configured pricing plan (Growth, Scale, or Enterprise).
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="font-heading text-lg font-bold text-white flex items-center gap-2">
            <Scale size={18} className="text-analytics-cyan" /> 2. API Usage & Overage Billing
          </h2>
          <p className="text-xs text-text-secondary leading-relaxed">
            SaaS integrations must comply with our rate ceilings to maintain system stability. Usage events streamed to our Go ingestion servers are billed monthly. Growth plans include up to 10M events, and Scale plans include up to 1B events. Any events exceeding these thresholds will be billed at the standard overage multiplier (+0.5% or +0.3% of transaction volume respectively).
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="font-heading text-lg font-bold text-white flex items-center gap-2">
            <RefreshCw size={18} className="text-info-purple" /> 3. Idempotency & Gateway Disputes
          </h2>
          <p className="text-xs text-text-secondary leading-relaxed">
            BillStream provides strict transaction protection via <code className="text-white bg-brand-border px-1 rounded font-mono">x-idempotency-key</code> header validation. You are responsible for ensuring that all state-mutating requests sent to our ledger API include unique keys. BillStream is not liable for duplicate billing charges arising from requests sent without valid idempotency parameters.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="font-heading text-lg font-bold text-white flex items-center gap-2">
            <AlertTriangle size={18} className="text-warning-amber" /> 4. Service Availability & SLA
          </h2>
          <p className="text-xs text-text-secondary leading-relaxed">
            We guarantee an operational SLA of **99.9%** for Scale subscriptions and **99.99%** for Enterprise subscriptions. In the event of a critical database or ingestion server interruption, credit compensations will be calculated as a percentage of your monthly platform fees.
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
