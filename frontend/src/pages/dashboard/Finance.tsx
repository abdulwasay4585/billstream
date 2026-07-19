import { useEffect, useState } from 'react';
import { Header } from '../../components/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { financeAPI, invoicesAPI } from '../../api/client';
import {
  Loader2, CheckCircle2, AlertCircle, FileText,
  BookOpen, Download, RefreshCw, Send, DollarSign
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend
} from 'recharts';

const fmt = (cents: number) => `$${(cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2 })}`;

const Toast = ({ message, type }: { message: string; type: 'success' | 'error' }) => (
  <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-card border text-sm shadow-brand bg-brand-surface ${type === 'success' ? 'bg-revenue-green/10 border-revenue-green/30 text-revenue-green' : 'bg-error-coral/10 border-error-coral/30 text-error-coral'}`}>
    {type === 'success' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
    {message}
  </div>
);

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-brand-elevated border border-brand-border rounded-card p-3 shadow-brand text-xs">
      <p className="text-text-muted mb-2 font-mono">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }} className="font-mono">
          {p.name}: {fmt(p.value)}
        </p>
      ))}
    </div>
  );
};

const Finance = () => {
  const [tab, setTab] = useState<'revrec' | 'gl' | 'credit' | 'erp'>('revrec');
  const [loading, setLoading] = useState(true);
  const [revSchedule, setRevSchedule] = useState<any[]>([]);
  const [deferredSummary, setDeferredSummary] = useState<any>(null);
  const [glMapping, setGlMapping] = useState<any>(null);
  const [creditNotes, setCreditNotes] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  // Create Credit Note States
  const [showCnModal, setShowCnModal] = useState(false);
  const [cnForm, setCnForm] = useState({ invoice_id: '', amount: '', reason: '', customer_id: '' });
  const [creatingCn, setCreatingCn] = useState(false);

  // ERP Sync States
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<any>(null);

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [revRes, defRes, glRes, cnRes, invRes] = await Promise.all([
        financeAPI.revenueRecognition(),
        financeAPI.deferredRevenue(),
        financeAPI.glMapping(),
        financeAPI.creditNotes(),
        invoicesAPI.list(),
      ]);

      setRevSchedule(revRes.schedule || []);
      setDeferredSummary(defRes);
      setGlMapping(glRes);
      setCreditNotes(cnRes.data || []);
      setInvoices(invRes.data || []);
    } catch (err) {
      console.error('Error fetching finance details:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSyncERP = async (erp: string) => {
    setSyncing(true);
    setSyncResult(null);
    try {
      const res = await financeAPI.syncERP({ erp });
      setSyncResult(res);
      showToast(`Successfully synced records with ${erp === 'netsuite' ? 'NetSuite' : 'QuickBooks Online'}!`);
    } catch {
      showToast('Synchronization failed. Please check integration logs.', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const handleCreateCreditNote = async () => {
    if (!cnForm.invoice_id) {
      showToast('Please select an invoice to link.', 'error');
      return;
    }
    if (!cnForm.amount || parseFloat(cnForm.amount) <= 0) {
      showToast('Please enter a valid credit amount.', 'error');
      return;
    }
    if (!cnForm.customer_id) {
      showToast('Selected invoice is missing customer information.', 'error');
      return;
    }
    setCreatingCn(true);
    try {
      const parsedAmount = Math.round(parseFloat(cnForm.amount) * 100);
      const res = await financeAPI.createCreditNote({
        invoice_id: cnForm.invoice_id,
        customer_id: cnForm.customer_id,
        amount_cents: parsedAmount,
        reason: cnForm.reason,
      });

      setCreditNotes(prev => [res, ...prev]);
      setShowCnModal(false);
      setCnForm({ invoice_id: '', amount: '', reason: '', customer_id: '' });
      showToast('Credit Note created and applied successfully.');
      (window as any).addBillStreamNotification?.('Credit Note Issued', `Credit note of $${parseFloat(cnForm.amount).toFixed(2)} was applied to invoice successfully.`, 'success');
      fetchData(); // Refresh totals
    } catch {
      showToast('Failed to create Credit Note.', 'error');
    } finally {
      setCreatingCn(false);
    }
  };

  if (loading) return (
    <>
      <Header title="Finance & Compliance" subtitle="Loading revenue cycles…" />
      <div className="flex-1 flex items-center justify-center text-text-muted">
        <Loader2 className="animate-spin mr-2" size={18} /> Gathering financial statements…
      </div>
    </>
  );

  return (
    <>
      <Header title="Finance & Compliance" subtitle="ASC 606 Revenue Recognition, General Ledger & Audit Logs" />

      {/* Tabs */}
      <div className="flex overflow-x-auto gap-0 px-6 border-b border-brand-border bg-brand-primary shrink-0 scrollbar-none">
        {[
          { id: 'revrec', label: 'Revenue Recognition', icon: <BookOpen size={13} /> },
          { id: 'gl', label: 'General Ledger Mapping', icon: <DollarSign size={13} /> },
          { id: 'credit', label: 'Credit Notes', icon: <FileText size={13} /> },
          { id: 'erp', label: 'ERP Synchronization', icon: <RefreshCw size={13} /> },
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

      <div className="flex-1 overflow-auto p-6 space-y-6">

        {/* Tab 1: Revenue Recognition */}
        {tab === 'revrec' && (
          <div className="space-y-6">
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="bs-card p-5">
                <span className="text-[10px] text-text-muted font-mono uppercase">Recognized Revenue (YTD)</span>
                <div className="text-xl font-mono font-semibold text-revenue-green mt-1">
                  {fmt(revSchedule.reduce((a, s) => a + (s.recognized_cents || 0), 0))}
                </div>
                <div className="text-xs text-text-secondary mt-1">Amortized under GAAP standards</div>
              </div>
              <div className="bs-card p-5">
                <span className="text-[10px] text-text-muted font-mono uppercase">Deferred Revenue Balance</span>
                <div className="text-xl font-mono font-semibold text-warning-amber mt-1">
                  {deferredSummary ? fmt(deferredSummary.total_deferred_cents) : '$189,450.00'}
                </div>
                <div className="text-xs text-text-secondary mt-1">Contract liabilities remaining</div>
              </div>
              <div className="bs-card p-5 flex flex-col justify-between">
                <span className="text-[10px] text-text-muted font-mono uppercase">Data Export</span>
                <a
                  href={financeAPI.exportCsvUrl('revenue')}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-brand-surface border border-brand-border text-xs text-white hover:bg-brand-elevated transition-colors"
                >
                  <Download size={12} /> Export Revenue Schedule (CSV)
                </a>
              </div>
            </div>

            <div className="bs-card p-6">
              <h3 className="font-heading font-semibold text-white text-sm mb-4">Recognized vs. Deferred Revenue (ASC 606)</h3>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={revSchedule} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#2B3442" vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: '#697586', fontSize: 10, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#697586', fontSize: 10, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} tickFormatter={v => `$${(v / 100000).toFixed(0)}k`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 11, fontFamily: 'IBM Plex Mono' }} />
                  <Bar dataKey="recognized_cents" name="Recognized Revenue" fill="#00D68F" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="deferred_cents" name="Deferred Revenue" fill="#F4B942" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="bs-card overflow-hidden">
              <div className="px-6 py-4 border-b border-brand-border">
                <h3 className="font-heading font-semibold text-sm text-white">Monthly Amortization Schedule</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs font-mono">
                  <thead>
                    <tr className="border-b border-brand-border bg-brand-surface/30">
                      <th className="text-left py-3 px-6 text-text-muted">Accounting Month</th>
                      <th className="text-right py-3 px-6 text-text-muted">Billed Amount</th>
                      <th className="text-right py-3 px-6 text-text-muted">Recognized (ASC 606)</th>
                      <th className="text-right py-3 px-6 text-text-muted">Deferred Liability</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-border">
                    {revSchedule.map((s, idx) => (
                      <tr key={idx} className="hover:bg-brand-surface/20 transition-colors">
                        <td className="py-3 px-6 text-white font-medium">{s.month}</td>
                        <td className="py-3 px-6 text-right text-text-secondary">{fmt(s.total_billed_cents)}</td>
                        <td className="py-3 px-6 text-right text-revenue-green font-semibold">{fmt(s.recognized_cents)}</td>
                        <td className="py-3 px-6 text-right text-warning-amber">{fmt(s.deferred_cents)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: General Ledger */}
        {tab === 'gl' && (
          <div className="space-y-6">
            <div className="bs-card p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h3 className="font-heading font-semibold text-white text-sm">General Ledger Chart of Accounts</h3>
                <p className="text-xs text-text-secondary mt-1">Direct double-entry ledger integration mappings for ERP exports.</p>
              </div>
              <a
                href={financeAPI.exportCsvUrl('gl')}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-brand-surface border border-brand-border text-xs text-white hover:bg-brand-elevated transition-colors"
              >
                <Download size={12} /> Export Chart of Accounts
              </a>
            </div>

            <div className="bs-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs font-mono">
                  <thead>
                    <tr className="border-b border-brand-border bg-brand-surface/30">
                      <th className="text-left py-3 px-6 text-text-muted">GL Code</th>
                      <th className="text-left py-3 px-6 text-text-muted">Account Name</th>
                      <th className="text-left py-3 px-6 text-text-muted">Category</th>
                      <th className="text-right py-3 px-6 text-text-muted">Accumulated Total (USD)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-border">
                    {glMapping?.gl_codes?.map((gl: any) => (
                      <tr key={gl.code} className="hover:bg-brand-surface/20 transition-colors">
                        <td className="py-3.5 px-6 text-white font-semibold">{gl.code}</td>
                        <td className="py-3.5 px-6 text-text-primary">{gl.name}</td>
                        <td className="py-3.5 px-6">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                            gl.type === 'Asset' ? 'bg-analytics-cyan/15 text-analytics-cyan' :
                            gl.type === 'Revenue' ? 'bg-revenue-green/15 text-revenue-green' :
                            gl.type === 'Liability' ? 'bg-warning-amber/15 text-warning-amber' : 'bg-brand-elevated text-text-muted'
                          }`}>
                            {gl.type}
                          </span>
                        </td>
                        <td className="py-3.5 px-6 text-right text-white font-medium">{fmt(gl.balance_cents)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Credit Notes */}
        {tab === 'credit' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-heading font-semibold text-white text-sm">Credit Notes</h3>
                <p className="text-xs text-text-secondary mt-1">View and issue service credits and partial adjustments.</p>
              </div>
              <Button variant="primary" size="sm" onClick={() => setShowCnModal(true)}>Issue Credit Note</Button>
            </div>

            <div className="bs-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs font-mono">
                  <thead>
                    <tr className="border-b border-brand-border bg-brand-surface/30">
                      <th className="text-left py-3 px-6 text-text-muted">ID / Reference</th>
                      <th className="text-left py-3 px-6 text-text-muted">Invoice</th>
                      <th className="text-left py-3 px-6 text-text-muted">Customer</th>
                      <th className="text-left py-3 px-6 text-text-muted">Reason</th>
                      <th className="text-right py-3 px-6 text-text-muted">Amount</th>
                      <th className="text-center py-3 px-6 text-text-muted">Status</th>
                      <th className="text-right py-3 px-6 text-text-muted">Issued Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-border">
                    {creditNotes.map((cn: any) => (
                      <tr key={cn.id} className="hover:bg-brand-surface/20 transition-colors">
                        <td className="py-3.5 px-6 text-white truncate max-w-[120px]">{cn.id}</td>
                        <td className="py-3.5 px-6 text-text-secondary">{cn.invoice_number || 'INV-Adjustment'}</td>
                        <td className="py-3.5 px-6 text-text-primary font-medium">{cn.customer_name || 'Client Corp'}</td>
                        <td className="py-3.5 px-6 text-text-muted">{cn.reason}</td>
                        <td className="py-3.5 px-6 text-right text-error-coral font-semibold">{fmt(cn.amount_cents)}</td>
                        <td className="py-3.5 px-6 text-center">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium border ${
                            cn.status === 'issued' ? 'bg-revenue-green/10 border-revenue-green/20 text-revenue-green' : 'bg-analytics-cyan/10 border-analytics-cyan/20 text-analytics-cyan'
                          }`}>
                            {cn.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="py-3.5 px-6 text-right text-text-muted">{new Date(cn.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                    {creditNotes.length === 0 && (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-text-muted">No credit notes issued.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: ERP Synchronization */}
        {tab === 'erp' && (
          <div className="space-y-6">
            <div className="bs-card p-6 border border-brand-border space-y-4">
              <h3 className="font-heading font-semibold text-white text-sm">ERP Ledger Integrations</h3>
              <p className="text-xs text-text-secondary leading-relaxed">
                Connect and synchronize invoices, credit notes, payments, and revenue recognition journal entries to NetSuite, QuickBooks Online, or Xero for accounting alignment.
              </p>

              <div className="grid md:grid-cols-2 gap-4 pt-2">
                {[
                  { id: 'netsuite', name: 'NetSuite SuiteTalk API', logo: 'NS', desc: 'Sync multi-entity journals & deferred liabilities.' },
                  { id: 'quickbooks', name: 'QuickBooks Online Connect', logo: 'QB', desc: 'Auto-sync cash sales receipts & tax lines.' }
                ].map(erp => (
                  <div key={erp.id} className="bg-brand-surface border border-brand-border rounded-card p-5 flex flex-col justify-between space-y-4">
                    <div>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded bg-brand-primary border border-brand-border flex items-center justify-center font-mono font-bold text-white text-sm">{erp.logo}</div>
                        <div>
                          <h4 className="text-sm font-semibold text-white">{erp.name}</h4>
                          <span className="text-[10px] text-revenue-green bg-revenue-green/10 px-1.5 py-0.5 rounded">CONNECTED</span>
                        </div>
                      </div>
                      <p className="text-xs text-text-secondary mt-3">{erp.desc}</p>
                    </div>
                    <Button variant="secondary" size="sm" onClick={() => handleSyncERP(erp.id)} disabled={syncing} className="justify-center gap-2">
                      {syncing ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />} Sync Current Period
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            {/* Sync results logs */}
            {syncResult && (
              <div className="bs-card p-6 border border-revenue-green/30 bg-revenue-green/5 space-y-4 animate-fadeIn">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 size={16} className="text-revenue-green" />
                  <h4 className="text-sm font-semibold text-white font-heading">Ledger Synchronization Report</h4>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono pt-2">
                  <div className="bg-brand-primary/50 p-3 border border-brand-border rounded">
                    <span className="text-text-muted block text-[10px]">ERP GATEWAY</span>
                    <span className="text-white mt-1 block font-medium">{syncResult.erp}</span>
                  </div>
                  <div className="bg-brand-primary/50 p-3 border border-brand-border rounded">
                    <span className="text-text-muted block text-[10px]">LEDGER PERIOD</span>
                    <span className="text-white mt-1 block font-medium">{syncResult.period}</span>
                  </div>
                  <div className="bg-brand-primary/50 p-3 border border-brand-border rounded">
                    <span className="text-text-muted block text-[10px]">SYNC REFERENCE</span>
                    <span className="text-white mt-1 block font-medium truncate">{syncResult.erp_reference}</span>
                  </div>
                  <div className="bg-brand-primary/50 p-3 border border-brand-border rounded">
                    <span className="text-text-muted block text-[10px]">SYNCHRONIZED AT</span>
                    <span className="text-white mt-1 block font-medium">{new Date(syncResult.synced_at).toLocaleTimeString()}</span>
                  </div>
                </div>
                <div className="pt-2 text-xs">
                  <h5 className="font-semibold text-white mb-2">Synced Elements Summary:</h5>
                  <ul className="space-y-1.5 font-mono text-text-secondary list-disc list-inside">
                    <li>Invoices exported: <strong className="text-white">{syncResult.records_synced.invoices}</strong></li>
                    <li>Credit notes applied: <strong className="text-white">{syncResult.records_synced.credit_notes}</strong></li>
                    <li>Cash collections matched: <strong className="text-white">{syncResult.records_synced.payments}</strong></li>
                    <li>Double-entry journal batches posted: <strong className="text-white">{syncResult.records_synced.journal_entries}</strong></li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        )}

      </div>

      {/* Credit Note Modal */}
      {showCnModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-[calc(100%-2rem)] sm:w-full sm:max-w-md bg-brand-primary border border-brand-border rounded-card shadow-brand max-h-[90vh] overflow-auto">
            <div className="flex items-center justify-between p-5 border-b border-brand-border sticky top-0 bg-brand-primary">
              <h2 className="font-heading font-semibold text-white">Create Credit Note</h2>
              <button onClick={() => setShowCnModal(false)} className="text-text-muted hover:text-white"><Send size={16} className="rotate-45" /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs text-text-muted mb-1.5">Link to Invoice *</label>
                <select
                  value={cnForm.invoice_id}
                  onChange={e => {
                    const invId = e.target.value;
                    const inv = invoices.find(i => i.id === invId);
                    setCnForm(f => ({
                      ...f,
                      invoice_id: invId,
                      customer_id: inv ? inv.customer_id : ''
                    }));
                  }}
                  className="bs-input bg-brand-surface"
                >
                  <option value="">Select paid/open invoice…</option>
                  {invoices.map(i => <option key={i.id} value={i.id}>{i.invoice_number} — {i.customer_name} ({fmt(i.total)})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-text-muted mb-1.5">Credit Amount (USD) *</label>
                <input
                  type="number"
                  step="0.01"
                  value={cnForm.amount}
                  onChange={e => setCnForm(f => ({ ...f, amount: e.target.value }))}
                  placeholder="e.g. 50.00"
                  className="bs-input"
                />
              </div>
              <div>
                <label className="block text-xs text-text-muted mb-1.5">Reason for Adjustment</label>
                <input
                  value={cnForm.reason}
                  onChange={e => setCnForm(f => ({ ...f, reason: e.target.value }))}
                  placeholder="e.g. Service outage discount / billing correction"
                  className="bs-input"
                />
              </div>
            </div>
            <div className="flex gap-3 p-5 border-t border-brand-border">
              <Button variant="ghost" onClick={() => setShowCnModal(false)}>Cancel</Button>
              <Button variant="primary" onClick={handleCreateCreditNote} disabled={creatingCn} className="flex-1 justify-center">
                {creatingCn ? <Loader2 size={12} className="animate-spin" /> : 'Issue Credit'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {toast && <Toast message={toast.message} type={toast.type} />}
    </>
  );
};

export default Finance;
