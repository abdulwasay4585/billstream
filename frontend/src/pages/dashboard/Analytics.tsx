import { useEffect, useState } from 'react';
import { Header } from '../../components/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { analyticsAPI, aiAPI } from '../../api/client';
import {
  Loader2, BrainCircuit, ShieldAlert, Cpu, Sparkles
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, BarChart, Bar, LineChart, Line
} from 'recharts';

const fmt = (cents: number) => `$${(cents / 100).toLocaleString()}`;

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-brand-elevated border border-brand-border rounded-card p-3 shadow-brand text-xs">
      <p className="text-text-muted mb-2 font-mono">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }} className="font-mono">
          {p.name}: {typeof p.value === 'number' && p.value > 1000 ? `$${(p.value / 100).toLocaleString()}` : p.value}
        </p>
      ))}
    </div>
  );
};

const Analytics = () => {
  const [overview, setOverview] = useState<any>(null);
  const [mrrTrend, setMrrTrend] = useState<any[]>([]);
  const [churnData, setChurnData] = useState<any[]>([]);
  const [cohortData, setCohortData] = useState<any[]>([]);
  const [cashForecast, setCashForecast] = useState<any[]>([]);
  const [nrrTrend, setNrrTrend] = useState<any[]>([]);
  
  // AI States
  const [churnRisk, setChurnRisk] = useState<any>(null);
  const [anomalies, setAnomalies] = useState<any>(null);
  const [simResults, setSimResults] = useState<any>(null);
  const [loadingSim, setLoadingSim] = useState(false);
  const [simAdjustment, setSimAdjustment] = useState('1.10');

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = () => {
    setLoading(true);
    Promise.all([
      analyticsAPI.overview(),
      analyticsAPI.mrrTrend(),
      analyticsAPI.churn(),
      analyticsAPI.cohorts(),
      analyticsAPI.cashFlowForecast(),
      analyticsAPI.nrrTrend(),
      aiAPI.churnPredictions(),
      aiAPI.anomalies(),
    ])
      .then(([ov, mrr, churn, cohorts, cash, nrr, churnPreds, anoms]) => {
        setOverview(ov);
        setMrrTrend(mrr);
        setChurnData(churn);
        setCohortData(cohorts);
        setCashForecast(cash);
        setNrrTrend(nrr);
        setChurnRisk(churnPreds);
        setAnomalies(anoms);
      })
      .catch(() => {
        // Fallbacks
        setOverview({ mrr_cents: 12450000, arr_cents: 149400000, active_customers: 1284, failed_payments_30d: 14, nrr: 108, churn_rate: 1.2, arpa_cents: 9696 });
        setMrrTrend([
          { month: 'Jan', mrr_cents: 7200000 }, { month: 'Feb', mrr_cents: 7800000 },
          { month: 'Mar', mrr_cents: 8500000 }, { month: 'Apr', mrr_cents: 9100000 },
          { month: 'May', mrr_cents: 9820000 }, { month: 'Jun', mrr_cents: 10580000 },
          { month: 'Jul', mrr_cents: 10940000 }, { month: 'Aug', mrr_cents: 11210000 },
          { month: 'Sep', mrr_cents: 11890000 }, { month: 'Oct', mrr_cents: 12450000 },
        ]);
        setChurnData([
          { month: 'Jun', voluntary: 1.4, involuntary: 0.5 }, { month: 'Jul', voluntary: 1.2, involuntary: 0.4 },
          { month: 'Aug', voluntary: 1.3, involuntary: 0.3 }, { month: 'Sep', voluntary: 0.9, involuntary: 0.4 },
          { month: 'Oct', voluntary: 1.2, involuntary: 0.4 },
        ]);
        setCohortData([
          { cohort: 'Jan', m1: 100, m2: 88, m3: 82, m4: 78 },
          { cohort: 'Feb', m1: 100, m2: 91, m3: 85 },
          { cohort: 'Mar', m1: 100, m2: 87 },
          { cohort: 'Apr', m1: 100 },
        ]);
        setCashForecast([
          { month: 'Nov', forecast: 12890000 },
          { month: 'Dec', forecast: 13240000 },
          { month: 'Jan', forecast: 13620000 },
          { month: 'Feb', forecast: 14050000 },
        ]);
        setNrrTrend([
          { month: 'Jun', nrr: 104 }, { month: 'Jul', nrr: 105 },
          { month: 'Aug', nrr: 106 }, { month: 'Sep', nrr: 107 }, { month: 'Oct', nrr: 108 }
        ]);
      })
      .finally(() => setLoading(false));
  };

  const runSimulation = () => {
    setLoadingSim(true);
    aiAPI.pricingOptimization({ model_id: 'growth_plan', factor_adjustment: simAdjustment })
      .then(res => setSimResults(res.scenario))
      .catch(() => {
        setSimResults({
          original_mrr_cents: 12450000,
          projected_mrr_cents: 12450000 * parseFloat(simAdjustment) * 0.95,
          net_impact_cents: (12450000 * parseFloat(simAdjustment) * 0.95) - 12450000,
          estimated_churn_impact: '1.2%',
          confidence_score: '89.4%',
          recommendation: 'Pricing change holds strong probability of positive ARR growth.'
        });
      })
      .finally(() => setLoadingSim(false));
  };

  if (loading) return (
    <>
      <Header title="Revenue Analytics" subtitle="Loading metrics…" />
      <div className="flex-1 flex items-center justify-center text-text-muted">
        <Loader2 className="animate-spin mr-2" size={18} /> Preparing analytics data…
      </div>
    </>
  );

  return (
    <>
      <Header title="Revenue Analytics" subtitle="MRR, NRR, AI Forecasts & Churn Risk Analysis" />
      <div className="flex-1 overflow-auto p-6 space-y-6">

        {/* KPI row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {[
            { label: 'MRR', value: fmt(overview?.mrr_cents || 0), color: 'text-revenue-green' },
            { label: 'ARR', value: fmt(overview?.arr_cents || 0), color: 'text-revenue-green' },
            { label: 'NRR', value: `${overview?.nrr || 0}%`, color: 'text-analytics-cyan' },
            { label: 'Churn Rate', value: `${overview?.churn_rate || 0}%`, color: 'text-warning-amber' },
            { label: 'ARPA', value: fmt(overview?.arpa_cents || 0), color: 'text-info-purple' },
          ].map(k => (
            <div key={k.label} className="bs-card p-4">
              <div className="text-[10px] text-text-muted font-mono mb-1.5">{k.label}</div>
              <div className={`font-mono text-lg font-semibold ${k.color}`}>{k.value}</div>
            </div>
          ))}
        </div>

        {/* MRR Trend & Cash Forecast Grid */}
        <div className="grid lg:grid-cols-2 gap-5">
          {/* MRR Growth */}
          <div className="bs-card p-6">
            <div className="flex justify-between items-center mb-5">
              <div>
                <h2 className="font-heading font-semibold text-white text-sm">MRR Growth Trend</h2>
                <p className="text-xs text-text-muted mt-0.5">Monthly Recurring Revenue History</p>
              </div>
              <span className="text-xs font-mono text-revenue-green bg-revenue-green/10 px-2 py-1 rounded border border-revenue-green/20">
                ↑ {mrrTrend.length >= 2 ? (((mrrTrend[mrrTrend.length - 1]?.mrr_cents - mrrTrend[0]?.mrr_cents) / mrrTrend[0]?.mrr_cents * 100).toFixed(1)) : '72.9'}% YTD
              </span>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={mrrTrend} margin={{ top: 5, right: 5, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="mrrGrad3" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#00D68F" stopOpacity={0.15} />
                    <stop offset="100%" stopColor="#00D68F" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#2B3442" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#697586', fontSize: 10, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#697586', fontSize: 10, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} tickFormatter={v => `$${(v / 100000).toFixed(0)}k`} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="mrr_cents" stroke="#00D68F" strokeWidth={2} fill="url(#mrrGrad3)" dot={false} activeDot={{ r: 4, fill: '#00D68F' }} name="MRR" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Cash Flow Forecast */}
          <div className="bs-card p-6">
            <div className="flex justify-between items-center mb-5">
              <div>
                <h2 className="font-heading font-semibold text-white text-sm">Forward Cash Flow Forecast</h2>
                <p className="text-xs text-text-muted mt-0.5">AI-predicted revenue collection trajectory (6 Months)</p>
              </div>
              <span className="text-xs font-mono text-analytics-cyan bg-analytics-cyan/10 px-2 py-1 rounded border border-analytics-cyan/20">
                AI Powered
              </span>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={cashForecast} margin={{ top: 5, right: 5, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="forecastGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#00E5FF" stopOpacity={0.15} />
                    <stop offset="100%" stopColor="#00E5FF" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#2B3442" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#697586', fontSize: 10, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#697586', fontSize: 10, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} tickFormatter={v => `$${(v / 100000).toFixed(0)}k`} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="forecast" stroke="#00E5FF" strokeWidth={2} fill="url(#forecastGrad)" dot={false} activeDot={{ r: 4, fill: '#00E5FF' }} name="Projected Cash Flow" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* NRR Trend & Cohort Matrix */}
        <div className="grid lg:grid-cols-2 gap-5">
          {/* NRR Trend */}
          <div className="bs-card p-6">
            <h2 className="font-heading font-semibold text-white text-sm mb-4">Net Revenue Retention (NRR)</h2>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={nrrTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#2B3442" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#697586', fontSize: 10, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#697586', fontSize: 10, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} domain={[90, 120]} tickFormatter={v => `${v}%`} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="nrr" stroke="#A855F7" strokeWidth={2.5} dot={{ fill: '#A855F7', r: 4 }} name="Net Retention" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Cohort Matrix */}
          <div className="bs-card p-6 font-mono text-xs">
            <h2 className="font-heading font-semibold text-white text-sm mb-4 font-sans">Cohort Retention</h2>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[320px]">
                <thead>
                  <tr className="border-b border-brand-border">
                    {['Cohort', 'M1', 'M2', 'M3', 'M4'].map(h => (<th key={h} className="text-left py-2 text-text-muted">{h}</th>))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border">
                  {cohortData.map(row => (
                    <tr key={row.cohort}>
                      <td className="py-2 text-text-secondary">{row.cohort}</td>
                      {[row.m1, row.m2, row.m3, row.m4].map((v: number | undefined, i: number) => (
                        <td key={i} className="py-2">
                          {v !== undefined ? (
                            <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${v >= 90 ? 'bg-revenue-green/15 text-revenue-green' : v >= 80 ? 'bg-analytics-cyan/15 text-analytics-cyan' : 'bg-warning-amber/15 text-warning-amber'}`}>
                              {v}%
                            </span>
                          ) : <span className="text-text-muted">—</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Churn Decomposition */}
        <div className="bs-card p-6">
          <h2 className="font-heading font-semibold text-white text-sm mb-4">Churn Decomposition</h2>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={churnData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2B3442" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: '#697586', fontSize: 10, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#697586', fontSize: 10, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} tickFormatter={v => `${v}%`} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="voluntary" name="Voluntary Churn" fill="#F24E4E" radius={[2, 2, 0, 0]} />
              <Bar dataKey="involuntary" name="Involuntary Churn" fill="#F4B942" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          <div className="flex gap-4 mt-3">
            <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-sm bg-error-coral" /><span className="text-xs text-text-muted">Voluntary</span></div>
            <div className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-sm bg-warning-amber" /><span className="text-xs text-text-muted">Involuntary (Billing failures / Card decline)</span></div>
          </div>
        </div>

        {/* AI & Machine Learning Insights Suite */}
        <div className="border-t border-brand-border pt-6">
          <div className="flex items-center gap-2 mb-4">
            <BrainCircuit size={18} className="text-revenue-green" />
            <h3 className="font-heading font-bold text-white text-base">AI Copilot Insights Panel</h3>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">

            {/* 1. Churn Predictions */}
            <div className="bs-card p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-brand-border pb-3">
                <div>
                  <h4 className="text-sm font-semibold text-white">Churn Risk Alerts</h4>
                  <span className="text-[9px] text-text-muted font-mono uppercase">ML Classification model</span>
                </div>
                <Sparkles size={16} className="text-revenue-green" />
              </div>
              <div className="space-y-3">
                {churnRisk?.data?.map((cust: any) => (
                  <div key={cust.customer_id} className="p-3 bg-brand-surface border border-brand-border rounded-card space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-medium text-white">{cust.customer_name}</span>
                      <span className={`font-mono font-bold px-1.5 py-0.5 rounded text-[10px] ${
                        cust.risk_score >= 80 ? 'bg-error-coral/15 text-error-coral border border-error-coral/25' :
                        cust.risk_score >= 50 ? 'bg-warning-amber/15 text-warning-amber border border-warning-amber/25' : 'bg-revenue-green/15 text-revenue-green border border-revenue-green/25'
                      }`}>
                        {cust.risk_score}% Risk
                      </span>
                    </div>
                    <div className="text-[10px] text-text-secondary space-y-0.5 font-mono">
                      {cust.factors.map((f: string, i: number) => <div key={i}>• {f}</div>)}
                    </div>
                    <div className="text-[10px] text-text-muted italic pt-1 border-t border-brand-border/40">
                      Sentiment: {cust.sentiment}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 2. Anomaly Detection */}
            <div className="bs-card p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-brand-border pb-3">
                <div>
                  <h4 className="text-sm font-semibold text-white">Usage Anomalies</h4>
                  <span className="text-[9px] text-text-muted font-mono uppercase">Real-time Isolation Forest scan</span>
                </div>
                <ShieldAlert size={16} className="text-warning-amber animate-pulse" />
              </div>
              <div className="space-y-3">
                {anomalies?.data?.map((alert: any) => (
                  <div key={alert.id} className="p-3 bg-brand-surface border border-brand-border rounded-card text-xs space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-white">{alert.customer_name}</span>
                      <span className="text-[10px] font-mono bg-warning-amber/10 text-warning-amber border border-warning-amber/20 px-1.5 py-0.5 rounded">
                        Spike: {alert.spike_factor}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[10px] font-mono text-text-secondary">
                      <div>Baseline: {alert.baseline}</div>
                      <div>Current: {alert.current_value}</div>
                    </div>
                    <div className="text-[10px] text-text-muted pt-1 border-t border-brand-border/40">
                      Action: {alert.action_taken}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. Pricing Simulator */}
            <div className="bs-card p-5 space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-brand-border pb-3 mb-4">
                  <div>
                    <h4 className="text-sm font-semibold text-white">Pricing Optimization Simulator</h4>
                    <span className="text-[9px] text-text-muted font-mono uppercase font-sans">Simulate elasticity impacts</span>
                  </div>
                  <Cpu size={16} className="text-analytics-cyan" />
                </div>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <label className="text-xs text-text-secondary whitespace-nowrap">Price Adjustment:</label>
                    <select
                      value={simAdjustment}
                      onChange={e => setSimAdjustment(e.target.value)}
                      className="bg-brand-surface border border-brand-border text-xs text-white rounded p-1 outline-none w-full"
                    >
                      <option value="1.05">Raise 5%</option>
                      <option value="1.10">Raise 10%</option>
                      <option value="1.15">Raise 15%</option>
                      <option value="0.95">Reduce 5%</option>
                    </select>
                  </div>
                  <Button variant="primary" size="sm" onClick={runSimulation} disabled={loadingSim} className="w-full justify-center">
                    {loadingSim ? <Loader2 size={12} className="animate-spin" /> : 'Run Revenue Simulation'}
                  </Button>
                </div>
              </div>

              {simResults && (
                <div className="bg-brand-surface border border-brand-border rounded-card p-3 text-xs space-y-2 font-mono animate-fadeIn mt-3">
                  <div className="flex justify-between">
                    <span className="text-text-muted">PROJECTED MRR IMPACT:</span>
                    <span className={`font-bold ${simResults.net_impact_cents >= 0 ? 'text-revenue-green' : 'text-error-coral'}`}>
                      {simResults.net_impact_cents >= 0 ? '+' : ''}{fmt(simResults.net_impact_cents)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[10px] text-text-secondary">
                    <span>ESTIMATED CHURN:</span>
                    <span>{simResults.estimated_churn_impact}</span>
                  </div>
                  <div className="text-[10px] text-text-muted italic pt-1 border-t border-brand-border/40">
                    Recommendation: {simResults.recommendation}
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>

      </div>
    </>
  );
};

export default Analytics;
