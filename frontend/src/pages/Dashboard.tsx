import React from 'react';
import { 
  LayoutDashboard, 
  Users, 
  CreditCard, 
  FileText, 
  Settings, 
  Bell,
  Search,
  Plus
} from 'lucide-react';
import { Button } from '../components/ui/Button';

const SidebarItem = ({ icon, label, active = false }: { icon: React.ReactNode, label: string, active?: boolean }) => (
  <div className={`flex items-center gap-3 px-4 py-2.5 rounded-card cursor-pointer transition-colors ${active ? 'bg-brand-elevated text-white' : 'text-text-secondary hover:text-white hover:bg-brand-surface'}`}>
    {icon}
    <span className="font-medium text-sm">{label}</span>
  </div>
);

const Dashboard = () => {
  return (
    <div className="flex h-screen bg-brand-app text-text-primary overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 border-r border-brand-border bg-brand-primary flex flex-col hidden md:flex">
        <div className="h-16 flex items-center px-6 border-b border-brand-border">
          <div className="flex items-end gap-[2px]">
            <div className="w-1 h-5 bg-revenue-green rounded-full" />
            <div className="w-1 h-7 bg-revenue-green rounded-full" />
            <div className="w-1 h-4 bg-revenue-green rounded-full" />
          </div>
          <span className="ml-3 font-heading font-bold text-lg tracking-tight">BillStream</span>
        </div>
        
        <div className="p-4 flex-1 space-y-1">
          <SidebarItem icon={<LayoutDashboard size={18} />} label="Overview" active />
          <SidebarItem icon={<Users size={18} />} label="Customers" />
          <SidebarItem icon={<CreditCard size={18} />} label="Pricing Plans" />
          <SidebarItem icon={<FileText size={18} />} label="Invoices" />
        </div>

        <div className="p-4 border-t border-brand-border">
          <SidebarItem icon={<Settings size={18} />} label="Settings" />
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="h-16 border-b border-brand-border bg-brand-primary flex items-center justify-between px-6 shrink-0">
          <div className="flex items-center gap-4 flex-1">
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={16} />
              <input 
                type="text" 
                placeholder="Search customers, invoices..." 
                className="w-full bg-brand-surface border border-brand-border rounded-input py-1.5 pl-9 pr-4 text-sm focus:outline-none focus:border-revenue-green transition-colors"
              />
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button className="text-text-secondary hover:text-white transition-colors relative">
              <Bell size={20} />
              <span className="absolute top-0 right-0 w-2 h-2 bg-error-coral rounded-full" />
            </button>
            <div className="w-8 h-8 rounded-full bg-brand-surface border border-brand-border flex items-center justify-center font-medium text-sm">
              JS
            </div>
          </div>
        </header>

        {/* Dashboard Body */}
        <div className="flex-1 overflow-auto p-6 lg:p-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
            <div>
              <h1 className="text-2xl font-heading font-bold text-white mb-1">Financial Overview</h1>
              <p className="text-text-secondary text-sm">Real-time revenue metrics and usage.</p>
            </div>
            <Button variant="primary" className="py-2 flex gap-2">
              <Plus size={16} /> Create Invoice
            </Button>
          </div>

          {/* Metric Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {[
              { label: 'Monthly Recurring Revenue', value: '$124,500.00', trend: '+12.5%', isUp: true },
              { label: 'Active Customers', value: '1,284', trend: '+4.2%', isUp: true },
              { label: 'API Usage (Events)', value: '14.2M', trend: '-2.1%', isUp: false },
            ].map((metric, i) => (
              <div key={i} className="bg-brand-surface border border-brand-border rounded-card p-6">
                <h3 className="text-sm font-medium text-text-secondary mb-2">{metric.label}</h3>
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl font-mono text-white">{metric.value}</span>
                  <span className={`text-xs font-medium ${metric.isUp ? 'text-revenue-green' : 'text-error-coral'}`}>
                    {metric.trend}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Recent Invoices Table Area */}
          <div className="bg-brand-surface border border-brand-border rounded-card">
            <div className="px-6 py-4 border-b border-brand-border">
              <h2 className="font-heading font-semibold text-white">Recent Invoices</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-brand-border text-xs text-text-secondary uppercase tracking-wider">
                    <th className="px-6 py-3 font-medium">Invoice Number</th>
                    <th className="px-6 py-3 font-medium">Customer</th>
                    <th className="px-6 py-3 font-medium">Amount</th>
                    <th className="px-6 py-3 font-medium">Status</th>
                    <th className="px-6 py-3 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  {[
                    { id: 'INV-2023-089', customer: 'Acme Corp', amount: '$4,500.00', status: 'Paid', date: 'Oct 24, 2023' },
                    { id: 'INV-2023-088', customer: 'Stark Industries', amount: '$12,200.00', status: 'Pending', date: 'Oct 23, 2023' },
                    { id: 'INV-2023-087', customer: 'Globex', amount: '$850.00', status: 'Failed', date: 'Oct 21, 2023' },
                  ].map((inv, i) => (
                    <tr key={i} className="border-b border-brand-border last:border-0 hover:bg-brand-elevated/50 transition-colors">
                      <td className="px-6 py-4 font-mono text-text-secondary">{inv.id}</td>
                      <td className="px-6 py-4 font-medium text-white">{inv.customer}</td>
                      <td className="px-6 py-4 font-mono text-white">{inv.amount}</td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border
                          ${inv.status === 'Paid' ? 'bg-revenue-green/10 text-revenue-green border-revenue-green/20' : 
                            inv.status === 'Pending' ? 'bg-warning-amber/10 text-warning-amber border-warning-amber/20' : 
                            'bg-error-coral/10 text-error-coral border-error-coral/20'}`}>
                          {inv.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-text-muted">{inv.date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
