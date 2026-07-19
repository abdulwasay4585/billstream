import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import {
  CreditCard, Shield, Download, CheckCircle2,
  AlertCircle, Loader2, Sparkles, LogOut, Check, ArrowRight, X
} from 'lucide-react';
import { customersAPI, invoicesAPI } from '../api/client';

const planPrices: Record<string, number> = { Growth: 9900, Scale: 49900, Enterprise: 99900 };

const Toast = ({ message, type }: { message: string; type: 'success' | 'error' }) => (
  <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-card border text-sm shadow-brand ${type === 'success' ? 'bg-revenue-green/10 border-revenue-green/30 text-revenue-green' : 'bg-error-coral/10 border-error-coral/30 text-error-coral'}`}>
    {type === 'success' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
    {message}
  </div>
);

const Portal = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<any>(null);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // States
  const [currentPlan, setCurrentPlan] = useState('Growth');
  const [cardLast4, setCardLast4] = useState('4242');
  const [showCardModal, setShowCardModal] = useState(false);
  const [cardForm, setCardForm] = useState({ number: '', expiry: '', cvc: '' });
  const [updatingCard, setUpdatingCard] = useState(false);

  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState('Growth');
  const [upgrading, setUpgrading] = useState(false);

  const [payingInvoiceId, setPayingInvoiceId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    // Load customer data by ID or just use first mock customer
    customersAPI.list()
      .then(res => {
        const found = res.data?.[0] || { id: 'cus_demo', name: 'Acme Corp Client', email: 'billing@client.com', company: 'Client LLC' };
        setCustomer(found);
        setCurrentPlan(found.plan || 'Growth');
        
        // Fetch invoices
        invoicesAPI.list()
          .then(invRes => {
            setInvoices(invRes.data?.slice(0, 4) || []);
          })
          .catch(() => {});
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleUpdateCard = () => {
    if (!cardForm.number || !cardForm.expiry) return;
    setUpdatingCard(true);
    setTimeout(() => {
      setCardLast4(cardForm.number.slice(-4));
      setUpdatingCard(false);
      setShowCardModal(false);
      setCardForm({ number: '', expiry: '', cvc: '' });
      showToast('Payment method updated successfully.');
    }, 1000);
  };

  const handleUpgradePlan = () => {
    setUpgrading(true);
    setTimeout(() => {
      setCurrentPlan(selectedPlan);
      setUpgrading(false);
      setShowUpgradeModal(false);
      showToast(`Subscription plan updated to ${selectedPlan}`);
    }, 1000);
  };

  const handlePayInvoice = (id: string) => {
    setPayingInvoiceId(id);
    setTimeout(() => {
      setInvoices(prev => prev.map(inv => inv.id === id ? { ...inv, status: 'paid', amount_due: 0 } : inv));
      setPayingInvoiceId(null);
      showToast('Invoice paid successfully!');
    }, 1200);
  };

  const handleDownload = (invoiceId: string) => {
    window.open(invoicesAPI.pdfUrl(invoiceId), '_blank');
  };

  const fmt = (cents: number) => `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-primary flex items-center justify-center text-text-muted">
        <Loader2 className="animate-spin mr-2" size={16} /> Loading Hosted Billing Portal…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-primary text-text-primary flex flex-col relative overflow-hidden">
      {/* Background flow-lines & dots */}
      <div className="flow-lines"><div className="flow-line" /><div className="flow-line" /></div>
      <div className="dot-grid fixed inset-0 opacity-10 pointer-events-none" />

      {/* Header */}
      <header className="border-b border-brand-border bg-brand-primary/80 backdrop-blur-md sticky top-0 z-40 px-6 py-4">
        <div className="max-w-5xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <span className="font-heading font-bold text-lg text-white tracking-tight flex items-center gap-1.5">
              <Sparkles size={16} className="text-revenue-green" /> BillStream
            </span>
            <span className="text-xs font-mono px-2 py-0.5 border border-brand-border rounded bg-brand-surface text-text-muted">Billing Portal</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-text-muted hidden md:inline font-mono">Workspace: {slug}</span>
            <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')} className="gap-1 text-text-muted hover:text-white"><LogOut size={12} /> Dashboard</Button>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6 space-y-6 z-10">
        <div className="border-b border-brand-border pb-6 flex flex-wrap justify-between items-center gap-4">
          <div>
            <h1 className="font-heading font-bold text-2xl text-white">Billing & Subscription</h1>
            <p className="text-sm text-text-muted mt-1">Manage payment methods, plans, and view invoices for {customer?.name || 'Acme Client'}.</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-revenue-green animate-pulse" />
            <span className="text-xs text-text-secondary font-medium">Account Linked & PCI Secured</span>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Left Columns - Plan & Payment */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Active plan card */}
            <div className="bs-card p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <span className="text-[10px] text-text-muted font-mono uppercase tracking-wider">Current Subscription Plan</span>
                <h3 className="font-heading font-semibold text-lg text-white mt-1">{currentPlan} Plan</h3>
                <p className="text-sm text-text-secondary mt-1">{fmt(planPrices[currentPlan] || 9900)} / Month · Next renewal on Nov 17, 2026</p>
              </div>
              <Button variant="primary" size="sm" onClick={() => setShowUpgradeModal(true)}>Upgrade / Downgrade Plan</Button>
            </div>

            {/* Invoices list */}
            <div className="bs-card">
              <div className="px-6 py-4 border-b border-brand-border flex justify-between items-center">
                <h3 className="font-heading font-semibold text-sm text-white">Billing History</h3>
                <span className="text-[10px] font-mono text-text-muted uppercase">recent invoices</span>
              </div>
              <div className="divide-y divide-brand-border">
                {invoices.map((inv, i) => (
                  <div key={i} className="px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:bg-brand-surface/40 transition-colors">
                    <div>
                      <div className="font-mono text-sm text-white">{inv.invoice_number}</div>
                      <div className="text-xs text-text-muted mt-0.5">{inv.due_date?.split('T')[0] || 'Oct 31, 2026'}</div>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 w-full sm:w-auto">
                      <span className="font-mono text-sm text-white">{fmt(inv.total)}</span>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] border font-mono ${
                        inv.status === 'paid'
                          ? 'bg-revenue-green/10 border-revenue-green/20 text-revenue-green'
                          : 'bg-warning-amber/10 border-warning-amber/20 text-warning-amber'
                      }`}>
                        {inv.status === 'paid' ? 'Paid' : 'Unpaid'}
                      </span>
                      {inv.status !== 'paid' && (
                        <Button variant="success" size="sm" onClick={() => handlePayInvoice(inv.id)} disabled={payingInvoiceId === inv.id}>
                          {payingInvoiceId === inv.id ? <Loader2 size={10} className="animate-spin" /> : 'Pay Now'}
                        </Button>
                      )}
                      <button className="text-text-muted hover:text-white p-1 ml-auto sm:ml-0" onClick={() => handleDownload(inv.id)}><Download size={14} /></button>
                    </div>
                  </div>
                ))}
                {invoices.length === 0 && (
                  <div className="p-8 text-center text-text-muted text-sm">No billing history found.</div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column - Payment Method */}
          <div className="space-y-6">
            <div className="bs-card p-6 space-y-4">
              <h3 className="font-heading font-semibold text-sm text-white">Payment Method</h3>
              <div className="bg-brand-elevated border border-brand-border p-4 rounded-card flex items-center gap-3">
                <div className="w-10 h-10 rounded bg-brand-primary flex items-center justify-center border border-brand-border"><CreditCard size={18} className="text-revenue-green" /></div>
                <div>
                  <div className="text-sm font-medium text-white">Visa ending in {cardLast4}</div>
                  <div className="text-xs text-text-muted">Expires 12/28</div>
                </div>
              </div>
              <Button variant="secondary" size="sm" className="w-full justify-center" onClick={() => setShowCardModal(true)}>Update Card Details</Button>
              <div className="flex items-start gap-2 text-[10px] text-text-muted leading-relaxed pt-2 border-t border-brand-border">
                <Shield size={12} className="shrink-0 text-revenue-green mt-0.5" />
                <span>All transactions are encrypted and secured under PCI-DSS Level 1 compliance. We do not store raw card numbers.</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Card Update Modal */}
      {showCardModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-[calc(100%-2rem)] sm:w-full sm:max-w-sm bg-brand-primary border border-brand-border rounded-card shadow-brand">
            <div className="flex items-center justify-between p-5 border-b border-brand-border">
              <h2 className="font-heading font-semibold text-white text-sm">Update Card</h2>
              <button onClick={() => setShowCardModal(false)} className="text-text-muted hover:text-white"><X size={16} /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs text-text-muted mb-1.5 font-medium">Card Number</label>
                <input value={cardForm.number} onChange={e => setCardForm(f => ({ ...f, number: e.target.value }))} className="bs-input" placeholder="4242 4242 4242 4242" maxLength={19} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-text-muted mb-1.5 font-medium">Expiry</label>
                  <input value={cardForm.expiry} onChange={e => setCardForm(f => ({ ...f, expiry: e.target.value }))} className="bs-input" placeholder="MM/YY" maxLength={5} />
                </div>
                <div>
                  <label className="block text-xs text-text-muted mb-1.5 font-medium">CVC</label>
                  <input value={cardForm.cvc} onChange={e => setCardForm(f => ({ ...f, cvc: e.target.value }))} className="bs-input" placeholder="123" maxLength={3} />
                </div>
              </div>
            </div>
            <div className="flex gap-3 p-5 border-t border-brand-border">
              <Button variant="ghost" onClick={() => setShowCardModal(false)}>Cancel</Button>
              <Button variant="primary" onClick={handleUpdateCard} disabled={updatingCard || !cardForm.number} className="flex-1 justify-center">
                {updatingCard ? <Loader2 size={12} className="animate-spin" /> : 'Save Changes'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Plan Swap Modal */}
      {showUpgradeModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-[calc(100%-2rem)] sm:w-full sm:max-w-md bg-brand-primary border border-brand-border rounded-card shadow-brand">
            <div className="flex items-center justify-between p-5 border-b border-brand-border">
              <h2 className="font-heading font-semibold text-white text-sm font-heading">Choose Subscription Plan</h2>
              <button onClick={() => setShowUpgradeModal(false)} className="text-text-muted hover:text-white"><X size={16} /></button>
            </div>
            <div className="p-5 space-y-3">
              {['Growth', 'Scale', 'Enterprise'].map(p => (
                <button key={p} onClick={() => setSelectedPlan(p)}
                  className={`w-full text-left p-4 rounded border transition-all duration-200 flex items-center justify-between ${
                    selectedPlan === p
                      ? 'border-revenue-green bg-revenue-green/5 text-white'
                      : 'border-brand-border bg-brand-surface text-text-muted hover:border-text-muted'
                  }`}>
                  <div>
                    <div className="text-sm font-semibold text-white">{p} Plan</div>
                    <div className="text-xs text-text-muted mt-0.5">{fmt(planPrices[p])} / month</div>
                  </div>
                  {currentPlan === p ? (
                    <span className="text-[10px] px-2 py-0.5 bg-brand-elevated border border-brand-border rounded text-text-muted font-mono">current</span>
                  ) : selectedPlan === p ? (
                    <div className="w-5 h-5 rounded-full bg-revenue-green flex items-center justify-center"><Check size={11} className="text-brand-app" /></div>
                  ) : <ArrowRight size={14} />}
                </button>
              ))}
            </div>
            <div className="flex gap-3 p-5 border-t border-brand-border">
              <Button variant="ghost" onClick={() => setShowUpgradeModal(false)}>Cancel</Button>
              <Button variant="primary" onClick={handleUpgradePlan} disabled={upgrading || selectedPlan === currentPlan} className="flex-1 justify-center">
                {upgrading ? <Loader2 size={12} className="animate-spin" /> : 'Confirm Change'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {toast && <Toast message={toast.message} type={toast.type} />}
    </div>
  );
};

export default Portal;
