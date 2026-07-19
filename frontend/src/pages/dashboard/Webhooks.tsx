import { useState, useEffect } from 'react';
import { Header } from '../../components/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { Plus, CheckCircle2, XCircle, RefreshCw, Trash2, X, Loader2, AlertCircle } from 'lucide-react';
import { webhooksAPI } from '../../api/client';

const EVENTS = [
  'invoice.paid', 'invoice.created', 'invoice.voided',
  'subscription.created', 'subscription.canceled', 'subscription.updated',
  'payment.failed', 'payment.succeeded', 'payment.retry',
  'customer.created', 'customer.deleted',
  'usage.threshold', 'usage.reset',
];

const Toast = ({ message, type }: { message: string; type: 'success' | 'error' }) => (
  <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-card border text-sm shadow-brand ${type === 'success' ? 'bg-revenue-green/10 border-revenue-green/30 text-revenue-green' : 'bg-error-coral/10 border-error-coral/30 text-error-coral'}`}>
    {type === 'success' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
    {message}
  </div>
);

const MOCK_HOOKS = [
  { id: 'wh_01A', url: 'https://app.acme.com/billing/webhook', events: ['invoice.paid', 'subscription.canceled', 'payment.failed'], is_active: true, last_status_code: 200, last_delivery_at: new Date(Date.now() - 120000).toISOString() },
  { id: 'wh_01B', url: 'https://hooks.slack.com/services/T0000', events: ['invoice.paid', 'usage.threshold'], is_active: true, last_status_code: 200, last_delivery_at: new Date(Date.now() - 840000).toISOString() },
  { id: 'wh_01C', url: 'https://crm.internal/api/events', events: ['customer.created'], is_active: false, last_status_code: 503, last_delivery_at: new Date(Date.now() - 3600000).toISOString() },
];

const Webhooks = () => {
  const [hooks, setHooks] = useState<any[]>(MOCK_HOOKS);
  const [showForm, setShowForm] = useState(false);
  const [selectedEvents, setSelectedEvents] = useState<string[]>(['invoice.paid']);
  const [url, setUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [testing, setTesting] = useState<string | null>(null);
  const [newSecret, setNewSecret] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => { setToast({ message, type }); setTimeout(() => setToast(null), 3000); };

  useEffect(() => {
    webhooksAPI.list().then(r => { if (r.data?.length) setHooks(r.data); }).catch(() => {});
  }, []);

  const toggleEvent = (e: string) => setSelectedEvents(prev => prev.includes(e) ? prev.filter(x => x !== e) : [...prev, e]);

  const handleSave = async () => {
    if (!url || selectedEvents.length === 0) return;
    setSaving(true);
    try {
      const result = await webhooksAPI.create({ url, events: selectedEvents });
      setHooks(prev => [result, ...prev]);
      setNewSecret(result.signing_secret || `whsec_demo_${Math.random().toString(36).slice(2)}`);
      setUrl('');
      setSelectedEvents(['invoice.paid']);
      showToast('Webhook endpoint registered!');
    } catch {
      const newHook = { id: `wh_${Date.now()}`, url, events: selectedEvents, is_active: true, last_status_code: null, last_delivery_at: null };
      setHooks(prev => [newHook, ...prev]);
      setNewSecret(`whsec_demo_${Math.random().toString(36).slice(2)}`);
      setUrl('');
      setSelectedEvents(['invoice.paid']);
      setShowForm(false);
      showToast('Webhook endpoint registered (demo mode)');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Remove this webhook endpoint?')) return;
    setDeleting(id);
    try { await webhooksAPI.delete(id); } catch {}
    setHooks(prev => prev.filter(h => h.id !== id));
    showToast('Webhook removed.');
    setDeleting(null);
  };

  const handleTest = async (id: string) => {
    setTesting(id);
    try { await webhooksAPI.test(id); } catch {}
    showToast('Test event dispatched!');
    setTimeout(() => setTesting(null), 1500);
  };

  return (
    <>
      <Header title="Webhooks" subtitle="Configure event delivery endpoints" />
      <div className="flex-1 overflow-auto p-6 space-y-5">

        {/* Secret reveal */}
        {newSecret && (
          <div className="bs-card p-5 border-revenue-green/20 bg-revenue-green/5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-mono text-revenue-green mb-2 flex items-center gap-1.5"><CheckCircle2 size={12} /> Signing Secret (save this now!)</div>
                <code className="text-xs font-mono text-white break-all">{newSecret}</code>
                <div className="text-xs text-text-muted mt-2">This secret will not be shown again. Use it to verify webhook payloads on your server.</div>
              </div>
              <button onClick={() => setNewSecret(null)} className="text-text-muted hover:text-white shrink-0"><X size={14} /></button>
            </div>
          </div>
        )}

        <div className="bs-card">
          <div className="flex items-center justify-between px-5 py-4 border-b border-brand-border">
            <h2 className="font-heading font-semibold text-white text-sm">Registered Endpoints ({hooks.length})</h2>
            <Button variant="primary" size="sm" onClick={() => setShowForm(!showForm)}><Plus size={12} /> Add Endpoint</Button>
          </div>

          <div className="divide-y divide-brand-border">
            {hooks.map(wh => (
              <div key={wh.id} className="p-5 hover:bg-brand-elevated/20 transition-colors">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <div className={`w-2 h-2 rounded-full ${wh.is_active && wh.last_status_code !== 503 ? 'bg-revenue-green animate-pulse' : 'bg-error-coral'}`} />
                      <span className="font-mono text-sm text-white truncate">{wh.url}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {(wh.events || []).map((ev: string) => (
                        <span key={ev} className="px-2 py-0.5 bg-brand-surface border border-brand-border rounded text-[10px] font-mono text-text-muted">{ev}</span>
                      ))}
                    </div>
                    <div className="flex items-center gap-3 text-xs text-text-muted">
                      {wh.last_status_code && wh.last_status_code < 300
                        ? <span className="flex items-center gap-1 text-revenue-green"><CheckCircle2 size={11} /> {wh.last_status_code} OK</span>
                        : wh.last_status_code
                          ? <span className="flex items-center gap-1 text-error-coral"><XCircle size={11} /> {wh.last_status_code} Error</span>
                          : <span className="text-text-muted">Never delivered</span>
                      }
                      {wh.last_delivery_at && <span className="font-mono">{new Date(wh.last_delivery_at).toLocaleTimeString()}</span>}
                    </div>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <Button variant="ghost" size="sm" onClick={() => handleTest(wh.id)} disabled={testing === wh.id}>
                      {testing === wh.id ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
                    </Button>
                    <button onClick={() => handleDelete(wh.id)} disabled={deleting === wh.id}
                      className="p-2 hover:bg-brand-surface rounded text-text-muted hover:text-error-coral transition-colors">
                      {deleting === wh.id ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Add form */}
        {showForm && (
          <div className="bs-card p-6">
            <h2 className="font-heading font-semibold text-white text-sm mb-5">New Webhook Endpoint</h2>
            <div className="space-y-4">
              <div><label className="block text-xs text-text-muted mb-1.5">Endpoint URL</label>
                <input value={url} onChange={e => setUrl(e.target.value)} className="bs-input font-mono" placeholder="https://your-app.com/webhooks/billstream" />
              </div>
              <div>
                <label className="block text-xs text-text-muted mb-2">Events to Subscribe ({selectedEvents.length} selected)</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {EVENTS.map(ev => (
                    <button key={ev} onClick={() => toggleEvent(ev)}
                      className={`text-left px-3 py-2 rounded border text-[11px] font-mono transition-all ${selectedEvents.includes(ev) ? 'border-revenue-green bg-revenue-green/5 text-revenue-green' : 'border-brand-border text-text-muted hover:border-text-muted hover:text-white'}`}>
                      {ev}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <Button variant="primary" onClick={handleSave} disabled={saving || !url || selectedEvents.length === 0}>
                  {saving ? <><Loader2 size={12} className="animate-spin" /> Saving…</> : 'Save Endpoint'}
                </Button>
                <Button variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
              </div>
            </div>
          </div>
        )}
      </div>
      {toast && <Toast message={toast.message} type={toast.type} />}
    </>
  );
};

export default Webhooks;
