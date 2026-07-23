// ─── BillStream API Client ─────────────────────────────────────────────────────
// Connects to billing-core at :3001 and meter-ingest at :3002

const getApiBase = (defaultPort: number) => {
  const { protocol, hostname } = window.location;
  return `${protocol}//${hostname}:${defaultPort}/api/v1`;
};

const BILLING_BASE = import.meta.env.VITE_BILLING_API || getApiBase(3001);
const METER_BASE   = import.meta.env.VITE_METER_API   || getApiBase(3002);

type FetchOpts = {
  method?: string;
  body?: unknown;
  token?: string | null;
};

async function apiCall<T>(base: string, path: string, opts: FetchOpts = {}): Promise<T> {
  const { method = 'GET', body, token } = opts;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${base}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (netErr: any) {
    throw new Error(netErr.message || 'Network request failed');
  }

  if (!res.ok) {
    // Only expire session if this is an authenticated call to BILLING_BASE (and NOT auth login/register or background meter telemetry)
    if ((res.status === 401 || res.status === 403) && base === BILLING_BASE && !path.startsWith('/auth/')) {
      localStorage.removeItem('bs_token');
      window.dispatchEvent(new CustomEvent('bs-unauthorized'));
    }
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(err.message || `HTTP ${res.status}`);
  }

  return res.json() as Promise<T>;
}

function billing<T>(path: string, opts?: FetchOpts) {
  return apiCall<T>(BILLING_BASE, path, { ...opts, token: getToken() });
}

function meter<T>(path: string, opts?: FetchOpts) {
  return apiCall<T>(METER_BASE, path, { ...opts, token: getToken() });
}

function getToken(): string | null {
  return localStorage.getItem('bs_token');
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authAPI = {
  login: (email: string, password: string) =>
    billing<{ token: string; user: any }>('/auth/login', { method: 'POST', body: { email, password } }),
  register: (body: any) =>
    billing<{ token: string; user: any }>('/auth/register', { method: 'POST', body }),
  me: () => billing<any>('/auth/me'),
};

// ─── Customers ────────────────────────────────────────────────────────────────
export const customersAPI = {
  list: (params?: { search?: string; limit?: number; offset?: number }) => {
    const qs = new URLSearchParams(params as any).toString();
    return billing<{ data: any[]; total: number }>(`/customers${qs ? '?' + qs : ''}`);
  },
  get: (id: string) => billing<any>(`/customers/${id}`),
  create: (body: any) => billing<any>('/customers', { method: 'POST', body }),
  update: (id: string, body: any) => billing<any>(`/customers/${id}`, { method: 'PATCH', body }),
  delete: (id: string) => billing<any>(`/customers/${id}`, { method: 'DELETE' }),
  priceOverride: (id: string, price_id: string, custom_amount: number) =>
    billing<any>(`/customers/${id}/price-override`, { method: 'POST', body: { price_id, custom_amount } }),
  getAlerts: (id: string) => billing<{ data: any[] }>(`/customers/${id}/usage-alerts`),
  createAlert: (id: string, meter: string, threshold: number) =>
    billing<any>(`/customers/${id}/usage-alerts`, { method: 'POST', body: { meter, threshold } }),
};

// ─── Invoices ─────────────────────────────────────────────────────────────────
export const invoicesAPI = {
  list: (params?: { status?: string; customer_id?: string }) => {
    const qs = new URLSearchParams(params as any).toString();
    return billing<{ data: any[]; total: number }>(`/invoices${qs ? '?' + qs : ''}`);
  },
  get: (id: string) => billing<any>(`/invoices/${id}`),
  create: (body: any) => billing<any>('/invoices', { method: 'POST', body }),
  send: (id: string) => billing<any>(`/invoices/${id}/send`, { method: 'POST' }),
  void: (id: string) => billing<any>(`/invoices/${id}/void`, { method: 'POST' }),
  retry: (id: string) => billing<any>(`/invoices/${id}/retry`, { method: 'POST' }),
  createCreditNote: (id: string, customer_id: string, amount_cents: number, reason: string) =>
    billing<any>(`/invoices/${id}/credit-note`, { method: 'POST', body: { customer_id, amount_cents, reason } }),
  pdfUrl: (id: string) => `${BILLING_BASE}/invoices/${id}/pdf?token=${getToken()}`,
  exportCsvUrl: () => `${BILLING_BASE}/invoices/export?token=${getToken()}`,
};

// ─── Products & Prices ────────────────────────────────────────────────────────
export const productsAPI = {
  list: () => billing<{ data: any[] }>('/products'),
  create: (body: any) => billing<any>('/products', { method: 'POST', body }),
  createPrice: (productId: string, body: any) =>
    billing<any>(`/products/${productId}/prices`, { method: 'POST', body }),
};

// ─── Subscriptions ────────────────────────────────────────────────────────────
export const subscriptionsAPI = {
  list: () => billing<{ data: any[] }>('/subscriptions'),
  create: (body: any) => billing<any>('/subscriptions', { method: 'POST', body }),
  cancel: (id: string, immediately = false) =>
    billing<any>(`/subscriptions/${id}/cancel`, { method: 'POST', body: { immediately } }),
  pause: (id: string) => billing<any>(`/subscriptions/${id}/pause`, { method: 'POST' }),
  upgrade: (id: string, price_id: string, prorate = true) =>
    billing<any>(`/subscriptions/${id}/upgrade`, { method: 'POST', body: { price_id, prorate } }),
  downgrade: (id: string, price_id: string, prorate = true) =>
    billing<any>(`/subscriptions/${id}/downgrade`, { method: 'POST', body: { price_id, prorate } }),
};

// ─── Analytics ────────────────────────────────────────────────────────────────
export const analyticsAPI = {
  overview: () => billing<any>('/analytics/overview'),
  mrrTrend: () => billing<any[]>('/analytics/mrr-trend'),
  churn: () => billing<any[]>('/analytics/churn'),
  cohorts: () => billing<any[]>('/analytics/cohorts'),
  cashFlowForecast: () => billing<any[]>('/analytics/cash-flow-forecast'),
  nrrTrend: () => billing<any[]>('/analytics/nrr-trend'),
};

// ─── API Keys ─────────────────────────────────────────────────────────────────
export const apiKeysAPI = {
  list: () => billing<{ data: any[] }>('/api-keys'),
  create: (body: { name: string; environment: 'live' | 'test' }) =>
    billing<any>('/api-keys', { method: 'POST', body }),
  revoke: (id: string) => billing<any>(`/api-keys/${id}`, { method: 'DELETE' }),
  logs: () => billing<{ data: any[] }>('/api-keys/logs'),
};

// ─── Webhooks ─────────────────────────────────────────────────────────────────
export const webhooksAPI = {
  list: () => billing<{ data: any[] }>('/webhooks'),
  create: (body: { url: string; events: string[] }) =>
    billing<any>('/webhooks', { method: 'POST', body }),
  delete: (id: string) => billing<any>(`/webhooks/${id}`, { method: 'DELETE' }),
  test: (id: string) => billing<any>(`/webhooks/${id}/test`, { method: 'POST' }),
};

// ─── Usage Events (meter-ingest) ──────────────────────────────────────────────
export const eventsAPI = {
  ingest: (body: { customer_id: string; meter: string; value: number; idempotency_key?: string }) =>
    meter<any>('/events', { method: 'POST', body }),
  batchIngest: (events: any[]) =>
    meter<any>('/events/batch', { method: 'POST', body: { events } }),
  usage: (customerId: string, meterName: string) =>
    meter<any>(`/usage/${customerId}/${meterName}`),
};

// ─── Rating Engine ─────────────────────────────────────────────────────────────
export const ratingAPI = {
  models: () => billing<any>('/rating/models'),
  rateSubscription: (body: { subscription_id: string; period_start?: string; period_end?: string; usage_override?: { value?: number; pricing_model?: string } }) =>
    billing<any>('/rating/rate-subscription', { method: 'POST', body }),
  generateInvoice: (body: any) =>
    billing<any>('/rating/generate-invoice', { method: 'POST', body }),
  usageSummary: (customerId: string) =>
    billing<any>(`/rating/usage-summary/${customerId}`),
};

// ─── Payments (Stripe simulation + accounting sync) ────────────────────────────
export const paymentsAPI = {
  charge: (body: { invoice_id: string; amount_cents: number; currency?: string; customer_id?: string }) =>
    billing<any>('/payments/charge', { method: 'POST', body }),
  syncAccounting: (body: { invoice_id: string; amount_cents: number; currency?: string; customer_name?: string; erp?: 'netsuite' | 'quickbooks' }) =>
    billing<any>('/payments/sync-accounting', { method: 'POST', body }),
  history: () => billing<{ data: any[] }>('/payments/history'),
};

// ─── Coupons ──────────────────────────────────────────────────────────────────
export const couponsAPI = {
  list: () => billing<{ data: any[] }>('/coupons'),
  create: (body: { code: string; type: 'percentage' | 'fixed'; value: number; duration: 'once' | 'repeating' | 'forever'; duration_months?: number; max_redemptions?: number }) =>
    billing<any>('/coupons', { method: 'POST', body }),
  apply: (couponId: string, subscriptionId: string) =>
    billing<any>(`/coupons/${couponId}/apply`, { method: 'POST', body: { subscription_id: subscriptionId } }),
  delete: (id: string) => billing<any>(`/coupons/${id}`, { method: 'DELETE' }),
};

// ─── Finance ──────────────────────────────────────────────────────────────────
export const financeAPI = {
  revenueRecognition: () => billing<{ schedule: any[] }>('/finance/revenue-recognition'),
  deferredRevenue: () => billing<any>('/finance/deferred-revenue'),
  glMapping: () => billing<any>('/finance/gl-mapping'),
  creditNotes: () => billing<{ data: any[] }>('/finance/credit-notes'),
  createCreditNote: (body: { invoice_id: string; customer_id: string; amount_cents: number; reason: string }) =>
    billing<any>('/finance/credit-notes', { method: 'POST', body }),
  syncERP: (body: { erp: string; period?: string }) =>
    billing<any>('/finance/sync-erp', { method: 'POST', body }),
  exportCsvUrl: (type: 'revenue' | 'gl') => `${BILLING_BASE}/finance/export?type=${type}&token=${getToken()}`,
};

// ─── AI Engine ────────────────────────────────────────────────────────────────
export const aiAPI = {
  churnPredictions: () => billing<any>('/ai/churn-predictions'),
  anomalies: () => billing<any>('/ai/anomalies'),
  pricingOptimization: (body: { model_id: string; factor_adjustment: string }) =>
    billing<any>('/ai/pricing-optimization', { method: 'POST', body }),
};
