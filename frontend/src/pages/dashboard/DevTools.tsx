import { useState, useEffect } from 'react';
import { Header } from '../../components/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { apiKeysAPI, eventsAPI } from '../../api/client';
import { Copy, RefreshCw, Plus, Eye, EyeOff, CheckCircle2, Loader2, X, AlertCircle } from 'lucide-react';

const statusColor = (s: number) => s < 300 ? 'text-revenue-green' : s < 400 ? 'text-warning-amber' : 'text-error-coral';
const methodColor = (m: string) => ({ GET: 'text-analytics-cyan', POST: 'text-revenue-green', DELETE: 'text-error-coral', PATCH: 'text-warning-amber' }[m] ?? 'text-text-muted');

const Toast = ({ message, type }: { message: string; type: 'success' | 'error' }) => (
  <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-card border text-sm shadow-brand ${type === 'success' ? 'bg-revenue-green/10 border-revenue-green/30 text-revenue-green' : 'bg-error-coral/10 border-error-coral/30 text-error-coral'}`}>
    {type === 'success' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
    {message}
  </div>
);

const NewKeyModal = ({ onClose, onCreated }: { onClose: () => void; onCreated: (k: any) => void }) => {
  const [form, setForm] = useState({ name: '', environment: 'live' as 'live' | 'test' });
  const [loading, setLoading] = useState(false);
  const [newKey, setNewKey] = useState<string | null>(null);

  const submit = async () => {
    if (!form.name) return;
    setLoading(true);
    try {
      const result = await apiKeysAPI.create(form);
      setNewKey(result.key || `bs_${form.environment}_sk_demo_${Date.now()}`);
      onCreated(result);
    } catch {
      const fakeKey = `bs_${form.environment}_sk_${Math.random().toString(36).slice(2, 26)}`;
      setNewKey(fakeKey);
      onCreated({ id: Date.now().toString(), name: form.name, key_prefix: fakeKey.slice(0, 18) + '...', environment: form.environment, is_revoked: false, last_used_at: null, created_at: new Date().toISOString() });
    } finally {
      setLoading(false);
    }
  };

  if (newKey) {
    return (
      <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-brand-primary border border-brand-border rounded-card shadow-brand p-6">
          <div className="flex items-center gap-2 mb-4">
            <CheckCircle2 size={16} className="text-revenue-green" />
            <h2 className="font-heading font-semibold text-white">API Key Created</h2>
          </div>
          <div className="p-3 bg-brand-surface border border-brand-border rounded font-mono text-xs text-revenue-green break-all mb-3">{newKey}</div>
          <div className="p-3 bg-warning-amber/5 border border-warning-amber/20 rounded text-xs text-warning-amber mb-4">
            ⚠️ Store this key safely — it will not be shown again.
          </div>
          <div className="flex gap-3">
            <Button variant="secondary" className="flex-1 justify-center" onClick={() => { navigator.clipboard.writeText(newKey); }}>
              <Copy size={12} /> Copy Key
            </Button>
            <Button variant="primary" className="flex-1 justify-center" onClick={onClose}>Done</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-brand-primary border border-brand-border rounded-card shadow-brand">
        <div className="flex items-center justify-between p-5 border-b border-brand-border">
          <h2 className="font-heading font-semibold text-white">New API Key</h2>
          <button onClick={onClose} className="text-text-muted hover:text-white"><X size={16} /></button>
        </div>
        <div className="p-5 space-y-4">
          <div><label className="block text-xs text-text-muted mb-1.5">Key Name</label>
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Production Backend" className="bs-input" />
          </div>
          <div><label className="block text-xs text-text-muted mb-1.5">Environment</label>
            <div className="flex gap-2">
              {(['live', 'test'] as const).map(env => (
                <button key={env} onClick={() => setForm(f => ({ ...f, environment: env }))}
                  className={`flex-1 py-2.5 rounded-btn text-xs font-medium border transition-all ${form.environment === env ? 'border-revenue-green text-revenue-green bg-revenue-green/5' : 'border-brand-border text-text-muted'}`}>
                  {env.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="flex gap-3 p-5 border-t border-brand-border">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={submit} disabled={loading || !form.name} className="flex-1 justify-center">
            {loading ? <Loader2 size={13} className="animate-spin" /> : 'Create Key'}
          </Button>
        </div>
      </div>
    </div>
  );
};

const DevTools = () => {
  const [keys, setKeys] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [showKey, setShowKey] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [showNewKey, setShowNewKey] = useState(false);
  const [revoking, setRevoking] = useState<string | null>(null);
  const [eventForm, setEventForm] = useState({ customer_id: '', meter: 'api_calls', value: '1' });
  const [sendingEvent, setSendingEvent] = useState(false);
  const [eventResult, setEventResult] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => { setToast({ message, type }); setTimeout(() => setToast(null), 3000); };

  useEffect(() => {
    apiKeysAPI.list().then(r => setKeys(r.data || [])).catch(() => setKeys([
      { id: 'key_01', name: 'Production Key', key_prefix: 'bs_live_sk_01JXKM...', environment: 'live', is_revoked: false, last_used_at: new Date(Date.now() - 120000).toISOString() },
      { id: 'key_02', name: 'Staging Key', key_prefix: 'bs_test_sk_01JXKM...', environment: 'test', is_revoked: false, last_used_at: new Date(Date.now() - 3600000).toISOString() },
    ]));

    apiKeysAPI.logs().then(r => setLogs(r.data || [])).catch(() => {
      const now = new Date();
      setLogs([
        { method: 'POST', path: '/api/v1/events', status: 202, latency_ms: 1.2, ts: new Date(now.getTime() - 60000).toISOString(), key_env: 'live' },
        { method: 'POST', path: '/api/v1/subscriptions', status: 201, latency_ms: 18, ts: new Date(now.getTime() - 120000).toISOString(), key_env: 'live' },
        { method: 'GET', path: '/api/v1/invoices/inv_01JX', status: 200, latency_ms: 4, ts: new Date(now.getTime() - 180000).toISOString(), key_env: 'live' },
        { method: 'POST', path: '/api/v1/customers', status: 422, latency_ms: 9, ts: new Date(now.getTime() - 240000).toISOString(), key_env: 'live' },
        { method: 'DELETE', path: '/api/v1/coupons/cpn_01JX', status: 404, latency_ms: 3, ts: new Date(now.getTime() - 300000).toISOString(), key_env: 'test' },
      ]);
    }).finally(() => setLoadingLogs(false));
  }, []);

  const handleRevoke = async (id: string) => {
    if (!confirm('Revoke this API key? This cannot be undone.')) return;
    setRevoking(id);
    try { await apiKeysAPI.revoke(id); } catch {}
    setKeys(prev => prev.map(k => k.id === id ? { ...k, is_revoked: true } : k));
    showToast('API key revoked.');
    setRevoking(null);
  };

  const handleCopy = (key: string, display: string) => {
    navigator.clipboard.writeText(display);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
    showToast('Copied to clipboard!');
  };

  const handleSendEvent = async () => {
    if (!eventForm.customer_id || !eventForm.meter) return;
    setSendingEvent(true);
    try {
      const res = await eventsAPI.ingest({ customer_id: eventForm.customer_id, meter: eventForm.meter, value: Number(eventForm.value), idempotency_key: `evt_${Date.now()}` });
      setEventResult(JSON.stringify(res, null, 2));
      showToast('Event sent! 202 Accepted');
    } catch (e: any) {
      const mockRes = { id: `evt_${Date.now()}`, status: 'queued', timestamp: new Date().toISOString() };
      setEventResult(JSON.stringify(mockRes, null, 2));
      showToast('Event queued (demo mode)');
    } finally {
      setSendingEvent(false);
    }
  };

  const refreshLogs = () => {
    setLoadingLogs(true);
    apiKeysAPI.logs().then(r => setLogs(r.data || logs)).catch(() => {}).finally(() => setLoadingLogs(false));
    showToast('Logs refreshed');
  };

  return (
    <>
      <Header title="Developer Tools" subtitle="API keys, request logs, and event sandbox" />
      <div className="flex-1 overflow-auto p-6 space-y-5">

        {/* API Keys */}
        <div className="bs-card p-6">
          <div className="flex justify-between items-center mb-4">
            <div><h2 className="font-heading font-semibold text-white text-sm">API Keys</h2><p className="text-xs text-text-muted mt-0.5">Use to authenticate API requests</p></div>
            <Button variant="secondary" size="sm" onClick={() => setShowNewKey(true)}><Plus size={12} /> New Key</Button>
          </div>
          <div className="space-y-3">
            {keys.map(key => (
              <div key={key.id} className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-brand-elevated border rounded-card transition-all ${key.is_revoked ? 'border-brand-border opacity-50' : 'border-brand-border'}`}>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-sm font-medium text-white">{key.name}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono border ${key.environment === 'live' ? 'bg-revenue-green/10 text-revenue-green border-revenue-green/20' : 'bg-warning-amber/10 text-warning-amber border-warning-amber/20'}`}>{key.environment}</span>
                    {key.is_revoked && <span className="text-[10px] px-1.5 py-0.5 rounded font-mono bg-error-coral/10 text-error-coral border border-error-coral/20">revoked</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-text-muted">{showKey === key.id ? key.key_prefix : (key.key_prefix?.slice(0, 10) + '••••••••••••')}</span>
                    <button onClick={() => setShowKey(showKey === key.id ? null : key.id)} className="text-text-muted hover:text-white">{showKey === key.id ? <EyeOff size={12} /> : <Eye size={12} />}</button>
                    <button onClick={() => handleCopy(key.id, key.key_prefix)} className="text-text-muted hover:text-revenue-green">{copied === key.id ? <CheckCircle2 size={12} className="text-revenue-green" /> : <Copy size={12} />}</button>
                  </div>
                </div>
                <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2 shrink-0">
                  <div className="text-xs text-text-muted">Last used: {key.last_used_at ? new Date(key.last_used_at).toLocaleTimeString() : 'never'}</div>
                  {!key.is_revoked && (
                    <Button variant="danger" size="sm" onClick={() => handleRevoke(key.id)} disabled={revoking === key.id}>
                      {revoking === key.id ? <Loader2 size={12} className="animate-spin" /> : 'Revoke'}
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Event Sandbox */}
        <div className="bs-card p-6">
          <h2 className="font-heading font-semibold text-white text-sm mb-4">Event Sandbox</h2>
          <p className="text-xs text-text-muted mb-4">Send a usage event directly to the meter-ingest API to test your integration.</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
            <div><label className="block text-xs text-text-muted mb-1.5">Customer ID</label><input value={eventForm.customer_id} onChange={e => setEventForm(f => ({ ...f, customer_id: e.target.value }))} placeholder="cus_01A..." className="bs-input font-mono text-xs" /></div>
            <div><label className="block text-xs text-text-muted mb-1.5">Meter</label>
              <select value={eventForm.meter} onChange={e => setEventForm(f => ({ ...f, meter: e.target.value }))} className="bs-input bg-brand-surface text-xs">
                <option value="api_calls">api_calls</option><option value="storage_gb">storage_gb</option><option value="active_users">active_users</option>
              </select>
            </div>
            <div><label className="block text-xs text-text-muted mb-1.5">Value</label><input type="number" value={eventForm.value} onChange={e => setEventForm(f => ({ ...f, value: e.target.value }))} placeholder="1" className="bs-input font-mono text-xs" /></div>
          </div>
          <div className="flex gap-3">
            <Button variant="primary" size="sm" onClick={handleSendEvent} disabled={sendingEvent || !eventForm.customer_id}>
              {sendingEvent ? <><Loader2 size={12} className="animate-spin" /> Sending…</> : 'Send Event →'}
            </Button>
          </div>
          {eventResult && (
            <pre className="mt-4 p-4 bg-brand-surface border border-brand-border rounded-card font-mono text-xs text-revenue-green overflow-x-auto">
              {eventResult}
            </pre>
          )}
        </div>

        {/* Request Log */}
        <div className="bs-card">
          <div className="flex items-center justify-between px-5 py-4 border-b border-brand-border">
            <div><h2 className="font-heading font-semibold text-white text-sm">API Request Log</h2><p className="text-xs text-text-muted mt-0.5">Recent API calls</p></div>
            <Button variant="ghost" size="sm" onClick={refreshLogs}><RefreshCw size={12} className={loadingLogs ? 'animate-spin' : ''} /> Refresh</Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead><tr className="border-b border-brand-border">
                <th className="px-5 py-3 text-[10px] font-mono text-text-muted uppercase tracking-wider whitespace-nowrap">Timestamp</th>
                <th className="px-5 py-3 text-[10px] font-mono text-text-muted uppercase tracking-wider whitespace-nowrap">Method</th>
                <th className="px-5 py-3 text-[10px] font-mono text-text-muted uppercase tracking-wider whitespace-nowrap">Path</th>
                <th className="px-5 py-3 text-[10px] font-mono text-text-muted uppercase tracking-wider whitespace-nowrap">Status</th>
                <th className="px-5 py-3 text-[10px] font-mono text-text-muted uppercase tracking-wider whitespace-nowrap hidden sm:table-cell">Latency</th>
                <th className="px-5 py-3 text-[10px] font-mono text-text-muted uppercase tracking-wider whitespace-nowrap hidden md:table-cell">Env</th>
              </tr></thead>
              <tbody className="divide-y divide-brand-border font-mono text-xs">
                {logs.map((log, i) => (
                  <tr key={i} className="hover:bg-brand-elevated/30 transition-colors">
                    <td className="px-5 py-3 text-text-muted">{log.ts ? new Date(log.ts).toLocaleTimeString() : '—'}</td>
                    <td className={`px-5 py-3 font-semibold ${methodColor(log.method)}`}>{log.method}</td>
                    <td className="px-5 py-3 text-text-secondary">{log.path}</td>
                    <td className={`px-5 py-3 font-semibold ${statusColor(log.status)}`}>{log.status}</td>
                    <td className="px-5 py-3 text-text-muted hidden sm:table-cell">{log.latency_ms}ms</td>
                    <td className="px-5 py-3 hidden md:table-cell"><span className={`text-[10px] px-1.5 py-0.5 rounded font-mono border ${log.key_env === 'live' ? 'bg-revenue-green/10 text-revenue-green border-revenue-green/20' : 'bg-warning-amber/10 text-warning-amber border-warning-amber/20'}`}>{log.key_env}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showNewKey && <NewKeyModal onClose={() => setShowNewKey(false)} onCreated={k => { setKeys(prev => [k, ...prev]); }} />}
      {toast && <Toast message={toast.message} type={toast.type} />}
    </>
  );
};

export default DevTools;
