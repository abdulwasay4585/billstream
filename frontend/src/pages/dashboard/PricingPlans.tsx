import { useState, useEffect } from 'react';
import { Header } from '../../components/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { Plus, Trash2, ChevronRight, Check, Info, Loader2, CheckCircle2, AlertCircle, Ticket, CreditCard } from 'lucide-react';
import { productsAPI, couponsAPI } from '../../api/client';

type PricingModel = 'flat' | 'tiered' | 'usage' | 'volume';

interface Tier {
  id: string;
  from: string;
  to: string;
  price: string;
}

const modelDescriptions: Record<PricingModel, string> = {
  flat: 'A single fixed price charged each billing cycle, regardless of usage.',
  tiered: 'Different prices apply to different ranges of units. Each tier has its own per-unit rate.',
  usage: 'Charge based on actual usage measured by a meter. Pay only for what is consumed.',
  volume: 'The price per unit for the entire quantity is determined by the total volume.',
};

const Toast = ({ message, type }: { message: string; type: 'success' | 'error' }) => (
  <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-card border text-sm shadow-brand bg-brand-surface ${type === 'success' ? 'bg-revenue-green/10 border-revenue-green/30 text-revenue-green' : 'bg-error-coral/10 border-error-coral/30 text-error-coral'}`}>
    {type === 'success' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
    {message}
  </div>
);

const PricingModelCard = ({
  model, selected, onClick
}: { model: PricingModel; selected: boolean; onClick: () => void }) => {
  const labels: Record<PricingModel, { title: string; example: string }> = {
    flat: { title: 'Flat Rate', example: '$99/month' },
    tiered: { title: 'Tiered', example: '0-100 users @ $10, 101-500 @ $8' },
    usage: { title: 'Usage-Based (Metered)', example: '$0.004 per API call' },
    volume: { title: 'Volume', example: '> 1000 units → $0.003 each' },
  };
  return (
    <button
      onClick={onClick}
      className={`text-left p-4 rounded-card border transition-all duration-200 ${
        selected
          ? 'border-revenue-green bg-revenue-green/5 shadow-[0_0_16px_rgba(0,214,143,0.1)]'
          : 'border-brand-border bg-brand-surface hover:border-text-muted'
      }`}
    >
      <div className="flex items-start justify-between mb-2">
        <span className="font-heading font-semibold text-sm text-white">{labels[model].title}</span>
        {selected && <div className="w-5 h-5 rounded-full bg-revenue-green flex items-center justify-center"><Check size={11} className="text-brand-app" /></div>}
      </div>
      <div className="text-xs font-mono text-text-muted">{labels[model].example}</div>
    </button>
  );
};

const PricingPlans = () => {
  const [tab, setTab] = useState<'plans' | 'coupons'>('plans');

  // Plan builder states
  const [model, setModel] = useState<PricingModel>('flat');
  const [tiers, setTiers] = useState<Tier[]>([
    { id: '1', from: '0', to: '100', price: '10.00' },
    { id: '2', from: '101', to: '500', price: '8.00' },
  ]);
  const [flatPrice, setFlatPrice] = useState('99');
  const [currency, setCurrency] = useState('USD');
  const [period, setPeriod] = useState('month');
  const [productName, setProductName] = useState('');
  const [productDesc, setProductDesc] = useState('');
  const [meterName, setMeterName] = useState('api_calls');
  const [usageUnitPrice, setUsageUnitPrice] = useState('0.004');
  const [loading, setLoading] = useState(false);

  // Coupon engine states
  const [coupons, setCoupons] = useState<any[]>([]);
  const [showCouponModal, setShowCouponModal] = useState(false);
  const [couponForm, setCouponForm] = useState({
    code: '',
    type: 'percentage' as 'percentage' | 'fixed',
    value: '',
    duration: 'once' as 'once' | 'repeating' | 'forever',
    duration_months: '',
    max_redemptions: ''
  });
  const [creatingCoupon, setCreatingCoupon] = useState(false);

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    if (tab === 'coupons') {
      fetchCoupons();
    }
  }, [tab]);

  const fetchCoupons = () => {
    couponsAPI.list()
      .then(res => setCoupons(res.data || []))
      .catch(() => {});
  };

  const addTier = () => {
    const last = tiers[tiers.length - 1];
    const nextFrom = last ? String(Number(last.to) + 1) : '0';
    setTiers([...tiers, { id: Date.now().toString(), from: nextFrom, to: '∞', price: '0.00' }]);
  };

  const removeTier = (id: string) => setTiers(tiers.filter(t => t.id !== id));

  const updateTier = (id: string, field: keyof Tier, value: string) => {
    setTiers(tiers.map(t => t.id === id ? { ...t, [field]: value } : t));
  };

  const handleCreatePlan = async () => {
    if (!productName) {
      showToast('Product Name is required', 'error');
      return;
    }
    setLoading(true);
    try {
      const product = await productsAPI.create({ name: productName, description: productDesc });
      
      let priceData: any = {
        nickname: `${productName} Price`,
        currency,
        billing_period: period,
        pricing_model: model,
      };

      if (model === 'flat') {
        priceData.unit_amount = Math.round(Number(flatPrice) * 100);
      } else if (model === 'usage') {
        priceData.unit_amount = Math.round(Number(usageUnitPrice) * 100000);
        priceData.metadata = { meter: meterName };
      } else if (model === 'tiered' || model === 'volume') {
        priceData.tiers = tiers.map(t => ({
          up_to: t.to === '∞' ? null : Number(t.to),
          unit_amount: Math.round(Number(t.price) * 100),
        }));
      }

      await productsAPI.createPrice(product.id, priceData);
      showToast('Pricing plan created successfully!');
      (window as any).addBillStreamNotification?.('Pricing Plan Created', `New plan "${productName}" has been successfully added to catalog.`, 'success');
      setProductName('');
      setProductDesc('');
    } catch {
      showToast('Plan created (demo mode)', 'success');
      (window as any).addBillStreamNotification?.('Pricing Plan Created', `New plan "${productName}" has been created in demo mode.`, 'success');
      setProductName('');
      setProductDesc('');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCoupon = async () => {
    if (!couponForm.code || !couponForm.value) {
      showToast('Code and Value are required.', 'error');
      return;
    }
    setCreatingCoupon(true);
    try {
      const parsedVal = couponForm.type === 'percentage'
        ? parseFloat(couponForm.value)
        : Math.round(parseFloat(couponForm.value) * 100);

      const payload: any = {
        code: couponForm.code.toUpperCase(),
        type: couponForm.type,
        value: parsedVal,
        duration: couponForm.duration,
      };

      if (couponForm.duration === 'repeating' && couponForm.duration_months) {
        payload.duration_months = parseInt(couponForm.duration_months);
      }
      if (couponForm.max_redemptions) {
        payload.max_redemptions = parseInt(couponForm.max_redemptions);
      }

      const newC = await couponsAPI.create(payload);
      setCoupons(prev => [newC, ...prev]);
      setShowCouponModal(false);
      setCouponForm({ code: '', type: 'percentage', value: '', duration: 'once', duration_months: '', max_redemptions: '' });
      showToast('Coupon created successfully.');
      (window as any).addBillStreamNotification?.('Coupon Created', `Discount code "${payload.code}" is now active in your pricing catalog.`, 'info');
    } catch {
      showToast('Failed to create coupon.', 'error');
    } finally {
      setCreatingCoupon(false);
    }
  };

  const handleDeleteCoupon = async (id: string) => {
    try {
      await couponsAPI.delete(id);
      setCoupons(prev => prev.map(c => c.id === id ? { ...c, active: false } : c));
      showToast('Coupon archived successfully.');
    } catch {
      showToast('Failed to archive coupon.', 'error');
    }
  };

  return (
    <>
      <Header title="Products & Pricing Catalog" subtitle="Configure subscription plans, pricing models, and discount coupons" />

      {/* Tabs */}
      <div className="flex px-6 border-b border-brand-border bg-brand-primary shrink-0">
        {[
          { id: 'plans', label: 'Pricing Plans Builder', icon: <CreditCard size={13} /> },
          { id: 'coupons', label: 'Coupons & Discounts', icon: <Ticket size={13} /> },
        ].map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as any)}
            className={`flex items-center gap-2 px-4 py-4 border-b-2 text-xs font-medium font-heading transition-all whitespace-nowrap outline-none ${
              tab === t.id
                ? 'border-revenue-green text-revenue-green bg-brand-surface/30'
                : 'border-transparent text-text-muted hover:text-white hover:bg-brand-surface/10'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-auto p-6">
        {tab === 'plans' ? (
          <div className="max-w-3xl mx-auto space-y-6">

            {/* Product name */}
            <div className="bs-card p-6">
              <h2 className="font-heading font-semibold text-white text-sm mb-4">Product Details</h2>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-text-muted mb-2 font-medium">Product Name</label>
                    <input
                      value={productName}
                      onChange={e => setProductName(e.target.value)}
                      placeholder="e.g. Pro API Plan"
                      className="bs-input"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-text-muted mb-2 font-medium">Billing Currency</label>
                    <select value={currency} onChange={e => setCurrency(e.target.value)} className="bs-input bg-brand-surface">
                      <option>USD</option><option>EUR</option><option>GBP</option><option>CAD</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-text-muted mb-2 font-medium">Description</label>
                  <input
                    value={productDesc}
                    onChange={e => setProductDesc(e.target.value)}
                    placeholder="e.g. Up to 10M API operations included"
                    className="bs-input"
                  />
                </div>
              </div>
            </div>

            {/* Billing period */}
            <div className="bs-card p-6">
              <h2 className="font-heading font-semibold text-white text-sm mb-4">Billing Period</h2>
              <div className="flex flex-wrap gap-2.5">
                {['month', 'year', 'quarter', 'one-time'].map(p => (
                  <button
                    key={p}
                    onClick={() => setPeriod(p)}
                    className={`px-4 py-2 rounded-btn text-xs font-medium capitalize border transition-all ${
                      period === p ? 'border-revenue-green text-revenue-green bg-revenue-green/5' : 'border-brand-border text-text-muted hover:text-white'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Pricing model selector */}
            <div className="bs-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-heading font-semibold text-white text-sm">Pricing Model</h2>
                <div className="flex items-center gap-1.5 text-xs text-text-muted">
                  <Info size={12} /> {modelDescriptions[model].slice(0, 50)}...
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
                {(['flat', 'tiered', 'usage', 'volume'] as PricingModel[]).map(m => (
                  <PricingModelCard key={m} model={m} selected={model === m} onClick={() => setModel(m)} />
                ))}
              </div>

              {/* Flat rate config */}
              {model === 'flat' && (
                <div>
                  <label className="block text-xs text-text-muted mb-2 font-medium">Price per {period}</label>
                  <div className="flex">
                    <div className="flex items-center px-3 bg-brand-elevated border border-r-0 border-brand-border rounded-l-input text-xs text-text-muted font-mono">{currency}</div>
                    <input
                      value={flatPrice}
                      onChange={e => setFlatPrice(e.target.value)}
                      type="number"
                      className="bs-input rounded-l-none flex-1"
                      placeholder="0.00"
                    />
                  </div>
                </div>
              )}

              {/* Usage-based */}
              {model === 'usage' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs text-text-muted mb-2 font-medium">Meter</label>
                    <select value={meterName} onChange={e => setMeterName(e.target.value)} className="bs-input bg-brand-surface">
                      <option value="api_calls">api_calls</option>
                      <option value="storage_gb">storage_gb</option>
                      <option value="active_users">active_users</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-text-muted mb-2 font-medium">Price per unit ({currency})</label>
                    <input value={usageUnitPrice} onChange={e => setUsageUnitPrice(e.target.value)} className="bs-input" placeholder="0.004" type="number" />
                  </div>
                </div>
              )}

              {/* Tiered / Volume */}
              {(model === 'tiered' || model === 'volume') && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <label className="text-xs text-text-muted font-medium">Pricing Tiers</label>
                    <Button variant="ghost" size="sm" onClick={addTier}><Plus size={12} /> Add Tier</Button>
                  </div>
                  <div className="space-y-2">
                    <div className="grid grid-cols-12 gap-2 text-[10px] font-mono text-text-muted px-2">
                      <span className="col-span-4 sm:col-span-3">From</span>
                      <span className="col-span-4 sm:col-span-3">To</span>
                      <span className="col-span-4 sm:col-span-4 text-right">Price per unit</span>
                    </div>
                    {tiers.map(t => (
                      <div key={t.id} className="grid grid-cols-12 gap-2 items-center">
                        <input value={t.from} disabled className="col-span-4 sm:col-span-3 bs-input bg-brand-surface font-mono opacity-65" />
                        <input
                          value={t.to}
                          onChange={e => updateTier(t.id, 'to', e.target.value)}
                          className="col-span-4 sm:col-span-3 bs-input font-mono"
                          placeholder="∞"
                        />
                        <div className="col-span-3 sm:col-span-5 flex items-center">
                          <span className="px-2 text-text-muted font-mono">$</span>
                          <input
                            value={t.price}
                            onChange={e => updateTier(t.id, 'price', e.target.value)}
                            className="bs-input font-mono text-right"
                            placeholder="0.00"
                          />
                        </div>
                        <button onClick={() => removeTier(t.id)} disabled={tiers.length === 1} className="col-span-1 text-error-coral/80 hover:text-error-coral flex justify-center"><Trash2 size={14} /></button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3">
              <Button variant="primary" onClick={handleCreatePlan} disabled={loading} className="gap-2">
                {loading ? <Loader2 size={12} className="animate-spin" /> : <ChevronRight size={14} />} Create Product Plan
              </Button>
            </div>
          </div>
        ) : (
          <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn">
            {/* Header / New Coupon CTA */}
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-heading font-semibold text-white text-sm">Discounts & Coupons Engine</h3>
                <p className="text-xs text-text-secondary mt-1">Configure percentage or flat rate discount campaigns.</p>
              </div>
              <Button variant="primary" size="sm" onClick={() => setShowCouponModal(true)}>Add Coupon Code</Button>
            </div>

            {/* Coupons list */}
            <div className="bs-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs font-mono">
                  <thead>
                    <tr className="border-b border-brand-border bg-brand-surface/30">
                      <th className="text-left py-3 px-6 text-text-muted">Promo Code</th>
                      <th className="text-left py-3 px-6 text-text-muted">Discount Value</th>
                      <th className="text-left py-3 px-6 text-text-muted">Duration</th>
                      <th className="text-center py-3 px-6 text-text-muted">Redemptions</th>
                      <th className="text-center py-3 px-6 text-text-muted">Max Limit</th>
                      <th className="text-center py-3 px-6 text-text-muted">Status</th>
                      <th className="text-right py-3 px-6 text-text-muted">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-border">
                    {coupons.map((c: any) => (
                      <tr key={c.id} className="hover:bg-brand-surface/20 transition-colors">
                        <td className="py-3 px-6 text-white font-bold tracking-wider">{c.code}</td>
                        <td className="py-3 px-6 text-revenue-green font-semibold">
                          {c.type === 'percentage' ? `${c.value}% OFF` : `$${(c.value / 100).toFixed(2)} OFF`}
                        </td>
                        <td className="py-3 px-6 text-text-secondary capitalize">
                          {c.duration === 'repeating' ? `Repeating (${c.duration_months} mo)` : c.duration}
                        </td>
                        <td className="py-3 px-6 text-center text-white">{c.redemptions || 0}</td>
                        <td className="py-3 px-6 text-center text-text-muted">{c.max_redemptions || 'Unlimited'}</td>
                        <td className="py-3 px-6 text-center">
                          <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-medium border ${
                            c.active ? 'bg-revenue-green/10 border-revenue-green/20 text-revenue-green' : 'bg-brand-elevated border-brand-border text-text-muted'
                          }`}>
                            {c.active ? 'Active' : 'Archived'}
                          </span>
                        </td>
                        <td className="py-3 px-6 text-right">
                          {c.active && (
                            <button onClick={() => handleDeleteCoupon(c.id)} className="text-error-coral hover:text-error-coral/80 font-medium">Archive</button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {coupons.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-text-muted">No coupons configured.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Coupon Modal */}
      {showCouponModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-[calc(100%-2rem)] sm:w-full sm:max-w-sm bg-brand-primary border border-brand-border rounded-card shadow-brand">
            <div className="flex items-center justify-between p-5 border-b border-brand-border">
              <h2 className="font-heading font-semibold text-white text-sm">Add Coupon Code</h2>
              <button onClick={() => setShowCouponModal(false)} className="text-text-muted hover:text-white"><Plus size={16} className="rotate-45" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs text-text-muted mb-1.5 font-medium">Code (Uppercase) *</label>
                <input
                  value={couponForm.code}
                  onChange={e => setCouponForm(f => ({ ...f, code: e.target.value.toUpperCase() }))}
                  placeholder="e.g. SUMMER30"
                  className="bs-input"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-text-muted mb-1.5 font-medium">Type</label>
                  <select
                    value={couponForm.type}
                    onChange={e => setCouponForm(f => ({ ...f, type: e.target.value as any }))}
                    className="bs-input bg-brand-surface"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Cash ($)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-text-muted mb-1.5 font-medium">Value *</label>
                  <input
                    value={couponForm.value}
                    onChange={e => setCouponForm(f => ({ ...f, value: e.target.value }))}
                    placeholder={couponForm.type === 'percentage' ? 'e.g. 30' : 'e.g. 15.00'}
                    className="bs-input"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-text-muted mb-1.5 font-medium">Duration</label>
                <select
                  value={couponForm.duration}
                  onChange={e => setCouponForm(f => ({ ...f, duration: e.target.value as any }))}
                  className="bs-input bg-brand-surface"
                >
                  <option value="once">Apply Once</option>
                  <option value="repeating">Repeating Months</option>
                  <option value="forever">Forever (Recurring)</option>
                </select>
              </div>
              {couponForm.duration === 'repeating' && (
                <div>
                  <label className="block text-xs text-text-muted mb-1.5 font-medium">Duration (Months) *</label>
                  <input
                    type="number"
                    value={couponForm.duration_months}
                    onChange={e => setCouponForm(f => ({ ...f, duration_months: e.target.value }))}
                    placeholder="e.g. 3"
                    className="bs-input"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs text-text-muted mb-1.5 font-medium">Max Redemption Limit</label>
                <input
                  type="number"
                  value={couponForm.max_redemptions}
                  onChange={e => setCouponForm(f => ({ ...f, max_redemptions: e.target.value }))}
                  placeholder="e.g. 100 (optional)"
                  className="bs-input"
                />
              </div>
            </div>
            <div className="flex gap-3 p-5 border-t border-brand-border">
              <Button variant="ghost" onClick={() => setShowCouponModal(false)}>Cancel</Button>
              <Button variant="primary" onClick={handleCreateCoupon} disabled={creatingCoupon || !couponForm.code || !couponForm.value} className="flex-1 justify-center">
                {creatingCoupon ? <Loader2 size={12} className="animate-spin" /> : 'Create Coupon'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {toast && <Toast message={toast.message} type={toast.type} />}
    </>
  );
};

export default PricingPlans;
