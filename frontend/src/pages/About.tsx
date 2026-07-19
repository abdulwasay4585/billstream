import { Link } from 'react-router-dom';
import { ArrowLeft, Target, Shield, Cpu, Users, Award, MapPin } from 'lucide-react';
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

export default function About() {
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
      <main className="flex-1 pt-24 pb-16 px-6 max-w-5xl mx-auto w-full">
        {/* Hero Section */}
        <section className="text-center py-12 space-y-4">
          <h1 className="font-heading text-4xl md:text-5xl font-bold tracking-tight text-white leading-tight">
            Our Mission is <span className="text-revenue-green">Revenue Precision</span>
          </h1>
          <p className="text-lg text-text-secondary max-w-2xl mx-auto leading-relaxed">
            We build billing infrastructure that enables high-growth SaaS companies to run metered, hybrid, and complex enterprise subscription models without friction.
          </p>
        </section>

        {/* Story Section */}
        <section className="grid md:grid-cols-2 gap-12 py-12 items-center border-t border-brand-border">
          <div className="space-y-4">
            <h2 className="font-heading text-2xl font-bold text-white">Why BillStream Exists</h2>
            <p className="text-sm text-text-secondary leading-relaxed">
              As subscription billing evolved from simple flat rates to complex, multi-dimensional usage tiers, we noticed engineering teams spending hundreds of hours building custom ledger code, database pipelines, and error-prone billing cron jobs.
            </p>
            <p className="text-sm text-text-secondary leading-relaxed">
              Founded in 2024, BillStream was built to solve this problem. We abstracted gatekeeping layers, decoupled ingestion pipelines via Kafka, and created a split-plane system that guarantees sub-millisecond aggregation times with zero data loss.
            </p>
          </div>
          <div className="bg-brand-surface border border-brand-border rounded-card p-6 space-y-6">
            <div className="flex gap-4 items-start">
              <Award className="text-revenue-green shrink-0" size={24} />
              <div>
                <h4 className="text-white font-semibold text-sm">Scale Guarantee</h4>
                <p className="text-xs text-text-muted mt-1 leading-relaxed">Handling over 12 billion monthly usage events globally with 99.99% operational uptime.</p>
              </div>
            </div>
            <div className="flex gap-4 items-start">
              <Shield className="text-analytics-cyan shrink-0" size={24} />
              <div>
                <h4 className="text-white font-semibold text-sm">Security & Trust</h4>
                <p className="text-xs text-text-muted mt-1 leading-relaxed">SOC 2 Type II certified and fully compliant with GDPR and PCI DSS Level 1 standards.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Values Section */}
        <section className="py-12 border-t border-brand-border">
          <h2 className="font-heading text-2xl font-bold text-white mb-8 text-center">Our Core Operating Values</h2>
          <div className="grid sm:grid-cols-3 gap-6">
            <div className="p-6 border border-brand-border bg-brand-surface rounded-card space-y-3">
              <Target className="text-revenue-green" size={20} />
              <h3 className="font-heading font-semibold text-white">Absolute Accuracy</h3>
              <p className="text-xs text-text-secondary leading-relaxed">
                In financial systems, round-off errors are leaks. We aggregate event calculations down to the single unit of usage.
              </p>
            </div>
            <div className="p-6 border border-brand-border bg-brand-surface rounded-card space-y-3">
              <Cpu className="text-analytics-cyan" size={20} />
              <h3 className="font-heading font-semibold text-white">Developer-First</h3>
              <p className="text-xs text-text-secondary leading-relaxed">
                Our APIs, SDKs, and CLI tools are built to make implementation quick, robust, and clean.
              </p>
            </div>
            <div className="p-6 border border-brand-border bg-brand-surface rounded-card space-y-3">
              <Users className="text-info-purple" size={20} />
              <h3 className="font-heading font-semibold text-white">Transparency</h3>
              <p className="text-xs text-text-secondary leading-relaxed">
                Clear documentation, open endpoints, and real-time ledger auditing tools for customers and administrators.
              </p>
            </div>
          </div>
        </section>

        {/* Global Locations */}
        <section className="py-12 border-t border-brand-border text-center space-y-6">
          <h2 className="font-heading text-2xl font-bold text-white">Global Presence</h2>
          <p className="text-sm text-text-secondary max-w-lg mx-auto">
            Our team is fully distributed across the globe, with headquarters and engineering nodes in the major tech hubs.
          </p>
          <div className="flex flex-wrap justify-center gap-6 text-sm font-mono text-text-muted">
            <span className="flex items-center gap-1.5"><MapPin size={14} className="text-revenue-green" /> San Francisco</span>
            <span className="flex items-center gap-1.5"><MapPin size={14} className="text-revenue-green" /> New York</span>
            <span className="flex items-center gap-1.5"><MapPin size={14} className="text-revenue-green" /> London</span>
            <span className="flex items-center gap-1.5"><MapPin size={14} className="text-revenue-green" /> Berlin</span>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
