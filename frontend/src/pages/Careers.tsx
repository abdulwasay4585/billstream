import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, MapPin, Briefcase, DollarSign, CheckCircle2 } from 'lucide-react';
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

type Job = {
  id: string;
  title: string;
  department: 'Engineering' | 'Product & Design' | 'Security';
  location: string;
  type: string;
  salary: string;
  description: string;
};

export default function Careers() {
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [applied, setApplied] = useState(false);
  const [loading, setLoading] = useState(false);

  const jobs: Job[] = [
    {
      id: 'job-1',
      title: 'Senior Ingestion Systems Engineer (Go)',
      department: 'Engineering',
      location: 'Remote (US/EU)',
      type: 'Full-time',
      salary: '$160,000 - $190,000 + Equity',
      description: 'Own the low-latency Go event ingestion pipeline. Decouple throughput spikes via Kafka brokers and optimize consumer workers writing directly to ClickHouse sharded databases.'
    },
    {
      id: 'job-2',
      title: 'Frontend Designer-Engineer (React & TS)',
      department: 'Product & Design',
      location: 'Remote (Global)',
      type: 'Full-time',
      salary: '$130,000 - $160,000 + Equity',
      description: 'Implement complex pricing model builders, customer detail reports, and data visualization dashboards using React, Tailwind CSS, TypeScript, and Recharts.'
    },
    {
      id: 'job-3',
      title: 'Billing Infrastructure Architect',
      department: 'Engineering',
      location: 'Remote (Global)',
      type: 'Full-time',
      salary: '$180,000 - $220,000 + Equity',
      description: 'Lead design decisions on transactional consistency layers, subscription logic, proration math schedules, and multi-currency exchange locking systems.'
    },
    {
      id: 'job-4',
      title: 'Compliance & Security Audit Lead',
      department: 'Security',
      location: 'Remote (US)',
      type: 'Full-time',
      salary: '$150,000 - $185,000 + Equity',
      description: 'Prepare our microservice framework for SOC 2 Type II evaluations, maintain GDPR requirements, and coordinate global tax calculations integration.'
    }
  ];

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setApplied(true);
    }, 1200);
  };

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
        {/* Title */}
        <section className="text-center py-12 space-y-4">
          <h1 className="font-heading text-4xl md:text-5xl font-bold tracking-tight text-white leading-tight">
            Build the Future of <span className="text-revenue-green">Fintech Operations</span>
          </h1>
          <p className="text-sm text-text-secondary max-w-xl mx-auto leading-relaxed">
            We are looking for self-driven engineers, architects, and designers to help build the world's most robust headless billing entitlement layer.
          </p>
        </section>

        {/* Benefits */}
        <section className="py-12 border-t border-brand-border">
          <h2 className="font-heading text-xl font-bold text-white mb-6">Why Join Us?</h2>
          <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-6 text-left">
            {[
              { title: 'Fully Distributed', desc: 'Work from anywhere in the world. Flexible hours and core syncing blocks.' },
              { title: 'Premium Health', desc: 'Comprehensive medical, dental, and vision packages for you and dependents.' },
              { title: 'Workspace Stipend', desc: 'Home office budget for desks, laptops, noise-canceling headsets, and internet.' },
              { title: 'Unlimited PTO', desc: 'We require a minimum of 4 weeks off per year to maintain sustainable work schedules.' },
            ].map((b, i) => (
              <div key={i} className="p-4 border border-brand-border bg-brand-surface rounded-card space-y-2">
                <h4 className="text-white font-semibold text-sm">{b.title}</h4>
                <p className="text-xs text-text-secondary leading-relaxed">{b.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Jobs Listing */}
        <section className="py-12 border-t border-brand-border">
          <h2 className="font-heading text-xl font-bold text-white mb-6">Open Positions</h2>
          <div className="space-y-4">
            {jobs.map((job) => (
              <div key={job.id} className="p-5 border border-brand-border bg-brand-surface rounded-card flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:border-text-muted transition-colors">
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-mono font-bold uppercase text-analytics-cyan bg-analytics-cyan/5 border border-analytics-cyan/20 px-2 py-0.5 rounded">
                      {job.department}
                    </span>
                    <span className="text-[11px] text-text-muted flex items-center gap-1 font-mono">
                      <MapPin size={12} /> {job.location}
                    </span>
                  </div>
                  <h3 className="font-heading font-bold text-lg text-white">{job.title}</h3>
                  <p className="text-xs text-text-secondary max-w-2xl leading-relaxed">{job.description}</p>
                  <div className="flex gap-4 text-[11px] text-text-muted font-mono pt-1">
                    <span className="flex items-center gap-1"><Briefcase size={12} /> {job.type}</span>
                    <span className="flex items-center gap-1"><DollarSign size={12} /> {job.salary}</span>
                  </div>
                </div>
                <button
                  onClick={() => { setSelectedJob(job); setApplied(false); }}
                  className="bg-brand-elevated border border-brand-border hover:border-text-secondary text-white px-4 py-2 rounded-btn text-xs font-semibold shrink-0 transition-colors"
                >
                  Apply Now
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Application Modal */}
        {selectedJob && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-app/80 backdrop-blur-sm">
            <div className="bg-brand-primary border border-brand-border w-full max-w-md rounded-card shadow-brand overflow-hidden relative">
              <button 
                onClick={() => setSelectedJob(null)} 
                className="absolute top-4 right-4 text-text-muted hover:text-white transition-colors"
              >
                ✕
              </button>

              {applied ? (
                <div className="p-8 text-center space-y-4">
                  <div className="w-12 h-12 bg-revenue-green/10 border border-revenue-green/30 rounded-full flex items-center justify-center mx-auto text-revenue-green">
                    <CheckCircle2 size={24} />
                  </div>
                  <h3 className="font-heading text-xl font-bold text-white">Application Sent!</h3>
                  <p className="text-xs text-text-secondary leading-relaxed">
                    Thank you for applying for the <strong>{selectedJob.title}</strong> role! Our recruitment team will review your profile and get back to you shortly.
                  </p>
                  <button 
                    onClick={() => setSelectedJob(null)}
                    className="bg-revenue-green text-brand-app font-semibold text-xs px-4 py-2 rounded-btn hover:bg-revenue-green/90 transition-colors mt-2"
                  >
                    Close Window
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApply} className="p-6 space-y-4">
                  <div>
                    <h3 className="font-heading text-lg font-bold text-white mb-1">Apply for Position</h3>
                    <p className="text-xs text-text-muted">{selectedJob.title} — {selectedJob.department}</p>
                  </div>
                  
                  <div className="space-y-3">
                    <div>
                      <label className="block text-[10px] font-mono text-text-muted mb-1 uppercase">Full Name</label>
                      <input 
                        type="text" 
                        required
                        className="w-full bg-brand-surface border border-brand-border px-3.5 py-2 rounded-input text-xs font-sans text-text-primary focus:outline-none focus:border-revenue-green"
                        placeholder="John Doe"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono text-text-muted mb-1 uppercase">Email Address</label>
                      <input 
                        type="email" 
                        required
                        className="w-full bg-brand-surface border border-brand-border px-3.5 py-2 rounded-input text-xs font-sans text-text-primary focus:outline-none focus:border-revenue-green"
                        placeholder="john@example.com"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono text-text-muted mb-1 uppercase">Resume Link (PDF/Drive)</label>
                      <input 
                        type="url" 
                        required
                        className="w-full bg-brand-surface border border-brand-border px-3.5 py-2 rounded-input text-xs font-sans text-text-primary focus:outline-none focus:border-revenue-green"
                        placeholder="https://drive.google.com/..."
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-mono text-text-muted mb-1 uppercase">Why BillStream?</label>
                      <textarea 
                        required
                        rows={3}
                        className="w-full bg-brand-surface border border-brand-border px-3.5 py-2 rounded-input text-xs font-sans text-text-primary focus:outline-none focus:border-revenue-green resize-none"
                        placeholder="Brief summary of your background and motivation..."
                      />
                    </div>
                  </div>

                  <button 
                    type="submit" 
                    disabled={loading}
                    className="w-full bg-revenue-green text-brand-app font-semibold text-xs py-2.5 rounded-btn hover:bg-revenue-green/90 transition-colors mt-6"
                  >
                    {loading ? 'Submitting Application...' : 'Submit Application'}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
