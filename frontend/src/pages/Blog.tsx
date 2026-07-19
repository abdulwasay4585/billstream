import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Search, Calendar, User, Clock, ArrowRight } from 'lucide-react';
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

type Post = {
  id: string;
  title: string;
  excerpt: string;
  category: 'Engineering' | 'Finance' | 'Product';
  date: string;
  author: string;
  readTime: string;
};

export default function Blog() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('All');

  const posts: Post[] = [
    {
      id: 'post-1',
      title: 'Scaling Usage Ingestion to 100k Events per Second',
      excerpt: 'How we configured Apache Kafka brokers and Go buffer pools to handle high-concurrency ingestion streams without drop-outs or performance degradation.',
      category: 'Engineering',
      date: '2026-07-10',
      author: 'Alex River',
      readTime: '6 min read'
    },
    {
      id: 'post-2',
      title: 'Deferred Revenue Recognition (ASC 606) Made Simple',
      excerpt: 'A comprehensive guide on structuring deferred schedules for SaaS subscription renewals and upgrades, while remaining GAAP compliant.',
      category: 'Finance',
      date: '2026-06-28',
      author: 'Sarah Jenkins',
      readTime: '8 min read'
    },
    {
      id: 'post-3',
      title: 'How Anomaly Detection Prevents API "Bill Shock"',
      excerpt: 'Analyzing real-time usage spikes to flag infinite client-side request loops and prevent billing disputes before invoices are finalized.',
      category: 'Product',
      date: '2026-06-15',
      author: 'Marcus Vance',
      readTime: '5 min read'
    },
    {
      id: 'post-4',
      title: 'Choosing ClickHouse as our OLAP Database of Choice',
      excerpt: 'A technical deep-dive into why relational databases fail at aggregate ledgers and how ClickHouse materialized views calculate usage in milliseconds.',
      category: 'Engineering',
      date: '2026-05-30',
      author: 'Elena Rostova',
      readTime: '10 min read'
    },
    {
      id: 'post-5',
      title: 'Decoupling Billing: Why Stripe Billing Fails B2B Enterprise SaaS',
      excerpt: 'An objective analysis of standard gateway constraints and the rise of headless entitlement engines to support hybrid models.',
      category: 'Product',
      date: '2026-05-12',
      author: 'Marcus Vance',
      readTime: '7 min read'
    }
  ];

  const filteredPosts = posts.filter(p => {
    const matchesSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          p.excerpt.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = activeCategory === 'All' || p.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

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
        <section className="py-8 space-y-3">
          <h1 className="font-heading text-4xl font-bold tracking-tight text-white">The Billing Engineering Blog</h1>
          <p className="text-sm text-text-secondary leading-relaxed max-w-xl">
            In-depth guides on high-throughput streaming pipelines, subscription orchestration, and ASC 606 revenue compliance.
          </p>
        </section>

        {/* Filter Bar */}
        <section className="flex flex-col sm:flex-row gap-4 justify-between items-center py-6 border-y border-brand-border mb-10">
          <div className="flex gap-2 bg-brand-primary p-1 border border-brand-border rounded-input w-full sm:w-auto">
            {['All', 'Engineering', 'Finance', 'Product'].map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`flex-1 sm:flex-none px-4 py-1.5 rounded text-xs font-medium font-mono transition-colors ${
                  activeCategory === cat ? 'bg-brand-surface text-white' : 'text-text-muted hover:text-text-secondary'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-2.5 text-text-muted" size={14} />
            <input
              type="text"
              placeholder="Search articles..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-brand-surface border border-brand-border pl-9 pr-4 py-2 rounded-input text-xs font-sans text-text-primary placeholder:text-text-muted focus:outline-none focus:border-revenue-green"
            />
          </div>
        </section>

        {/* Articles List */}
        <section className="space-y-8">
          {filteredPosts.length > 0 ? (
            filteredPosts.map((post) => (
              <article key={post.id} className="p-6 border border-brand-border bg-brand-surface hover:border-text-muted rounded-card transition-colors flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] font-mono font-bold uppercase text-revenue-green bg-revenue-green/5 border border-revenue-green/20 px-2 py-0.5 rounded">
                      {post.category}
                    </span>
                    <span className="text-[11px] text-text-muted flex items-center gap-1 font-mono">
                      <Calendar size={12} /> {post.date}
                    </span>
                    <span className="text-[11px] text-text-muted flex items-center gap-1 font-mono">
                      <Clock size={12} /> {post.readTime}
                    </span>
                  </div>
                  <h2 className="font-heading text-xl font-bold text-white hover:text-revenue-green transition-colors cursor-pointer">
                    {post.title}
                  </h2>
                  <p className="text-xs text-text-secondary leading-relaxed">
                    {post.excerpt}
                  </p>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-brand-border/40">
                  <span className="text-xs font-medium text-text-muted flex items-center gap-1.5 font-sans">
                    <User size={12} /> {post.author}
                  </span>
                  <button className="text-xs font-semibold text-revenue-green flex items-center gap-1 hover:underline">
                    Read Article <ArrowRight size={12} />
                  </button>
                </div>
              </article>
            ))
          ) : (
            <div className="text-center py-20 border border-dashed border-brand-border rounded-card text-text-muted">
              No articles found matching your criteria.
            </div>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}
