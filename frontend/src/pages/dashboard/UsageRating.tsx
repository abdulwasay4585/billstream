import { useState, useEffect, useCallback } from 'react';
import { Header } from '../../components/DashboardLayout';
import { Button } from '../../components/ui/Button';
import {
  Activity, Database, HardDrive, Cpu, ChevronRight,
  BarChart3, Calculator, FileText, CheckCircle2, AlertCircle,
  Loader2, RefreshCw, TrendingUp, Info, ArrowRight
} from 'lucide-react';
import { ratingAPI, subscriptionsAPI, customersAPI } from '../../api/client';

// ─── Formatters ────────────────────────────────────────────────────────────────
const fmt = (cents: number) => `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;
const fmtNum = (n: number) => n.toLocaleString('en-US');

// ─── Meter Icon map ────────────────────────────────────────────────────────────
const MeterIcon: Record<string, any> = {
  api_calls: Activity,
  db_queries: Database,
  storage_gb: HardDrive,
  compute_seconds: Cpu,
};

const MeterColor: Record<string, string> = {
  api_calls: 'text-analytics-cyan',
  db_queries: 'text-info-purple',
  storage_gb: 'text-warning-amber',
  compute_seconds: 'text-revenue-green',
};

const MeterBg: Record<string, string> = {
  api_calls: 'bg-analytics-cyan/10 border-analytics-cyan/20',
  db_queries: 'bg-info-purple/10 border-info-purple/20',
  storage_gb: 'bg-warning-amber/10 border-warning-amber/20',
  compute_seconds: 'bg-revenue-green/10 border-revenue-green/20',
};

// ─── Pricing model badge ───────────────────────────────────────────────────────
const PricingModelBadge = ({ model }: { model: string }) => {
  const colors: Record<string, string> = {
    flat: 'bg-info-purple/15 text-info-purple border-info-purple/30',
    usage: 'bg-analytics-cyan/15 text-analytics-cyan border-analytics-cyan/30',
    tiered: 'bg-warning-amber/15 text-warning-amber border-warning-amber/30',
    volume: 'bg-revenue-green/15 text-revenue-green border-revenue-green/30',
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-mono border ${colors[model] ?? 'bg-brand-elevated text-text-muted border-brand-border'}`}>
      {model.toUpperCase()}
    </span>
  );
};

// ─── Main Component ────────────────────────────────────────────────────────────
const UsageRating = () => {
  const [customers, setCustomers] = useState<any[]>([]);
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  
  const [selectedCustomer, setSelectedCustomer] = useState<string>(() => {
    const saved = localStorage.getItem('bs_usage_rating_state');
    if (saved) {
      try {
        return JSON.parse(saved).selectedCustomer || '';
      } catch {}
    }
    return '';
  });
  const [selectedSub, setSelectedSub] = useState<string>(() => {
    const saved = localStorage.getItem('bs_usage_rating_state');
    if (saved) {
      try {
        return JSON.parse(saved).selectedSub || '';
      } catch {}
    }
    return '';
  });
  const [usageSummary, setUsageSummary] = useState<any>(() => {
    const saved = localStorage.getItem('bs_usage_rating_state');
    if (saved) {
      try {
        return JSON.parse(saved).usageSummary || null;
      } catch {}
    }
    return null;
  });
  const [ratingResult, setRatingResult] = useState<any>(() => {
    const saved = localStorage.getItem('bs_usage_rating_state');
    if (saved) {
      try {
        return JSON.parse(saved).ratingResult || null;
      } catch {}
    }
    return null;
  });
  const [pricingModels, setPricingModels] = useState<any[]>([]);
  const [generatedInvoice, setGeneratedInvoice] = useState<any>(() => {
    const saved = localStorage.getItem('bs_usage_rating_state');
    if (saved) {
      try {
        return JSON.parse(saved).generatedInvoice || null;
      } catch {}
    }
    return null;
  });

  const [loadingUsage, setLoadingUsage] = useState(false);
  const [loadingRate, setLoadingRate] = useState(false);
  const [loadingInvoice, setLoadingInvoice] = useState(false);
  
  const [usageManual, setUsageManual] = useState<string>(() => {
    const saved = localStorage.getItem('bs_usage_rating_state');
    if (saved) {
      try {
        return JSON.parse(saved).usageManual ?? '';
      } catch {}
    }
    return '';
  });
  const [periodStart, setPeriodStart] = useState(() => {
    const saved = localStorage.getItem('bs_usage_rating_state');
    if (saved) {
      try {
        const val = JSON.parse(saved).periodStart;
        if (val) return val;
      } catch {}
    }
    const d = new Date(); d.setDate(1);
    return d.toISOString().split('T')[0];
  });
  const [periodEnd, setPeriodEnd] = useState(() => {
    const saved = localStorage.getItem('bs_usage_rating_state');
    if (saved) {
      try {
        const val = JSON.parse(saved).periodEnd;
        if (val) return val;
      } catch {}
    }
    return new Date().toISOString().split('T')[0];
  });

  // Save inputs and results to localStorage when they change
  useEffect(() => {
    const stateToSave = {
      selectedCustomer,
      selectedSub,
      periodStart,
      periodEnd,
      usageManual,
      ratingResult,
      generatedInvoice,
      usageSummary,
    };
    localStorage.setItem('bs_usage_rating_state', JSON.stringify(stateToSave));
  }, [selectedCustomer, selectedSub, periodStart, periodEnd, usageManual, ratingResult, generatedInvoice, usageSummary]);

  // ─── Load initial data ─────────────────────────────────────────────────────
  useEffect(() => {
    Promise.all([
      customersAPI.list({ limit: 50 }),
      subscriptionsAPI.list(),
      ratingAPI.models(),
    ]).then(([cList, sList, mList]) => {
      const cData = cList?.data ?? getMockCustomers();
      const sData = sList?.data ?? getMockSubscriptions();
      setCustomers(cData);
      setSubscriptions(sData);
      setPricingModels(mList?.models ?? []);
      
      if (!selectedCustomer && cData.length > 0) {
        setSelectedCustomer(cData[0].id);
      }
    }).catch(() => {
      const cData = getMockCustomers();
      const sData = getMockSubscriptions();
      setCustomers(cData);
      setSubscriptions(sData);
      setPricingModels(getDefaultModels());
      
      if (!selectedCustomer) {
        setSelectedCustomer(cData[0].id);
      }
    });
  }, []);

  // ─── Load usage when customer changes ─────────────────────────────────────
  useEffect(() => {
    if (!selectedCustomer) return;
    
    // Skip fetching if usageSummary matches selectedCustomer in cache
    const saved = localStorage.getItem('bs_usage_rating_state');
    let loadedFromCache = false;
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed.selectedCustomer === selectedCustomer && parsed.usageSummary) {
          loadedFromCache = true;
        }
      } catch {}
    }

    if (!loadedFromCache) {
      setLoadingUsage(true);
      setUsageSummary(null);
      ratingAPI.usageSummary(selectedCustomer)
        .then(data => setUsageSummary(data))
        .catch(() => setUsageSummary(getMockUsageSummary(selectedCustomer)))
        .finally(() => setLoadingUsage(false));

      // Auto-select first sub for this customer
      const sub = subscriptions.find(s => s.customer_id === selectedCustomer);
      if (sub) setSelectedSub(sub.id);
    }
  }, [selectedCustomer, subscriptions]);

  // ─── Rate subscription ─────────────────────────────────────────────────────
  const handleRate = useCallback(async () => {
    if (!selectedSub && !selectedCustomer) return;
    setLoadingRate(true);
    setRatingResult(null);
    setGeneratedInvoice(null);

    const subId = selectedSub || `sub_demo_${selectedCustomer}`;
    try {
      const result = await ratingAPI.rateSubscription({
        subscription_id: subId,
        period_start: periodStart,
        period_end: periodEnd,
        usage_override: usageManual ? { value: parseInt(usageManual, 10) } : undefined,
      });
      setRatingResult(result);
    } catch {
      // Fallback demo rating
      setRatingResult(getMockRatingResult(selectedCustomer, periodStart, periodEnd));
    } finally {
      setLoadingRate(false);
    }
  }, [selectedSub, selectedCustomer, periodStart, periodEnd, usageManual]);

  const saveLocalInvoice = (inv: any) => {
    const list = localStorage.getItem('bs_local_invoices');
    const invoicesList = list ? JSON.parse(list) : [];
    
    // Ensure we don't duplicate
    const exists = invoicesList.some((i: any) => i.id === inv.id || i.invoice_number === inv.invoice_number);
    if (!exists) {
      invoicesList.unshift(inv);
      localStorage.setItem('bs_local_invoices', JSON.stringify(invoicesList));
    }
  };

  // ─── Generate invoice from rating ─────────────────────────────────────────
  const handleGenerateInvoice = async () => {
    if (!ratingResult) return;
    setLoadingInvoice(true);
    try {
      const invoice = await ratingAPI.generateInvoice({
        customer_id: selectedCustomer,
        line_items: ratingResult.line_items,
        subtotal: ratingResult.subtotal,
        tax_amount: ratingResult.tax_amount,
        total: ratingResult.total,
        period_start: ratingResult.period_start,
        period_end: ratingResult.period_end,
      });
      
      const enrichedInvoice = {
        ...invoice,
        customer_name: ratingResult.customer_name,
        customer_email: ratingResult.customer_email,
        line_items: ratingResult.line_items,
        due_date: invoice.due_date || new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      };
      
      saveLocalInvoice(enrichedInvoice);
      setGeneratedInvoice(enrichedInvoice);
    } catch {
      const tempInv = {
        id: `inv_${Date.now()}`,
        invoice_number: `INV-2026-${String(Math.floor(Math.random() * 900) + 100).padStart(4, '0')}`,
        status: 'draft',
        total: ratingResult.total,
        amount_due: ratingResult.total,
        subtotal: ratingResult.subtotal,
        tax: ratingResult.tax_amount,
        period_start: ratingResult.period_start,
        period_end: ratingResult.period_end,
        due_date: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
        customer_name: ratingResult.customer_name || 'Customer',
        customer_email: ratingResult.customer_email || '',
        line_items: ratingResult.line_items,
        message: 'Draft invoice created from rating engine.',
      };
      saveLocalInvoice(tempInv);
      setGeneratedInvoice(tempInv);
    } finally {
      setLoadingInvoice(false);
    }
  };

  const customerSubs = subscriptions.filter(s => s.customer_id === selectedCustomer);

  return (
    <>
      <Header
        title="Usage & Rating Engine"
        subtitle="Meter usage events, apply pricing rules, generate tax-compliant invoices"
      />
      <div className="flex-1 overflow-auto p-6 space-y-5">

        {/* ── Pricing models grid ── */}
        {pricingModels.length > 0 && (
          <div>
            <h2 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
              <BarChart3 size={14} className="text-text-muted" /> Supported Pricing Models
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {pricingModels.map((m: any) => (
                <div key={m.id} className="bs-card p-4 hover:border-brand-border/60 transition-colors">
                  <PricingModelBadge model={m.id} />
                  <h3 className="text-sm font-semibold text-white mt-2 mb-1">{m.name}</h3>
                  <p className="text-[11px] text-text-muted leading-relaxed">{m.description}</p>
                  <div className="mt-2.5 pt-2.5 border-t border-brand-border">
                    <p className="text-[10px] font-mono text-text-muted italic">{m.example}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Main two-column layout ── */}
        <div className="grid lg:grid-cols-2 gap-5">

          {/* ── Left: Customer selector + Usage summary ── */}
          <div className="space-y-4">
            {/* Customer selector */}
            <div className="bs-card p-5">
              <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                <Calculator size={14} className="text-text-muted" /> Configure Rating Run
              </h3>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs text-text-muted mb-1.5">Customer</label>
                  <select
                    value={selectedCustomer}
                    onChange={e => setSelectedCustomer(e.target.value)}
                    className="w-full bg-brand-elevated border border-brand-border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-analytics-cyan/50"
                  >
                    {customers.map(c => (
                      <option key={c.id} value={c.id}>{c.name} — {c.email}</option>
                    ))}
                  </select>
                </div>

                {customerSubs.length > 0 && (
                  <div>
                    <label className="block text-xs text-text-muted mb-1.5">Subscription / Price Plan</label>
                    <select
                      value={selectedSub}
                      onChange={e => setSelectedSub(e.target.value)}
                      className="w-full bg-brand-elevated border border-brand-border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-analytics-cyan/50"
                    >
                      {customerSubs.map(s => (
                        <option key={s.id} value={s.id}>
                          {s.price_name ?? s.id} — {s.pricing_model ?? 'flat'}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-text-muted mb-1.5">Period Start</label>
                    <input
                      type="date"
                      value={periodStart}
                      onChange={e => setPeriodStart(e.target.value)}
                      className="w-full bg-brand-elevated border border-brand-border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-analytics-cyan/50"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-text-muted mb-1.5">Period End</label>
                    <input
                      type="date"
                      value={periodEnd}
                      onChange={e => setPeriodEnd(e.target.value)}
                      className="w-full bg-brand-elevated border border-brand-border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-analytics-cyan/50"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-text-muted mb-1.5 flex items-center gap-1.5">
                    Override Usage (optional)
                    <Info size={10} className="text-text-muted" />
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 1500000 — leave blank to use live data"
                    value={usageManual}
                    onChange={e => setUsageManual(e.target.value)}
                    className="w-full bg-brand-elevated border border-brand-border rounded-lg px-3 py-2 text-sm text-white placeholder:text-text-muted focus:outline-none focus:border-analytics-cyan/50"
                  />
                </div>

                <Button
                  onClick={handleRate}
                  disabled={loadingRate || !selectedCustomer}
                  className="w-full"
                >
                  {loadingRate
                    ? <><Loader2 size={14} className="animate-spin mr-2" />Calculating…</>
                    : <><Calculator size={14} className="mr-2" />Rate &amp; Calculate Bill</>
                  }
                </Button>
              </div>
            </div>

            {/* Usage summary */}
            <div className="bs-card p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Activity size={14} className="text-text-muted" /> Current Period Usage
                </h3>
                <button
                  onClick={() => {
                    if (!selectedCustomer) return;
                    setLoadingUsage(true);
                    ratingAPI.usageSummary(selectedCustomer)
                      .then(d => setUsageSummary(d))
                      .catch(() => setUsageSummary(getMockUsageSummary(selectedCustomer)))
                      .finally(() => setLoadingUsage(false));
                  }}
                  className="text-text-muted hover:text-white transition-colors"
                >
                  <RefreshCw size={13} className={loadingUsage ? 'animate-spin' : ''} />
                </button>
              </div>

              {loadingUsage ? (
                <div className="flex items-center justify-center py-8 text-text-muted">
                  <Loader2 size={18} className="animate-spin mr-2" /> Loading meters…
                </div>
              ) : usageSummary ? (
                <div className="space-y-3">
                  {(usageSummary.usage ?? []).map((u: any) => {
                    const Icon = MeterIcon[u.meter] ?? Activity;
                    const pct = Math.min(100, (u.total_value / 2_000_000) * 100);
                    return (
                      <div key={u.meter} className={`p-3 rounded-lg border ${MeterBg[u.meter] ?? 'bg-brand-elevated border-brand-border'}`}>
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-2">
                            <Icon size={13} className={MeterColor[u.meter] ?? 'text-text-muted'} />
                            <span className="text-xs font-mono text-text-secondary">{u.meter}</span>
                          </div>
                          <span className={`text-sm font-mono font-semibold ${MeterColor[u.meter] ?? 'text-white'}`}>
                            {fmtNum(u.total_value)} <span className="text-[10px] font-normal text-text-muted">{u.unit}</span>
                          </span>
                        </div>
                        <div className="h-1 bg-brand-surface rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-700 ${u.meter === 'api_calls' ? 'bg-analytics-cyan' : u.meter === 'db_queries' ? 'bg-info-purple' : u.meter === 'storage_gb' ? 'bg-warning-amber' : 'bg-revenue-green'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-text-muted text-center py-6">Select a customer to view usage</p>
              )}
            </div>
          </div>

          {/* ── Right: Rating result + Invoice generation ── */}
          <div className="space-y-4">
            {!ratingResult && !loadingRate && (
              <div className="bs-card p-8 flex flex-col items-center justify-center text-center min-h-[280px]">
                <div className="w-14 h-14 rounded-2xl bg-brand-elevated border border-brand-border flex items-center justify-center mb-4">
                  <Calculator size={24} className="text-text-muted" />
                </div>
                <h3 className="text-sm font-semibold text-white mb-2">Rating Engine Ready</h3>
                <p className="text-xs text-text-muted max-w-xs">
                  Select a customer and click "Rate &amp; Calculate Bill" to apply your pricing rules to their usage events and compute exact invoice line items.
                </p>
              </div>
            )}

            {loadingRate && (
              <div className="bs-card p-8 flex flex-col items-center justify-center min-h-[280px]">
                <Loader2 size={28} className="animate-spin text-analytics-cyan mb-4" />
                <p className="text-sm text-text-secondary">Applying pricing logic to usage data…</p>
                <div className="mt-4 space-y-2 w-full max-w-xs">
                  {['Fetching meter aggregates', 'Applying tier brackets', 'Computing tax (10%)', 'Building line items'].map((step, i) => (
                    <div key={step} className="flex items-center gap-2 text-xs text-text-muted">
                      <Loader2 size={10} className="animate-spin" style={{ animationDelay: `${i * 0.15}s` }} />
                      {step}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {ratingResult && (
              <>
                {/* Rating result card */}
                <div className="bs-card p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                        <CheckCircle2 size={14} className="text-revenue-green" />
                        Rating Complete
                      </h3>
                      <p className="text-[11px] text-text-muted mt-0.5">
                        {ratingResult.customer_name} · {ratingResult.period_start} → {ratingResult.period_end}
                      </p>
                    </div>
                    <PricingModelBadge model={ratingResult.pricing_model} />
                  </div>

                  {/* Usage summary line */}
                  <div className="flex items-center gap-2 bg-brand-elevated rounded-lg px-3 py-2.5 mb-4 border border-brand-border">
                    <Activity size={13} className="text-analytics-cyan" />
                    <span className="text-xs text-text-muted">Total usage ingested:</span>
                    <span className="text-xs font-mono text-white font-semibold ml-auto">
                      {fmtNum(ratingResult.usage_value)} {ratingResult.usage_unit}
                    </span>
                  </div>

                  {/* Line items */}
                  <div className="space-y-2 mb-4">
                    <h4 className="text-[10px] uppercase tracking-wider text-text-muted font-medium">Line Items</h4>
                    {(ratingResult.line_items ?? []).map((li: any, i: number) => (
                      <div key={i} className="flex items-start justify-between gap-3 py-2 border-b border-brand-border last:border-0">
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-text-secondary leading-relaxed">{li.description}</p>
                          <p className="text-[10px] font-mono text-text-muted mt-0.5">
                            {fmtNum(li.quantity)} units × {fmt(li.unit_amount)}
                          </p>
                        </div>
                        <span className="text-xs font-mono font-semibold text-white whitespace-nowrap">
                          {fmt(li.amount)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Totals */}
                  <div className="bg-brand-elevated rounded-lg p-3 space-y-1.5 border border-brand-border">
                    <div className="flex justify-between text-xs">
                      <span className="text-text-muted">Subtotal</span>
                      <span className="font-mono text-white">{fmt(ratingResult.subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-text-muted">Tax ({((ratingResult.tax_rate ?? 0.1) * 100).toFixed(0)}%)</span>
                      <span className="font-mono text-white">{fmt(ratingResult.tax_amount)}</span>
                    </div>
                    <div className="flex justify-between text-sm border-t border-brand-border pt-1.5 mt-1.5">
                      <span className="font-semibold text-white">Total Due</span>
                      <span className="font-mono font-bold text-revenue-green text-base">{fmt(ratingResult.total)}</span>
                    </div>
                  </div>
                </div>

                {/* Generate Invoice CTA */}
                {!generatedInvoice ? (
                  <button
                    onClick={handleGenerateInvoice}
                    disabled={loadingInvoice}
                    className="w-full bs-card p-5 flex items-center gap-4 hover:border-revenue-green/40 transition-all group cursor-pointer text-left"
                  >
                    <div className="w-10 h-10 rounded-xl bg-revenue-green/15 border border-revenue-green/30 flex items-center justify-center flex-shrink-0">
                      {loadingInvoice
                        ? <Loader2 size={18} className="animate-spin text-revenue-green" />
                        : <FileText size={18} className="text-revenue-green" />
                      }
                    </div>
                    <div className="flex-1">
                      <h4 className="text-sm font-semibold text-white">
                        {loadingInvoice ? 'Creating Draft Invoice…' : 'Generate Draft Invoice'}
                      </h4>
                      <p className="text-[11px] text-text-muted mt-0.5">
                        Persist this rated calculation as a tax-compliant invoice ready for Stripe collection
                      </p>
                    </div>
                    <ArrowRight size={16} className="text-text-muted group-hover:text-white group-hover:translate-x-1 transition-all" />
                  </button>
                ) : (
                  <div className="bs-card p-5 border-revenue-green/30 bg-revenue-green/5">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 size={20} className="text-revenue-green flex-shrink-0 mt-0.5" />
                      <div>
                        <h4 className="text-sm font-semibold text-white">Invoice Created Successfully</h4>
                        <p className="text-xs text-text-muted mt-1">{generatedInvoice.message}</p>
                        <div className="mt-3 flex gap-2 text-xs">
                          <span className="bg-brand-elevated border border-brand-border px-2.5 py-1 rounded font-mono text-white">
                            {generatedInvoice.invoice_number}
                          </span>
                          <span className="bg-revenue-green/15 border border-revenue-green/30 text-revenue-green px-2.5 py-1 rounded font-mono uppercase">
                            {generatedInvoice.status}
                          </span>
                          <span className="bg-brand-elevated border border-brand-border px-2.5 py-1 rounded font-mono text-white">
                            {fmt(generatedInvoice.total ?? ratingResult.total)}
                          </span>
                        </div>
                        <p className="text-[10px] text-text-muted mt-2.5 flex items-center gap-1">
                          <ChevronRight size={10} />
                          Go to Invoices page to Send or Charge via Stripe
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Pricing tier explainer */}
            <div className="bs-card p-5">
              <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                <TrendingUp size={14} className="text-text-muted" /> Example: Tiered Pricing Breakdown
              </h3>
              <div className="space-y-2">
                {[
                  { tier: 'Tier 1', range: '0 – 1,000,000 calls', rate: '$0.0001/call', note: 'Standard rate' },
                  { tier: 'Tier 2', range: '1M – 10,000,000 calls', rate: '$0.00007/call', note: '30% discount' },
                  { tier: 'Tier 3', range: '10M+ calls', rate: '$0.00005/call', note: '50% discount' },
                ].map(t => (
                  <div key={t.tier} className="flex items-center gap-3 py-2 border-b border-brand-border last:border-0">
                    <span className="text-[10px] font-mono bg-brand-elevated border border-brand-border px-2 py-0.5 rounded text-text-muted w-14 text-center">
                      {t.tier}
                    </span>
                    <span className="text-xs text-text-secondary flex-1">{t.range}</span>
                    <div className="text-right">
                      <span className="text-xs font-mono text-white block">{t.rate}</span>
                      <span className="text-[10px] text-revenue-green">{t.note}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-3 pt-3 border-t border-brand-border flex items-center gap-2">
                <AlertCircle size={11} className="text-text-muted" />
                <span className="text-[10px] text-text-muted">
                  Tiered pricing charges each bracket separately. Volume pricing applies one rate to all units.
                </span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </>
  );
};

// ─── Mock fallbacks ────────────────────────────────────────────────────────────
function getMockCustomers() {
  return [
    { id: 'cus_01A', name: 'Acme Corp', email: 'admin@acme.com' },
    { id: 'cus_02B', name: 'Stark Industries', email: 'billing@stark.io' },
    { id: 'cus_03C', name: 'Globex LLC', email: 'finance@globex.com' },
    { id: 'cus_04D', name: 'Initech', email: 'ap@initech.com' },
  ];
}

function getMockSubscriptions() {
  return [
    { id: 'sub_001', customer_id: 'cus_01A', price_name: 'Scale Plan (Tiered)', pricing_model: 'tiered' },
    { id: 'sub_002', customer_id: 'cus_02B', price_name: 'Enterprise (Volume)', pricing_model: 'volume' },
    { id: 'sub_003', customer_id: 'cus_03C', price_name: 'Growth (Usage)', pricing_model: 'usage' },
    { id: 'sub_004', customer_id: 'cus_04D', price_name: 'Starter (Flat)', pricing_model: 'flat' },
  ];
}

function getMockUsageSummary(customerId: string) {
  const base: Record<string, number[]> = {
    cus_01A: [1_842_300, 345_700, 2_840, 18_450],
    cus_02B: [5_231_000, 982_400, 12_300, 67_200],
    cus_03C: [284_600, 51_200, 480, 3_100],
    cus_04D: [629_000, 118_900, 1_020, 8_400],
  };
  const vals = base[customerId] ?? [500000, 100000, 1000, 5000];
  return {
    customer_id: customerId,
    usage: [
      { meter: 'api_calls', total_value: vals[0], unit: 'calls', period: 'current_month' },
      { meter: 'db_queries', total_value: vals[1], unit: 'calls', period: 'current_month' },
      { meter: 'storage_gb', total_value: vals[2], unit: 'GB', period: 'current_month' },
      { meter: 'compute_seconds', total_value: vals[3], unit: 'seconds', period: 'current_month' },
    ],
  };
}

function getMockRatingResult(customerId: string, periodStart: string, periodEnd: string) {
  const cusMap: Record<string, any> = {
    cus_01A: { name: 'Acme Corp', email: 'admin@acme.com', model: 'tiered', usage: 1_842_300 },
    cus_02B: { name: 'Stark Industries', email: 'billing@stark.io', model: 'volume', usage: 5_231_000 },
    cus_03C: { name: 'Globex LLC', email: 'finance@globex.com', model: 'usage', usage: 284_600 },
    cus_04D: { name: 'Initech', email: 'ap@initech.com', model: 'flat', usage: 629_000 },
  };
  const c = cusMap[customerId] ?? cusMap['cus_01A'];
  const lineItems = c.model === 'tiered' ? [
    { description: 'Tier 1: 1–1,000,000 units @ $0.0001 ea', quantity: 1000000, unit_amount: 10, amount: 10000 },
    { description: 'Tier 2: 1,000,001–10,000,000 units @ $0.00007 ea', quantity: 842300, unit_amount: 7, amount: 5896 },
  ] : c.model === 'volume' ? [
    { description: `Volume pricing: ${fmtNum(c.usage)} units @ $0.000050 ea`, quantity: c.usage, unit_amount: 5, amount: Math.round(c.usage * 5) },
  ] : c.model === 'usage' ? [
    { description: `Usage-based: ${fmtNum(c.usage)} api_calls events @ $0.0001 each`, quantity: c.usage, unit_amount: 10, amount: Math.round(c.usage * 10) },
  ] : [
    { description: 'Flat rate subscription', quantity: 1, unit_amount: 9900, amount: 9900 },
  ];
  const subtotal = lineItems.reduce((s: number, l: any) => s + l.amount, 0);
  const taxAmount = Math.round(subtotal * 0.10);
  return {
    customer_name: c.name, customer_email: c.email,
    pricing_model: c.model, usage_value: c.usage, usage_unit: 'api_calls',
    period_start: periodStart, period_end: periodEnd,
    line_items: lineItems, subtotal, tax_rate: 0.10,
    tax_amount: taxAmount, total: subtotal + taxAmount, currency: 'USD',
  };
}

function getDefaultModels() {
  return [
    { id: 'flat', name: 'Flat Rate', description: 'Fixed price per period regardless of usage.', example: '$99/month for unlimited API calls' },
    { id: 'usage', name: 'Pay-as-you-go', description: 'Charge based on actual consumption.', example: '$0.0001 per API call' },
    { id: 'tiered', name: 'Tiered Pricing', description: 'Different price per bracket, each charged separately.', example: 'First 1M @ $0.001, next 9M @ $0.0008' },
    { id: 'volume', name: 'Volume Pricing', description: 'One rate for all units based on total volume.', example: '< 1M: $0.001 ea; 1M–10M: $0.0008 ea (all units)' },
  ];
}

export default UsageRating;
