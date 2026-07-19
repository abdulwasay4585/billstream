import { useState } from 'react';
import { Header } from '../../components/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { Save, Shield, CheckCircle2, AlertCircle, Loader2, Bell } from 'lucide-react';

const tabs = ['General', 'Team', 'Integrations', 'Security', 'Alerts'];

const INITIAL_TEAM = [
  { name: 'Abdul Wasay', email: 'a.wasay@acme.com', role: 'Owner', joined: 'Jan 2024' },
  { name: 'Sarah Chen', email: 's.chen@acme.com', role: 'Finance', joined: 'Mar 2024' },
  { name: 'Dev Patel', email: 'd.patel@acme.com', role: 'Developer', joined: 'May 2024' },
  { name: 'Maria Lopez', email: 'm.lopez@acme.com', role: 'Support', joined: 'Aug 2024' },
];

const roleColors: Record<string, string> = {
  Owner: 'text-info-purple',
  Finance: 'text-revenue-green',
  Developer: 'text-analytics-cyan',
  Support: 'text-warning-amber',
};

const INITIAL_INTEGRATIONS = [
  { name: 'Stripe', desc: 'Primary payment processor', connected: true, logo: '💳' },
  { name: 'NetSuite', desc: 'ERP / GL synchronization', connected: true, logo: '📊' },
  { name: 'TaxJar', desc: 'Automated tax calculation', connected: false, logo: '🧾' },
  { name: 'Xero', desc: 'Accounting integration', connected: false, logo: '📚' },
  { name: 'Slack', desc: 'Alert notifications', connected: true, logo: '💬' },
  { name: 'Salesforce', desc: 'CRM sync (MRR)', connected: false, logo: '☁️' },
];

const Toast = ({ message, type }: { message: string; type: 'success' | 'error' }) => (
  <div className={`fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-card border text-sm shadow-brand ${type === 'success' ? 'bg-revenue-green/10 border-revenue-green/30 text-revenue-green' : 'bg-error-coral/10 border-error-coral/30 text-error-coral'}`}>
    {type === 'success' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
    {message}
  </div>
);

const Settings = () => {
  const [tab, setTab] = useState('General');
  const [team, setTeam] = useState(INITIAL_TEAM);
  const [integrations, setIntegrations] = useState(INITIAL_INTEGRATIONS);
  const [company, setCompany] = useState('Acme Corp');
  const [email, setEmail] = useState('billing@acme.com');
  const [timezone, setTimezone] = useState('UTC');
  const [slug, setSlug] = useState('acme-corp');
  const [savingGeneral, setSavingGeneral] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Alerts states
  const [alertChannels, setAlertChannels] = useState({ email: true, slack: true, webhook: false });
  const [defaultThreshold, setDefaultThreshold] = useState('80');
  const [savingAlerts, setSavingAlerts] = useState(false);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleSaveGeneral = () => {
    setSavingGeneral(true);
    setTimeout(() => {
      setSavingGeneral(false);
      showToast('General settings updated successfully.');
    }, 800);
  };

  const handleInvite = () => {
    const email = prompt('Enter team member email address:');
    if (!email) return;
    const name = email.split('@')[0].replace('.', ' ');
    const formattedName = name.charAt(0).toUpperCase() + name.slice(1);
    setTeam(prev => [...prev, { name: formattedName, email, role: 'Developer', joined: 'Just Now' }]);
    showToast(`Invitation sent to ${email}`);
  };

  const toggleIntegration = (name: string) => {
    setIntegrations(prev => prev.map(int => {
      if (int.name === name) {
        const nextState = !int.connected;
        showToast(`${name} integration ${nextState ? 'connected' : 'disconnected'}`);
        return { ...int, connected: nextState };
      }
      return int;
    }));
  };

  const handleRoleChange = (email: string) => {
    const nextRoles: Record<string, string> = { Developer: 'Finance', Finance: 'Support', Support: 'Developer' };
    setTeam(prev => prev.map(m => {
      if (m.email === email && m.role !== 'Owner') {
        const nextRole = nextRoles[m.role] || 'Developer';
        showToast(`Role updated to ${nextRole} for ${m.name}`);
        return { ...m, role: nextRole };
      }
      return m;
    }));
  };

  const handleSaveAlerts = () => {
    setSavingAlerts(true);
    setTimeout(() => {
      setSavingAlerts(false);
      showToast('Workspace alert notifications configured.');
    }, 800);
  };

  return (
    <>
      <Header title="Settings" subtitle="Workspace configuration and integrations" />
      <div className="flex-1 overflow-hidden flex flex-col">
        {/* Tab bar */}
        <div className="flex overflow-x-auto gap-0 px-6 border-b border-brand-border bg-brand-primary shrink-0 scrollbar-none">
          {tabs.map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-5 py-4 text-sm font-medium border-b-2 transition-colors -mb-px whitespace-nowrap ${
                tab === t
                  ? 'border-revenue-green text-white'
                  : 'border-transparent text-text-muted hover:text-white'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-auto p-6">

          {/* General */}
          {tab === 'General' && (
            <div className="max-w-2xl space-y-5">
              <div className="bs-card p-6 space-y-4">
                <h2 className="font-heading font-semibold text-white text-sm">General Workspace Settings</h2>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-text-muted mb-1.5">Company Name</label>
                    <input value={company} onChange={e => setCompany(e.target.value)} className="bs-input" />
                  </div>
                  <div>
                    <label className="block text-xs text-text-muted mb-1.5">Workspace URL Slug</label>
                    <input value={slug} onChange={e => setSlug(e.target.value)} className="bs-input font-mono text-xs" />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="col-span-2">
                    <label className="block text-xs text-text-muted mb-1.5">Billing Support Email</label>
                    <input value={email} onChange={e => setEmail(e.target.value)} className="bs-input" />
                  </div>
                  <div>
                    <label className="block text-xs text-text-muted mb-1.5">Timezone</label>
                    <select value={timezone} onChange={e => setTimezone(e.target.value)} className="bs-input bg-brand-surface text-xs">
                      <option>UTC</option><option>EST</option><option>PST</option><option>GMT</option>
                    </select>
                  </div>
                </div>
                <div className="flex justify-end pt-2">
                  <Button variant="primary" onClick={handleSaveGeneral} disabled={savingGeneral} className="gap-1.5">
                    {savingGeneral ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />} Save Changes
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Team */}
          {tab === 'Team' && (
            <div className="max-w-3xl space-y-5">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="font-heading font-semibold text-white text-sm">Team Members</h2>
                  <p className="text-xs text-text-muted mt-1">Manage team access and role-based permissions.</p>
                </div>
                <Button variant="primary" size="sm" onClick={handleInvite}>Invite Member</Button>
              </div>

              <div className="bs-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-brand-border bg-brand-surface/30">
                        {['Name', 'Email Address', 'Role', 'Joined Date'].map(h => (
                          <th key={h} className="px-5 py-3 font-mono text-text-muted font-normal uppercase tracking-wider">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-brand-border font-mono">
                      {team.map((m, idx) => (
                        <tr key={idx} className="hover:bg-brand-surface/20 transition-colors">
                          <td className="px-5 py-3 text-white font-medium font-sans">{m.name}</td>
                          <td className="px-5 py-3 text-text-secondary">{m.email}</td>
                          <td className="px-5 py-3">
                            <button
                              onClick={() => handleRoleChange(m.email)}
                              disabled={m.role === 'Owner'}
                              className={`text-[10px] font-semibold tracking-wider uppercase border border-transparent rounded hover:border-brand-border px-1.5 py-0.5 text-left outline-none ${roleColors[m.role] || 'text-white'}`}
                            >
                              {m.role}
                            </button>
                          </td>
                          <td className="px-5 py-3 text-text-muted">{m.joined}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* Integrations */}
          {tab === 'Integrations' && (
            <div className="max-w-3xl">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {integrations.map(int => (
                  <div key={int.name} className="bs-card p-5 flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div className="text-2xl">{int.logo}</div>
                      <div>
                        <div className="text-sm font-medium text-white">{int.name}</div>
                        <div className="text-xs text-text-muted">{int.desc}</div>
                      </div>
                    </div>
                    <Button variant={int.connected ? 'secondary' : 'primary'} size="sm" onClick={() => toggleIntegration(int.name)}>
                      {int.connected ? 'Disconnect' : 'Connect'}
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Security tab */}
          {tab === 'Security' && (
            <div className="max-w-2xl space-y-4">
              <div className="bs-card p-6">
                <div className="flex items-start gap-3 mb-4">
                  <Shield size={16} className="text-revenue-green mt-0.5" />
                  <div>
                    <h2 className="font-heading font-semibold text-white text-sm">SOC 2 Compliance</h2>
                    <p className="text-xs text-text-muted mt-1">BillStream is SOC 2 Type II certified. All data is encrypted at rest (AES-256) and in transit (TLS 1.3).</p>
                  </div>
                </div>
                {[
                  'Two-Factor Authentication (2FA)',
                  'Row-Level Security (RLS) — tenant data isolation',
                  'PCI DSS — no raw card data stored',
                  'Audit log on all financial mutations',
                ].map(item => (
                  <div key={item} className="flex gap-2 items-center py-2 border-b border-brand-border last:border-0">
                    <div className="w-4 h-4 rounded-full bg-revenue-green/20 flex items-center justify-center"><div className="w-1.5 h-1.5 rounded-full bg-revenue-green" /></div>
                    <span className="text-xs text-text-secondary">{item}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Alerts tab */}
          {tab === 'Alerts' && (
            <div className="max-w-2xl space-y-5 animate-fadeIn">
              <div className="bs-card p-6 space-y-4">
                <div className="flex items-start gap-3 mb-2">
                  <Bell size={16} className="text-warning-amber mt-0.5" />
                  <div>
                    <h2 className="font-heading font-semibold text-white text-sm">Workspace Usage Alerts Thresholds</h2>
                    <p className="text-xs text-text-muted mt-1">Configure default notification rules when customers approach usage ceilings.</p>
                  </div>
                </div>

                <div className="space-y-4 pt-2">
                  <div>
                    <label className="block text-xs text-text-muted mb-2 font-medium">Default Alert Ceiling (%)</label>
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min="50"
                        max="95"
                        step="5"
                        value={defaultThreshold}
                        onChange={e => setDefaultThreshold(e.target.value)}
                        className="flex-1 accent-revenue-green"
                      />
                      <span className="text-sm font-mono font-bold text-white w-12 text-right">{defaultThreshold}%</span>
                    </div>
                    <span className="text-[10px] text-text-muted block mt-1.5">Notify accounts automatically when metered consumption reaches this quota capacity.</span>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-brand-border/40">
                    <label className="block text-xs text-text-muted font-medium">Notification Channels</label>
                    {[
                      { key: 'email', label: 'Email Notifications (billing@customer.com)' },
                      { key: 'slack', label: 'Slack Alerts (#billing-channels integration)' },
                      { key: 'webhook', label: 'Send Outbound Webhook (usage.alert.reached)' }
                    ].map(ch => (
                      <div key={ch.key} className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          id={ch.key}
                          checked={(alertChannels as any)[ch.key]}
                          onChange={e => setAlertChannels(prev => ({ ...prev, [ch.key]: e.target.checked }))}
                          className="w-4 h-4 rounded accent-revenue-green"
                        />
                        <label htmlFor={ch.key} className="text-xs text-text-secondary select-none">{ch.label}</label>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end pt-2">
                    <Button variant="primary" onClick={handleSaveAlerts} disabled={savingAlerts} className="gap-1.5">
                      {savingAlerts ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />} Save Alert Rules
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
      {toast && <Toast message={toast.message} type={toast.type} />}
    </>
  );
};

export default Settings;
