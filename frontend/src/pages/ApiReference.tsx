import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, Copy, Check, ChevronRight
} from 'lucide-react';
import Footer from '../components/Footer';

const Logo = () => (
  <div className="flex items-center gap-3">
    <div className="flex items-end gap-[3px]">
      <div className="w-[5px] h-5 bg-revenue-green rounded-full" />
      <div className="w-[5px] h-7 bg-revenue-green rounded-full" />
      <div className="w-[5px] h-4 bg-revenue-green rounded-full" />
    </div>
    <span className="font-heading font-bold text-xl tracking-tight text-white">BillStream</span>
    <span className="text-[10px] font-mono bg-brand-border border border-brand-border px-1.5 py-0.5 rounded text-text-muted">API</span>
  </div>
);

type Endpoint = {
  id: string;
  method: 'POST' | 'GET' | 'PUT' | 'DELETE';
  path: string;
  name: string;
  description: string;
  headers: { name: string; type: string; req: boolean; desc: string }[];
  params: { name: string; type: string; req: boolean; desc: string }[];
  responseDesc: { name: string; type: string; desc: string }[];
  codeSnippets: {
    curl: string;
    nodejs: string;
    go: string;
    python: string;
  };
  mockResponse: string;
};

export default function ApiReference() {
  const [activeEndpoint, setActiveEndpoint] = useState('ingest-events');
  const [activeLanguage, setActiveLanguage] = useState<'curl' | 'nodejs' | 'go' | 'python'>('curl');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const endpoints: Endpoint[] = [
    {
      id: 'ingest-events',
      method: 'POST',
      path: '/api/v1/events',
      name: 'Ingest Usage Events',
      description: 'Stream high-volume usage events to ClickHouse for billing aggregation. This endpoint is optimized for low-latency, high-concurrency ingestion and uses Kafka under the hood to ensure zero data loss.',
      headers: [
        { name: 'Authorization', type: 'string', req: true, desc: 'Bearer <api_secret_key>' },
        { name: 'Content-Type', type: 'string', req: true, desc: 'application/json' },
      ],
      params: [
        { name: 'customer_id', type: 'string', req: true, desc: 'The unique identifier of the customer being metered.' },
        { name: 'meter', type: 'string', req: true, desc: 'The slug of the meter defined in the dashboard (e.g., api_calls).' },
        { name: 'value', type: 'number', req: true, desc: 'The numerical value of the usage to report (e.g. 1, 45.2).' },
        { name: 'idempotency_key', type: 'string', req: true, desc: 'A unique UUID to prevent duplicate ingestion of the same usage event.' },
        { name: 'properties', type: 'object', req: false, desc: 'Optional metadata dictionary for filtering (e.g. {"region": "us-east"}).' },
      ],
      responseDesc: [
        { name: 'status', type: 'string', desc: 'Indicates the ingestion result ("success").' },
        { name: 'received', type: 'number', desc: 'The count of usage events successfully parsed and queued.' },
      ],
      codeSnippets: {
        curl: `curl -X POST http://localhost:3002/api/v1/events \\
  -H "Authorization: Bearer bs_live_..." \\
  -H "Content-Type: application/json" \\
  -d '[
    {
      "customer_id": "cus_01JXM5...",
      "meter": "api_calls",
      "value": 1,
      "idempotency_key": "evt_uuid_998811"
    }
  ]'`,
        nodejs: `const axios = require('axios');

axios.post('http://localhost:3002/api/v1/events', [
  {
    customer_id: 'cus_01JXM5...',
    meter: 'api_calls',
    value: 1,
    idempotency_key: 'evt_uuid_998811'
  }
], {
  headers: {
    'Authorization': 'Bearer bs_live_...',
    'Content-Type': 'application/json'
  }
}).then(res => console.log(res.data));`,
        go: `package main

import (
	"bytes"
	"net/http"
)

func main() {
	payload := []byte(\`[{"customer_id":"cus_01JXM5...","meter":"api_calls","value":1,"idempotency_key":"evt_uuid_998811"}]\`)
	req, _ := http.NewRequest("POST", "http://localhost:3002/api/v1/events", bytes.NewBuffer(payload))
	req.Header.Set("Authorization", "Bearer bs_live_...")
	req.Header.Set("Content-Type", "application/json")
	
	client := &http.Client{}
	client.Do(req)
}`,
        python: `import requests

url = "http://localhost:3002/api/v1/events"
headers = {
    "Authorization": "Bearer bs_live_...",
    "Content-Type": "application/json"
}
data = [
    {
        "customer_id": "cus_01JXM5...",
        "meter": "api_calls",
        "value": 1,
        "idempotency_key": "evt_uuid_998811"
    }
]

res = requests.post(url, json=data, headers=headers)
print(res.json())`
      },
      mockResponse: `{
  "status": "success",
  "received": 1
}`
    },
    {
      id: 'create-customer',
      method: 'POST',
      path: '/api/v1/customers',
      name: 'Create Customer',
      description: 'Create a new billing profile for an organization or user. This customer will be bound to subscriptions and usage meters.',
      headers: [
        { name: 'Authorization', type: 'string', req: true, desc: 'Bearer <api_secret_key>' },
        { name: 'Content-Type', type: 'string', req: true, desc: 'application/json' },
      ],
      params: [
        { name: 'name', type: 'string', req: true, desc: 'The customer\'s billing or company name.' },
        { name: 'email', type: 'string', req: true, desc: 'The primary contact email address for sending invoices.' },
        { name: 'currency', type: 'string', req: false, desc: 'Defaults to "usd". The transactional currency for invoicing.' },
        { name: 'metadata', type: 'object', req: false, desc: 'Custom key-value pairs for local filtering.' },
      ],
      responseDesc: [
        { name: 'id', type: 'string', desc: 'The generated unique identifier starting with "cus_".' },
        { name: 'name', type: 'string', desc: 'The billing profile name.' },
        { name: 'email', type: 'string', desc: 'The contact email.' },
        { name: 'created_at', type: 'string', desc: 'ISO 8601 creation timestamp.' },
      ],
      codeSnippets: {
        curl: `curl -X POST http://localhost:3001/api/v1/customers \\
  -H "Authorization: Bearer bs_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "name": "Acme Corporation",
    "email": "billing@acme.com",
    "currency": "usd"
  }'`,
        nodejs: `const axios = require('axios');

axios.post('http://localhost:3001/api/v1/customers', {
  name: 'Acme Corporation',
  email: 'billing@acme.com',
  currency: 'usd'
}, {
  headers: { 'Authorization': 'Bearer bs_live_...' }
}).then(res => console.log(res.data));`,
        go: `package main

import (
	"bytes"
	"net/http"
)

func main() {
	payload := []byte(\`{"name":"Acme Corporation","email":"billing@acme.com","currency":"usd"}\`)
	req, _ := http.NewRequest("POST", "http://localhost:3001/api/v1/customers", bytes.NewBuffer(payload))
	req.Header.Set("Authorization", "Bearer bs_live_...")
	
	client := &http.Client{}
	client.Do(req)
}`,
        python: `import requests

url = "http://localhost:3001/api/v1/customers"
res = requests.post(url, json={
    "name": "Acme Corporation",
    "email": "billing@acme.com",
    "currency": "usd"
}, headers={"Authorization": "Bearer bs_live_..."})
print(res.json())`
      },
      mockResponse: `{
  "id": "cus_01JXM5...",
  "name": "Acme Corporation",
  "email": "billing@acme.com",
  "currency": "usd",
  "created_at": "2026-07-18T01:05:00Z"
}`
    },
    {
      id: 'create-subscription',
      method: 'POST',
      path: '/api/v1/subscriptions',
      name: 'Create Subscription',
      description: 'Start a recurring subscription contract linking a customer to a pricing plan or enterprise custom contract.',
      headers: [
        { name: 'Authorization', type: 'string', req: true, desc: 'Bearer <api_secret_key>' },
        { name: 'Content-Type', type: 'string', req: true, desc: 'application/json' },
      ],
      params: [
        { name: 'customer_id', type: 'string', req: true, desc: 'The ID of the customer who is subscribing.' },
        { name: 'price_id', type: 'string', req: true, desc: 'The price plan ID to subscribe the customer to.' },
        { name: 'quantity', type: 'number', req: false, desc: 'Default is 1. The multiplier for seat-based pricing plans.' },
      ],
      responseDesc: [
        { name: 'id', type: 'string', desc: 'The subscription ID starting with "sub_".' },
        { name: 'status', type: 'string', desc: 'Current status (active, trialing, past_due, canceled).' },
        { name: 'current_period_end', type: 'string', desc: 'Ending date of the current billing interval.' },
      ],
      codeSnippets: {
        curl: `curl -X POST http://localhost:3001/api/v1/subscriptions \\
  -H "Authorization: Bearer bs_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "customer_id": "cus_01JXM5...",
    "price_id": "price_01JXM..."
  }'`,
        nodejs: `const axios = require('axios');

axios.post('http://localhost:3001/api/v1/subscriptions', {
  customer_id: 'cus_01JXM5...',
  price_id: 'price_01JXM...'
}, {
  headers: { 'Authorization': 'Bearer bs_live_...' }
}).then(res => console.log(res.data));`,
        go: `package main

import (
	"bytes"
	"net/http"
)

func main() {
	payload := []byte(\`{"customer_id":"cus_01JXM5...","price_id":"price_01JXM..."}\`)
	req, _ := http.NewRequest("POST", "http://localhost:3001/api/v1/subscriptions", bytes.NewBuffer(payload))
	req.Header.Set("Authorization", "Bearer bs_live_...")
	
	client := &http.Client{}
	client.Do(req)
}`,
        python: `import requests

url = "http://localhost:3001/api/v1/subscriptions"
res = requests.post(url, json={
    "customer_id": "cus_01JXM5...",
    "price_id": "price_01JXM..."
}, headers={"Authorization": "Bearer bs_live_..."})
print(res.json())`
      },
      mockResponse: `{
  "id": "sub_01JXM5...",
  "customer_id": "cus_01JXM5...",
  "status": "active",
  "current_period_start": "2026-07-18T00:00:00Z",
  "current_period_end": "2026-08-18T00:00:00Z"
}`
    },
    {
      id: 'get-invoice',
      method: 'GET',
      path: '/api/v1/invoices/:id',
      name: 'Retrieve Invoice',
      description: 'Retrieve detailed breakdown of a generated invoice, including metered usage breakdown, prorations, and tax details.',
      headers: [
        { name: 'Authorization', type: 'string', req: true, desc: 'Bearer <api_secret_key>' },
      ],
      params: [
        { name: 'id', type: 'string', req: true, desc: 'The unique ID of the invoice starting with "inv_".' },
      ],
      responseDesc: [
        { name: 'id', type: 'string', desc: 'Unique invoice identifier.' },
        { name: 'total', type: 'number', desc: 'Invoice total in minor currency units (cents).' },
        { name: 'status', type: 'string', desc: 'Invoice status (draft, open, paid, void, uncollectible).' },
      ],
      codeSnippets: {
        curl: `curl http://localhost:3001/api/v1/invoices/inv_01JXM5... \\
  -H "Authorization: Bearer bs_live_..."`,
        nodejs: `const axios = require('axios');

axios.get('http://localhost:3001/api/v1/invoices/inv_01JXM5...', {
  headers: { 'Authorization': 'Bearer bs_live_...' }
}).then(res => console.log(res.data));`,
        go: `package main

import (
	"net/http"
)

func main() {
	req, _ := http.NewRequest("GET", "http://localhost:3001/api/v1/invoices/inv_01JXM5...", nil)
	req.Header.Set("Authorization", "Bearer bs_live_...")
	
	client := &http.Client{}
	client.Do(req)
}`,
        python: `import requests

url = "http://localhost:3001/api/v1/invoices/inv_01JXM5..."
res = requests.get(url, headers={"Authorization": "Bearer bs_live_..."})
print(res.json())`
      },
      mockResponse: `{
  "id": "inv_01JXM5...",
  "customer_id": "cus_01JXM5...",
  "subscription_id": "sub_01JXM5...",
  "subtotal": 450000,
  "tax": 36000,
  "total": 486000,
  "currency": "usd",
  "status": "paid",
  "line_items": [
    {
      "description": "API Ingestion Metered Plan (api_calls)",
      "amount": 450000,
      "quantity": 900000
    }
  ]
}`
    }
  ];

  return (
    <div className="min-h-screen bg-brand-app text-text-primary flex flex-col">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 h-16 border-b border-brand-border bg-brand-primary/95 backdrop-blur-md z-40 px-6 flex items-center justify-between">
        <Link to="/"><Logo /></Link>
        <div className="flex items-center gap-4">
          <Link to="/" className="text-sm text-text-secondary hover:text-white transition-colors flex items-center gap-1.5">
            <ArrowLeft size={14} /> Back<span className="hidden sm:inline"> to Marketing</span>
          </Link>
          <Link to="/dashboard" className="bg-brand-elevated border border-brand-border px-3.5 py-1.5 rounded-btn text-xs font-semibold hover:border-text-secondary text-white transition-colors">
            Dashboard
          </Link>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex-1 pt-16 flex flex-col md:flex-row w-full h-[calc(100vh-64px)] overflow-hidden">
        
        {/* Sidebar */}
        <aside className="w-full md:w-80 border-r border-brand-border flex flex-col overflow-y-auto bg-brand-primary">
          <div className="p-4 border-b border-brand-border">
            <span className="text-[10px] font-mono font-bold tracking-wider text-text-muted">API ENDPOINTS</span>
          </div>
          
          {/* Search Input */}
          <div className="p-4 border-b border-brand-border">
            <input 
              type="text" 
              placeholder="Search API endpoints..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-brand-surface border border-brand-border px-3.5 py-2 rounded-input text-xs font-sans text-text-primary placeholder:text-text-muted focus:outline-none focus:border-revenue-green"
            />
          </div>

          <div className="flex-1 p-2 space-y-1">
            {endpoints
              .filter(ep => 
                ep.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                ep.path.toLowerCase().includes(searchQuery.toLowerCase())
              )
              .map((ep) => {
                const isActive = activeEndpoint === ep.id;
                const methodColors = {
                  POST: 'text-revenue-green bg-revenue-green/5 border-revenue-green/20',
                  GET: 'text-analytics-cyan bg-analytics-cyan/5 border-analytics-cyan/20',
                  PUT: 'text-warning-amber bg-warning-amber/5 border-warning-amber/20',
                  DELETE: 'text-error-coral bg-error-coral/5 border-error-coral/20',
                };
                return (
                  <button
                    key={ep.id}
                    onClick={() => setActiveEndpoint(ep.id)}
                    className={`w-full flex items-center justify-between p-3 rounded text-left transition-all ${
                      isActive 
                        ? 'bg-brand-surface border-l-2 border-revenue-green' 
                        : 'hover:bg-brand-surface/40'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold text-white mb-1">{ep.name}</div>
                      <div className="flex items-center gap-2">
                        <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded border ${methodColors[ep.method]}`}>
                          {ep.method}
                        </span>
                        <span className="text-[10px] font-mono text-text-muted truncate">{ep.path}</span>
                      </div>
                    </div>
                    <ChevronRight size={14} className="text-text-muted" />
                  </button>
                );
              })}
          </div>
        </aside>

        {/* Center Panel - Docs */}
        {(() => {
          const ep = endpoints.find(e => e.id === activeEndpoint);
          if (!ep) return null;
          return (
            <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
              
              {/* Documentation Detail */}
              <div className="flex-1 p-6 md:p-8 overflow-y-auto border-r border-brand-border flex flex-col justify-between">
                <div className="flex-1 pb-16">
                  <div className="flex items-center gap-3 mb-4">
                    <span className={`text-xs font-mono font-bold px-2 py-1 rounded border ${
                      ep.method === 'POST' ? 'text-revenue-green bg-revenue-green/5 border-revenue-green/20' : 'text-analytics-cyan bg-analytics-cyan/5 border-analytics-cyan/20'
                    }`}>
                      {ep.method}
                    </span>
                    <span className="font-mono text-sm text-text-secondary">{ep.path}</span>
                  </div>

                  <h1 className="font-heading text-2xl font-bold text-white mb-2">{ep.name}</h1>
                  <p className="text-xs text-text-secondary leading-relaxed mb-6">{ep.description}</p>

                  {/* Headers */}
                  <h3 className="text-xs font-mono font-bold tracking-wider text-text-muted uppercase mb-3 border-b border-brand-border pb-1">Headers</h3>
                  <div className="space-y-4 mb-6">
                    {ep.headers.map((h, i) => (
                      <div key={i} className="flex justify-between items-start gap-4">
                        <div>
                          <span className="font-mono text-xs text-white font-semibold">{h.name}</span>
                          <span className="text-[10px] text-text-muted font-mono ml-2">({h.type})</span>
                          <p className="text-xs text-text-secondary mt-0.5">{h.desc}</p>
                        </div>
                        {h.req && <span className="text-[9px] font-mono bg-error-coral/10 border border-error-coral/20 text-error-coral px-1.5 py-0.5 rounded shrink-0">required</span>}
                      </div>
                    ))}
                  </div>

                  {/* Params */}
                  <h3 className="text-xs font-mono font-bold tracking-wider text-text-muted uppercase mb-3 border-b border-brand-border pb-1">Request Parameters</h3>
                  <div className="space-y-4">
                    {ep.params.map((p, i) => (
                      <div key={i} className="flex justify-between items-start gap-4">
                        <div>
                          <span className="font-mono text-xs text-white font-semibold">{p.name}</span>
                          <span className="text-[10px] text-text-muted font-mono ml-2">({p.type})</span>
                          <p className="text-xs text-text-secondary mt-0.5">{p.desc}</p>
                        </div>
                        {p.req ? (
                          <span className="text-[9px] font-mono bg-error-coral/10 border border-error-coral/20 text-error-coral px-1.5 py-0.5 rounded shrink-0">required</span>
                        ) : (
                          <span className="text-[9px] font-mono bg-brand-border border border-brand-border text-text-muted px-1.5 py-0.5 rounded shrink-0">optional</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
                <Footer />
              </div>

              {/* Right Panel - Code & Response */}
              <div className="w-full md:w-[480px] bg-brand-app flex flex-col overflow-y-auto border-t md:border-t-0 md:border-l border-brand-border">
                {/* Code Selector */}
                <div className="flex border-b border-brand-border bg-brand-primary p-1">
                  {(['curl', 'nodejs', 'go', 'python'] as const).map((lang) => (
                    <button
                      key={lang}
                      onClick={() => setActiveLanguage(lang)}
                      className={`flex-1 text-center py-2 text-xs font-mono rounded transition-colors ${
                        activeLanguage === lang 
                          ? 'bg-brand-surface text-white font-semibold' 
                          : 'text-text-muted hover:text-text-secondary'
                      }`}
                    >
                      {lang === 'nodejs' ? 'Node.js' : lang === 'go' ? 'Go' : lang === 'python' ? 'Python' : 'cURL'}
                    </button>
                  ))}
                </div>

                {/* Code Block */}
                <div className="relative p-4 font-mono text-[11px] text-text-secondary bg-brand-surface/40 leading-relaxed border-b border-brand-border">
                  <button
                    onClick={() => copyToClipboard(ep.codeSnippets[activeLanguage], 'code')}
                    className="absolute top-3 right-3 text-text-muted hover:text-white transition-colors"
                  >
                    {copiedId === 'code' ? <Check size={14} className="text-revenue-green" /> : <Copy size={14} />}
                  </button>
                  <pre className="whitespace-pre overflow-x-auto">{ep.codeSnippets[activeLanguage]}</pre>
                </div>

                {/* Mock Response */}
                <div className="p-4 flex-1 flex flex-col">
                  <span className="text-[10px] font-mono font-bold tracking-wider text-text-muted uppercase mb-3 block">Response Payload (200 OK)</span>
                  <div className="relative font-mono text-[11px] text-text-secondary bg-brand-app border border-brand-border rounded p-4 overflow-x-auto">
                    <button
                      onClick={() => copyToClipboard(ep.mockResponse, 'resp')}
                      className="absolute top-3 right-3 text-text-muted hover:text-white transition-colors"
                    >
                      {copiedId === 'resp' ? <Check size={14} className="text-revenue-green" /> : <Copy size={14} />}
                    </button>
                    <pre className="whitespace-pre">{ep.mockResponse}</pre>
                  </div>
                </div>

              </div>

            </div>
          );
        })()}

      </div>
    </div>
  );
}
