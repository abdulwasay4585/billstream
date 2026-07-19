import { Link } from 'react-router-dom';
import { ArrowLeft, Shield, Eye, Lock, FileText, CheckCircle2 } from 'lucide-react';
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

export default function Privacy() {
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
          <span className="text-[10px] font-mono font-bold text-revenue-green uppercase tracking-wider">Legal Framework</span>
          <h1 className="font-heading text-3xl font-bold text-white mt-1">Privacy Policy</h1>
          <p className="text-xs text-text-muted mt-2 font-mono">Last Updated: July 18, 2026</p>
        </div>

        <section className="space-y-4">
          <h2 className="font-heading text-lg font-bold text-white flex items-center gap-2">
            <Eye size={18} className="text-revenue-green" /> 1. Information We Collect
          </h2>
          <p className="text-xs text-text-secondary leading-relaxed">
            BillStream acts as a data processor for the usage metrics and customer credentials that you stream to our infrastructure. We collect and process the following categories of information:
          </p>
          <ul className="list-disc pl-5 text-xs text-text-secondary space-y-2">
            <li><strong>Account Profiles:</strong> Identity information, business addresses, email credentials, and payment details required for billing.</li>
            <li><strong>Meter Ingestion Records:</strong> Raw usage metrics (event metadata, slugs, value parameters, and customer identifiers) streamed via API keys.</li>
            <li><strong>Integration Credentials:</strong> Tokens needed to synchronize invoices and ledgers with payment gateways (Stripe, Adyen) and ERP engines (NetSuite, Xero).</li>
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="font-heading text-lg font-bold text-white flex items-center gap-2">
            <Shield size={18} className="text-analytics-cyan" /> 2. Data Processing & Ingestion
          </h2>
          <p className="text-xs text-text-secondary leading-relaxed">
            Our Go ingestion engine and ClickHouse storage pipelines store metric properties strictly for generating consolidated invoices, checking entitlement ceilings, and calculating deferred schedules. We do not inspect, monetize, or share raw customer usage events with third-party analytical networks.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="font-heading text-lg font-bold text-white flex items-center gap-2">
            <Lock size={18} className="text-info-purple" /> 3. Data Protection & Security
          </h2>
          <p className="text-xs text-text-secondary leading-relaxed">
            We employ multi-layer security patterns to isolate financial data:
          </p>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-4 border border-brand-border bg-brand-surface rounded-card space-y-1">
              <span className="font-mono text-[10px] text-revenue-green font-bold">ROW-LEVEL ISOLATION</span>
              <p className="text-[11px] text-text-muted leading-relaxed">Each tenant is separated at the database engine level via strict PostgreSQL Row-Level Security (RLS) policies.</p>
            </div>
            <div className="p-4 border border-brand-border bg-brand-surface rounded-card space-y-1">
              <span className="font-mono text-[10px] text-analytics-cyan font-bold">ENCRYPTION PROTOCOLS</span>
              <p className="text-[11px] text-text-muted leading-relaxed">All transaction logs are encrypted in transit via TLS 1.3 and at rest using AES-256 standard keys.</p>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="font-heading text-lg font-bold text-white flex items-center gap-2">
            <FileText size={18} className="text-warning-amber" /> 4. GDPR & CCPA Compliance
          </h2>
          <p className="text-xs text-text-secondary leading-relaxed">
            Under GDPR (General Data Protection Regulation) and CCPA (California Consumer Privacy Act), your customers maintain rights to correct, delete, port, or restrict their metrics processing. BillStream exposes dedicated REST API end-points to purge records and support right-to-be-forgotten rules.
          </p>
        </section>

        <div className="p-4 border border-brand-border bg-brand-surface rounded-card flex gap-3 items-center">
          <CheckCircle2 className="text-revenue-green shrink-0" size={18} />
          <span className="text-xs text-text-secondary">SOC 2 Type II Audited & GDPR Certified infrastructure.</span>
        </div>
      </main>
      <Footer />
    </div>
  );
}
