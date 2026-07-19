import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Marketing from './pages/Marketing';
import Auth from './pages/Auth';
import Portal from './pages/Portal';
import DashboardLayout from './components/DashboardLayout';
import Overview from './pages/dashboard/Overview';
import Customers from './pages/dashboard/Customers';
import PricingPlans from './pages/dashboard/PricingPlans';
import Invoices from './pages/dashboard/Invoices';
import Analytics from './pages/dashboard/Analytics';
import DevTools from './pages/dashboard/DevTools';
import Webhooks from './pages/dashboard/Webhooks';
import Settings from './pages/dashboard/Settings';
import UsageRating from './pages/dashboard/UsageRating';
import Finance from './pages/dashboard/Finance';
import Docs from './pages/Docs';
import ApiReference from './pages/ApiReference';
import About from './pages/About';
import Blog from './pages/Blog';
import Careers from './pages/Careers';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';

import { AuthProvider } from './context/AuthContext';

if (typeof window !== 'undefined') {
  (window as any).addBillStreamNotification = (
    title: string,
    message: string,
    type: 'success' | 'warning' | 'info' | 'danger' = 'info'
  ) => {
    const event = new CustomEvent('billstream-notification', {
      detail: { title, message, type }
    });
    window.dispatchEvent(event);
  };
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Marketing */}
          <Route path="/" element={<Marketing />} />
          
          {/* Authentication */}
          <Route path="/auth" element={<Auth />} />

          {/* Documentation & API Reference */}
          <Route path="/docs" element={<Docs />} />
          <Route path="/api-reference" element={<ApiReference />} />

          {/* Company Pages */}
          <Route path="/about" element={<About />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/careers" element={<Careers />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />

          {/* Hosted Customer Portal */}
          <Route path="/portal/:slug" element={<Portal />} />

          {/* Dashboard — nested under layout */}
          <Route path="/dashboard" element={<DashboardLayout />}>
            <Route index element={<Overview />} />
            <Route path="customers" element={<Customers />} />
            <Route path="pricing" element={<PricingPlans />} />
            <Route path="invoices" element={<Invoices />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="devtools" element={<DevTools />} />
            <Route path="webhooks" element={<Webhooks />} />
            <Route path="settings" element={<Settings />} />
            <Route path="usage-rating" element={<UsageRating />} />
            <Route path="finance" element={<Finance />} />
          </Route>

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
