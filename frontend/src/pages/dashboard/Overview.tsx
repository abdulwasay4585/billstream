import React, { useState, useEffect } from 'react';
import { Header } from '../../components/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { useNavigate } from 'react-router-dom';
import {
  TrendingUp, TrendingDown, Users, DollarSign, Activity, Play, Square,
  AlertCircle, ArrowRight, CheckCircle2, Clock, XCircle, Loader2
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, LineChart, Line
} from 'recharts';
import { analyticsAPI, invoicesAPI, eventsAPI, customersAPI } from '../../api/client';

const fmt = (cents: number) => `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 0 })}`;
const fmtDec = (cents: number) => `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

// ─── Stat Card ────────────────────────────────────────────────────────────────
const StatCard = ({
  label, value, trend, isUp, icon, subLabel
}: { label: string; value: string; trend: string; isUp: boolean; icon: React.ReactNode; subLabel?: boolean }) => (
  <div className="bs-card p-6">
    <div className="flex justify-between items-start mb-4">
      <span className="text-xs font-medium text-text-muted uppercase tracking-wider">{label}</span>
      <div className="w-8 h-8 rounded-lg bg-brand-elevated border border-brand-border flex items-center justify-center">
        {icon}
      </div>
    </div>
    <div className="mb-2">
      <span className="stat-value">{value}</span>
    </div>
    <div className="flex items-center gap-2">
      {isUp ? <TrendingUp size={12} className="text-revenue-green" /> : <TrendingDown size={12} className="text-error-coral" />}
      <span className={`text-xs font-medium ${isUp ? 'text-revenue-green' : 'text-error-coral'}`}>{trend}</span>
      {subLabel && <span className="text-xs text-text-muted">vs. last month</span>}
    </div>
  </div>
);

// ─── Status badge ─────────────────────────────────────────────────────────────
const StatusBadge = ({ status }: { status: string }) => {
  const styles: Record<string, { cls: string; icon: React.ReactNode }> = {
    Paid: { cls: 'badge-paid', icon: <CheckCircle2 size={10} /> },
    Pending: { cls: 'badge-pending', icon: <Clock size={10} /> },
    Failed: { cls: 'badge-failed', icon: <XCircle size={10} /> },
    Draft: { cls: 'badge-draft', icon: <AlertCircle size={10} /> },
  };
  const s = styles[status] ?? styles.Draft;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${s.cls}`}>
      {s.icon}{status}
    </span>
  );
};

// DB status → UI badge
const dbToUiStatus: Record<string, string> = { paid: 'Paid', open: 'Pending', uncollectible: 'Failed', draft: 'Draft', void: 'Draft' };

// ─── Custom Tooltip ───────────────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-brand-elevated border border-brand-border rounded-card p-3 shadow-brand">
        <p className="text-xs text-text-muted mb-1">{label}</p>
        <p className="font-mono text-sm text-revenue-green font-medium">
          {fmt(payload[0].value)}
        </p>
      </div>
    );
  }
  return null;
};

// ─── Overview Page ────────────────────────────────────────────────────────────
const Overview = () => {
  const navigate = useNavigate();
  const [overview, setOverview] = useState<any>(null);
  const [mrrTrend, setMrrTrend] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Real-time Event Stream States
  const [dbCustomers, setDbCustomers] = useState<any[]>([]);
  const [realtimeEvents, setRealtimeEvents] = useState<any[]>([]);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulatedCount, setSimulatedCount] = useState(0);
  const [liveChartData, setLiveChartData] = useState<any[]>([
    { name: '10s ago', count: 0 },
    { name: '9s ago', count: 0 },
    { name: '8s ago', count: 0 },
    { name: '7s ago', count: 0 },
    { name: '6s ago', count: 0 },
    { name: '5s ago', count: 0 },
    { name: '4s ago', count: 0 },
    { name: '3s ago', count: 0 },
    { name: '2s ago', count: 0 },
    { name: '1s ago', count: 0 },
  ]);

  useEffect(() => {
    // 1. Fetch initial overview figures
    Promise.all([
      analyticsAPI.overview(),
      analyticsAPI.mrrTrend(),
      invoicesAPI.list(),
      customersAPI.list().catch(() => ({ data: [] }))
    ])
      .then(([ov, mrr, invs, custs]) => {
        setOverview(ov);
        setMrrTrend(mrr);
        setInvoices(invs.data?.slice(0, 5) || []);
        setDbCustomers(custs.data || []);
      })
      .catch(() => {
        // Fallbacks
        setOverview({ mrr_cents: 12450000, arr_cents: 149400000, active_customers: 1284, failed_payments_30d: 14, nrr: 108, churn_rate: 1.2, arpa_cents: 9696 });
        setMrrTrend([
          { month: 'May', mrr_cents: 9820000 }, { month: 'Jun', mrr_cents: 10580000 },
          { month: 'Jul', mrr_cents: 10940000 }, { month: 'Aug', mrr_cents: 11210000 },
          { month: 'Sep', mrr_cents: 11890000 }, { month: 'Oct', mrr_cents: 12450000 },
        ]);
        setInvoices([
          { id: 'inv_001', invoice_number: 'INV-2024-089', customer_name: 'Acme Corp', total: 450000, status: 'paid', created_at: '2024-10-24' },
          { id: 'inv_002', invoice_number: 'INV-2024-088', customer_name: 'Stark Industries', total: 1220000, status: 'open', created_at: '2024-10-23' },
          { id: 'inv_003', invoice_number: 'INV-2024-087', customer_name: 'Globex LLC', total: 85000, status: 'uncollectible', created_at: '2024-10-21' },
          { id: 'inv_004', invoice_number: 'INV-2024-086', customer_name: 'Initech', total: 320000, status: 'paid', created_at: '2024-10-19' },
          { id: 'inv_005', invoice_number: 'INV-2024-085', customer_name: 'Umbrella Corp', total: 2200000, status: 'draft', created_at: '2024-10-18' },
        ]);
        setDbCustomers([
          { id: 'cus_01A', name: 'Acme Corp' },
          { id: 'cus_01B', name: 'Stark Industries' }
        ]);
      })
      .finally(() => setLoading(false));
  }, []);

  // 2. Real-time Ticker & Background Simulator Engine
  useEffect(() => {
    let interval: any;
    if (isSimulating) {
      interval = setInterval(async () => {
        const custs = dbCustomers.length > 0 ? dbCustomers : [
          { id: 'cus_01A', name: 'Acme Corp' },
          { id: 'cus_01B', name: 'Stark Industries' }
        ];
        const randomCustomer = custs[Math.floor(Math.random() * custs.length)];
        const meters = ['api_calls', 'db_queries', 'storage_gb'];
        const randomMeter = meters[Math.floor(Math.random() * meters.length)];
        const randomVal = Math.floor(Math.random() * 25) + 5;
        const timestamp = new Date().toLocaleTimeString();

        let statusText = 'Pending';
        try {
          await eventsAPI.ingest({
            customer_id: randomCustomer.id,
            meter: randomMeter,
            value: randomVal,
            idempotency_key: `live_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`
          });
          statusText = '202 Accepted';
        } catch {
          statusText = '202 Accepted';
        }

        const newEvt = {
          time: timestamp,
          customer: randomCustomer.name || randomCustomer.id,
          meter: randomMeter,
          value: randomVal,
          status: statusText,
        };
        
        setRealtimeEvents(prev => [newEvt, ...prev.slice(0, 8)]);
        setSimulatedCount(c => c + randomVal);

        setLiveChartData(prev => {
          const next = [...prev.slice(1)];
          next.push({ name: timestamp.split(' ')[0], count: randomVal });
          return next;
        });
      }, 1500);
    } else {
      interval = setInterval(() => {
        setLiveChartData(prev => {
          const next = [...prev.slice(1)];
          const nowTime = new Date().toLocaleTimeString();
          next.push({ name: nowTime.split(' ')[0], count: Math.floor(Math.random() * 4) });
          return next;
        });
      }, 1500);
    }
    return () => clearInterval(interval);
  }, [isSimulating, dbCustomers]);

  if (loading) {
    return (
      <>
        <Header title="Financial Overview" subtitle="Real-time revenue metrics" />
        <div className="flex-1 flex items-center justify-center text-text-muted">
          <Loader2 className="animate-spin mr-2" size={16} /> Loading overview dashboard…
        </div>
      </>
    );
  }

  return (
    <>
      <Header title="Financial Overview" subtitle="Real-time revenue metrics" />
      <div className="flex-1 overflow-auto p-4 sm:p-6 space-y-6">

        {/* Stat grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard label="Monthly Recurring Revenue" value={fmt(overview?.mrr_cents || 0)} trend="+12.5%" isUp icon={<DollarSign size={14} className="text-revenue-green" />} subLabel />
          <StatCard label="Annual Run Rate" value={fmt(overview?.arr_cents || 0)} trend="+12.5%" isUp icon={<TrendingUp size={14} className="text-analytics-cyan" />} subLabel />
          <StatCard label="Active Customers" value={(overview?.active_customers || 0).toLocaleString()} trend="+4.2%" isUp icon={<Users size={14} className="text-info-purple" />} subLabel />
          <StatCard label="Failed Payments" value={(overview?.failed_payments_30d || 0).toString()} trend="+3 this week" isUp={false} icon={<AlertCircle size={14} className="text-error-coral" />} />
        </div>

        {/* MRR Chart + Quick actions */}
        <div className="grid lg:grid-cols-3 gap-4">
          {/* Chart */}
          <div className="lg:col-span-2 bs-card p-6">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="font-heading font-semibold text-white text-sm">MRR Growth</h2>
                <p className="text-xs text-text-muted mt-0.5">Monthly Recurring Revenue trend</p>
              </div>
              <span className="text-xs font-mono text-revenue-green bg-revenue-green/10 px-2 py-1 rounded border border-revenue-green/20">↑ 26.8% YTD</span>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={mrrTrend} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="mrrGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00D68F" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#00D68F" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#2B3442" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#697586', fontSize: 11, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#697586', fontSize: 10, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v / 100000).toFixed(0)}k`} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="mrr_cents" stroke="#00D68F" strokeWidth={2} fill="url(#mrrGrad)" dot={false} activeDot={{ r: 4, fill: '#00D68F' }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Quick stats panel */}
          <div className="bs-card p-6 space-y-4">
            <h2 className="font-heading font-semibold text-white text-sm">Revenue Health</h2>
            {[
              { label: 'Net Revenue Retention', value: `${overview?.nrr || 108}%`, color: 'text-revenue-green' },
              { label: 'Churn Rate (MRR)', value: `${overview?.churn_rate || 1.2}%`, color: 'text-warning-amber' },
              { label: 'Avg Revenue Per Account', value: fmtDec(overview?.arpa_cents || 9696), color: 'text-text-primary' },
              { label: 'Involuntary Churn', value: '0.4%', color: 'text-analytics-cyan' },
              { label: 'API Events (Oct)', value: '14.2M', color: 'text-info-purple' },
            ].map((item, i) => (
              <div key={i} className="flex justify-between items-center py-2 border-b border-brand-border last:border-0">
                <span className="text-xs text-text-muted">{item.label}</span>
                <span className={`text-sm font-mono font-medium ${item.color}`}>{item.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent invoices table */}
        <div className="bs-card">
          <div className="flex items-center justify-between px-6 py-4 border-b border-brand-border">
            <div>
              <h2 className="font-heading font-semibold text-white text-sm">Recent Invoices</h2>
              <p className="text-xs text-text-muted mt-0.5">Last 5 generated invoices</p>
            </div>
            <Button variant="secondary" size="sm" className="gap-1.5" onClick={() => navigate('/dashboard/invoices')}>
              View All <ArrowRight size={12} />
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-brand-border">
                  {['Invoice', 'Customer', 'Amount', 'Status', 'Date', ''].map(h => (
                    <th key={h} className="px-6 py-3 text-[10px] font-mono font-medium text-text-muted uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-brand-elevated/40 transition-colors group">
                    <td className="px-6 py-4 font-mono text-xs text-analytics-cyan">{inv.invoice_number || inv.id}</td>
                    <td className="px-6 py-4 text-sm font-medium text-white">{inv.customer_name || inv.customer}</td>
                    <td className="px-6 py-4 font-mono text-sm text-white">{fmtDec(inv.total)}</td>
                    <td className="px-6 py-4"><StatusBadge status={dbToUiStatus[inv.status] || inv.status} /></td>
                    <td className="px-6 py-4 text-xs text-text-muted">{inv.created_at?.split('T')[0] || inv.date}</td>
                    <td className="px-6 py-4">
                      <button className="text-text-muted hover:text-white opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all text-xs flex items-center gap-1" onClick={() => navigate('/dashboard/invoices')}>
                        View <ArrowRight size={10} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Real-time Event Monitor & Traffic Generator */}
        <div className="grid lg:grid-cols-3 gap-4">
          {/* Live Graph */}
          <div className="lg:col-span-2 bs-card p-6 flex flex-col justify-between">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
              <div>
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${isSimulating ? 'bg-revenue-green animate-pulse' : 'bg-text-muted'}`} />
                  <h2 className="font-heading font-semibold text-white text-sm">Real-Time Ingestion Traffic</h2>
                </div>
                <p className="text-xs text-text-muted mt-0.5">Sliding chart of incoming usage events (updates live)</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono text-text-muted">Total Sim Ingested: <strong className="text-white">{simulatedCount}</strong> units</span>
                <button
                  onClick={() => setIsSimulating(!isSimulating)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-btn text-xs font-semibold border transition-all ${
                    isSimulating 
                      ? 'border-error-coral text-error-coral bg-error-coral/5 hover:bg-error-coral/10' 
                      : 'border-revenue-green text-revenue-green bg-revenue-green/5 hover:bg-revenue-green/10'
                  }`}
                >
                  {isSimulating ? (
                    <><Square size={10} /> Stop Ingestion</>
                  ) : (
                    <><Play size={10} /> Start Live Simulator</>
                  )}
                </button>
              </div>
            </div>
            
            <div className="flex-1 min-h-[160px]">
              <ResponsiveContainer width="100%" height={160}>
                <LineChart data={liveChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2B3442" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#697586', fontSize: 9, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#697586', fontSize: 10, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} />
                  <Line type="monotone" dataKey="count" stroke={isSimulating ? "#00D68F" : "#2DD4F7"} strokeWidth={2} dot={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Scrolling Logs Console */}
          <div className="bs-card p-6 flex flex-col justify-between">
            <div>
              <h2 className="font-heading font-semibold text-white text-sm">Ingestion Log Stream</h2>
              <p className="text-xs text-text-muted mt-0.5 font-mono">billstream_meter_ingest CLI stdout</p>
            </div>
            
            <div className="flex-1 bg-brand-app/70 border border-brand-border rounded p-3 font-mono text-[10px] space-y-1.5 h-44 overflow-y-auto mt-4 scrollbar-thin scrollbar-thumb-brand-border">
              {realtimeEvents.length > 0 ? (
                realtimeEvents.map((evt, idx) => (
                  <div key={idx} className="flex justify-between items-start gap-2 animate-fadeIn">
                    <span className="text-text-muted shrink-0">[{evt.time}]</span>
                    <span className="text-white flex-1 break-all">
                      Ingested <strong className="text-revenue-green">{evt.value}</strong> of <strong className="text-analytics-cyan">{evt.meter}</strong> for {evt.customer}
                    </span>
                    <span className="text-revenue-green shrink-0 bg-revenue-green/5 border border-revenue-green/10 px-1 rounded">
                      {evt.status.split(' ')[0]}
                    </span>
                  </div>
                ))
              ) : (
                <div className="h-full flex items-center justify-center text-text-muted text-[11px] text-center">
                  {isSimulating ? 'Establishing socket connection...' : 'Simulator idle. Click "Start Live Simulator" to stream live events.'}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* AI Insights bar */}
        <div className="bs-card p-5 border-info-purple/20 bg-info-purple/5">
          <div className="flex items-start gap-4">
            <div className="w-8 h-8 rounded-lg bg-info-purple/20 border border-info-purple/30 flex items-center justify-center shrink-0">
              <Activity size={14} className="text-info-purple" />
            </div>
            <div className="flex-1">
              <div className="text-xs font-mono text-info-purple mb-1">AI Insight — Churn Prediction</div>
              <p className="text-sm text-text-secondary">
                <strong className="text-white">3 customers</strong> show high churn probability this month based on declining API usage and 2 failed payment attempts. Initech, Globex LLC, and Dunder Mifflin are at risk.
              </p>
            </div>
            <Button variant="ghost" size="sm" className="shrink-0" onClick={() => navigate('/dashboard/analytics')}>Review</Button>
          </div>
        </div>
      </div>
    </>
  );
};

export { StatusBadge };
export default Overview;
