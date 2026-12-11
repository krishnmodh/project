import { useEffect, useState, useCallback } from 'react';
import {
  Gem,
  Download,
  Send,
  RefreshCw,
  ShieldCheck,
  BarChart3,
  Layers,
  Check,
  Repeat,
  Radio,
} from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

function getOrCreateVisitorId() {
  const existing = localStorage.getItem('aurum_visitor_id');
  if (existing) return existing;
  const id = `vis-${crypto.randomUUID().slice(0, 8)}`;
  localStorage.setItem('aurum_visitor_id', id);
  return id;
}

const PAGES = [
  { id: 'home', label: 'Home', eventType: 'homepage_visit', points: 5 },
  { id: 'product', label: 'Product', eventType: 'product_visit', points: 10 },
  { id: 'pricing', label: 'Pricing', eventType: 'pricing_visit', points: 20 },
  { id: 'about', label: 'About', eventType: null, points: 0 },
  { id: 'contact', label: 'Contact', eventType: null, points: 0 },
];

export default function App() {
  const [visitorId] = useState(getOrCreateVisitorId);
  const [companies, setCompanies] = useState([]);
  const [selectedCompanyId, setSelectedCompanyId] = useState('');
  const [activePage, setActivePage] = useState('home');
  const [logs, setLogs] = useState([]);
  const [lastEventPayload, setLastEventPayload] = useState(null);
  const [contactForm, setContactForm] = useState({ name: '', email: '', message: '' });
  const [contactSubmitted, setContactSubmitted] = useState(false);
  const [telemetryError, setTelemetryError] = useState('');

  const loadCompanies = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/activities/demo-companies`);
      const json = await res.json();
      if (res.ok && json.data?.companies) {
        setCompanies(json.data.companies);
        setSelectedCompanyId((prev) => prev || json.data.companies[0]?._id || '');
      }
    } catch {
      setTelemetryError('Could not reach MarketPulse backend on port 5000.');
    }
  }, []);

  useEffect(() => {
    loadCompanies();
  }, [loadCompanies]);

  const sendActivity = useCallback(
    async (eventType, { pageTitle, metadata = {}, overrideEventId } = {}) => {
      if (!eventType) return;
      setTelemetryError('');
      const eventId = overrideEventId || `evt-${crypto.randomUUID()}`;
      const payload = {
        eventId,
        eventType,
        visitorId,
        companyId: selectedCompanyId || null,
        pageUrl: `${window.location.origin}/#${activePage}`,
        pageTitle: pageTitle || `AurumERP — ${activePage}`,
        metadata,
      };
      setLastEventPayload(payload);

      try {
        const res = await fetch(`${API_BASE}/activities`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.message || 'Tracking failed');
        }
        const { duplicate, scoring } = json.data;
        setLogs((prev) => [
          {
            id: `${eventId}-${Date.now()}`,
            eventType,
            duplicate,
            scoring,
            time: new Date().toLocaleTimeString(),
          },
          ...prev.slice(0, 14),
        ]);
        if (!duplicate) {
          loadCompanies();
        }
      } catch (err) {
        setTelemetryError(err.message);
      }
    },
    [visitorId, selectedCompanyId, activePage, loadCompanies]
  );

  const navigateTo = (page) => {
    setActivePage(page.id);
    if (page.eventType) {
      sendActivity(page.eventType, { pageTitle: `AurumERP — ${page.label}` });
    }
  };

  const handleBrochureDownload = () => {
    sendActivity('brochure_download', {
      pageTitle: 'AurumERP 2026 Enterprise Brochure PDF',
      metadata: { asset: 'AurumERP-Brochure-2026.pdf' },
    });
  };

  const handleRepeatedVisit = () => {
    sendActivity('repeated_visit', {
      pageTitle: 'Returning Session Triggered',
      metadata: { source: 'demo-simulator' },
    });
  };

  const handleReplayDuplicate = () => {
    if (!lastEventPayload) return;
    sendActivity(lastEventPayload.eventType, {
      pageTitle: lastEventPayload.pageTitle,
      metadata: lastEventPayload.metadata,
      overrideEventId: lastEventPayload.eventId,
    });
  };

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    await sendActivity('contact_form_submission', {
      pageTitle: 'AurumERP Demo Request Form',
      metadata: {
        name: contactForm.name,
        email: contactForm.email,
      },
    });
    setContactSubmitted(true);
    setContactForm({ name: '', email: '', message: '' });
  };

  const selectedCompany = companies.find((c) => c._id === selectedCompanyId);

  return (
    <div className="min-h-screen bg-stone-50 text-slate-900">
      {/* MarketPulse Visitor Simulator Bar */}
      <div className="border-b border-amber-300 bg-slate-900 px-4 py-2.5 text-xs text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Radio className="h-4 w-4 text-amber-400" aria-hidden="true" />
            <span className="font-semibold text-amber-300">MarketPulse Tracking Simulator</span>
            <span className="hidden text-slate-400 sm:inline">| Visitor: {visitorId}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="sim-company" className="text-slate-300">
              Simulate Visitor Company:
            </label>
            <select
              id="sim-company"
              value={selectedCompanyId}
              onChange={(e) => setSelectedCompanyId(e.target.value)}
              className="rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-white"
            >
              <option value="">Anonymous Visitor (no company)</option>
              {companies.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name} — {c.intentScore}/100 ({c.intentLevel})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={loadCompanies}
              title="Refresh companies"
              className="rounded border border-slate-700 bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Site Header */}
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-600 text-white">
              <Gem className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="text-lg font-bold tracking-tight text-slate-900">AurumERP</div>
              <div className="text-[11px] text-slate-500">Demonstration B2B Business Website</div>
            </div>
          </div>

          <nav aria-label="Demo site navigation" className="flex flex-wrap items-center gap-1">
            {PAGES.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-current={activePage === p.id ? 'page' : undefined}
                onClick={() => navigateTo(p)}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition ${
                  activePage === p.id
                    ? 'bg-amber-600 text-white'
                    : 'text-slate-700 hover:bg-stone-100'
                }`}
              >
                {p.label}
                {p.points > 0 ? (
                  <span className="ml-1 text-[11px] opacity-80">(+{p.points})</span>
                ) : null}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* Main Content + Telemetry Sidebar */}
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-8 lg:grid-cols-3">
        <main className="lg:col-span-2">
          {activePage === 'home' && (
            <section className="space-y-6 rounded-2xl border border-stone-200 bg-white p-8 shadow-xs">
              <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                Built for Modern Jewellery & Manufacturing Enterprises
              </span>
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
                Unify Hallmarking, Multi-Store Inventory, and GST Billing in One ERP
              </h1>
              <p className="text-base text-slate-600">
                AurumERP powers 450+ B2B showrooms and workshops with live bullion valuation, RFID
                stock audits, and automated supply-chain replenishment.
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => navigateTo(PAGES[2])}
                  className="min-h-11 rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-700"
                >
                  Explore Pricing (+20)
                </button>
                <button
                  type="button"
                  onClick={handleBrochureDownload}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-stone-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-stone-50"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Download Brochure (+15)</span>
                </button>
                <button
                  type="button"
                  onClick={handleRepeatedVisit}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-stone-300 bg-stone-50 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-stone-100"
                >
                  <Repeat className="h-4 w-4" aria-hidden="true" />
                  <span>Simulate Return Visit (+10)</span>
                </button>
              </div>
            </section>
          )}

          {activePage === 'product' && (
            <section className="space-y-6 rounded-2xl border border-stone-200 bg-white p-8 shadow-xs">
              <h1 className="text-2xl font-bold text-slate-900">AurumERP Product Suite</h1>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                {[
                  {
                    icon: Layers,
                    title: 'Karat & Weight Ledger',
                    desc: 'Track fine gold, diamond carats, and karigar job-work with zero shrinkage.',
                  },
                  {
                    icon: BarChart3,
                    title: 'Multi-Branch POS',
                    desc: 'Live metal rate syncing and instant invoicing across every showroom.',
                  },
                  {
                    icon: ShieldCheck,
                    title: 'HUID Compliance',
                    desc: 'Automated BIS hallmarking traceability and audit-ready GST exports.',
                  },
                ].map(({ icon: Icon, title, desc }) => (
                  <div key={title} className="rounded-xl border border-stone-200 p-4">
                    <Icon className="h-6 w-6 text-amber-600" aria-hidden="true" />
                    <h2 className="mt-3 text-sm font-bold text-slate-900">{title}</h2>
                    <p className="mt-1 text-xs text-slate-600">{desc}</p>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={handleBrochureDownload}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-700"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download Technical Brochure PDF (+15)</span>
              </button>
            </section>
          )}

          {activePage === 'pricing' && (
            <section className="space-y-6 rounded-2xl border border-stone-200 bg-white p-8 shadow-xs">
              <h1 className="text-2xl font-bold text-slate-900">Transparent B2B Pricing</h1>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {[
                  {
                    name: 'Growth Showroom',
                    price: '$299/mo',
                    features: ['Up to 3 branches', 'RFID & HUID inventory', 'GST e-invoicing'],
                  },
                  {
                    name: 'Enterprise Chain',
                    price: '$799/mo',
                    features: ['Unlimited branches', 'Custom ERP API & SSO', 'Dedicated CSM'],
                  },
                ].map((tier) => (
                  <div key={tier.name} className="rounded-xl border border-stone-200 p-5">
                    <div className="text-sm font-semibold text-amber-700">{tier.name}</div>
                    <div className="mt-1 text-2xl font-extrabold text-slate-900">{tier.price}</div>
                    <ul className="mt-4 space-y-2 text-xs text-slate-600">
                      {tier.features.map((f) => (
                        <li key={f} className="flex items-center gap-2">
                          <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                          {f}
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      onClick={() => navigateTo(PAGES[4])}
                      className="mt-5 min-h-10 w-full rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      Request Enterprise Quote
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activePage === 'about' && (
            <section className="space-y-4 rounded-2xl border border-stone-200 bg-white p-8 shadow-xs">
              <h1 className="text-2xl font-bold text-slate-900">About AurumERP</h1>
              <p className="text-sm text-slate-600">
                AurumERP is a demonstration B2B SaaS website wired directly to the MarketPulse
                Activity Tracking API (<code>POST /api/activities</code>). Use the top simulator
                bar to impersonate any prospect company in MarketPulse and watch its buying intent
                score and real-time notifications update instantly.
              </p>
            </section>
          )}

          {activePage === 'contact' && (
            <section className="space-y-5 rounded-2xl border border-stone-200 bg-white p-8 shadow-xs">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Book a Live ERP Demo</h1>
                <p className="text-sm text-slate-600">
                  Submitting this form sends a <code>contact_form_submission</code> (+30 pts) event.
                </p>
              </div>

              {contactSubmitted ? (
                <div
                  role="status"
                  className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
                >
                  Thank you! Your demo request has been tracked in MarketPulse (+30 intent points).
                </div>
              ) : null}

              <form onSubmit={handleContactSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="demo-name" className="mb-1 block text-sm font-medium text-slate-700">
                      Your name *
                    </label>
                    <input
                      id="demo-name"
                      required
                      value={contactForm.name}
                      onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                      className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="demo-email" className="mb-1 block text-sm font-medium text-slate-700">
                      Business email *
                    </label>
                    <input
                      id="demo-email"
                      type="email"
                      required
                      value={contactForm.email}
                      onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                      className="min-h-11 w-full rounded-lg border border-slate-300 px-3 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="demo-msg" className="mb-1 block text-sm font-medium text-slate-700">
                    Requirements
                  </label>
                  <textarea
                    id="demo-msg"
                    rows={3}
                    value={contactForm.message}
                    onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 p-3 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-amber-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-amber-700"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  <span>Submit Demo Request (+30)</span>
                </button>
              </form>
            </section>
          )}
        </main>

        {/* Live Telemetry Inspector */}
        <aside className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5 shadow-xs">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Live MarketPulse Telemetry</h2>
            <p className="text-xs text-slate-500">
              {selectedCompany ? (
                <>
                  Active account: <strong className="text-slate-900">{selectedCompany.name}</strong>{' '}
                  — Score: <strong>{selectedCompany.intentScore}/100</strong> ({selectedCompany.intentLevel})
                </>
              ) : (
                'Select a company in the top bar to score events.'
              )}
            </p>
          </div>

          {telemetryError ? (
            <div role="alert" className="rounded-lg bg-rose-50 p-2.5 text-xs text-rose-700">
              {telemetryError}
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => sendActivity('homepage_visit', { pageTitle: 'Manual Home Visit' })}
              className="rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-medium hover:bg-stone-50"
            >
              +5 Home
            </button>
            <button
              type="button"
              onClick={() => sendActivity('product_visit', { pageTitle: 'Manual Product Visit' })}
              className="rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-medium hover:bg-stone-50"
            >
              +10 Product
            </button>
            <button
              type="button"
              onClick={() => sendActivity('pricing_visit', { pageTitle: 'Manual Pricing Visit' })}
              className="rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-medium hover:bg-stone-50"
            >
              +20 Pricing
            </button>
            <button
              type="button"
              disabled={!lastEventPayload}
              onClick={handleReplayDuplicate}
              className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 disabled:opacity-40"
            >
              Replay Last EventId
            </button>
          </div>

          <div className="border-t border-stone-100 pt-3">
            <div className="mb-2 text-xs font-semibold text-slate-500 uppercase">Event Log</div>
            {logs.length === 0 ? (
              <p className="text-xs text-slate-400">
                Click any navigation tab, download brochure, or submit the contact form to emit
                tracked events.
              </p>
            ) : (
              <ul className="space-y-2">
                {logs.map((log) => (
                  <li key={log.id} className="rounded-lg border border-stone-100 bg-stone-50 p-2.5 text-xs">
                    <div className="flex items-center justify-between font-semibold text-slate-800">
                      <span>{log.eventType}</span>
                      <span className="text-[11px] font-normal text-slate-500">{log.time}</span>
                    </div>
                    {log.duplicate ? (
                      <div className="mt-1 font-medium text-amber-700">
                        Duplicate eventId ignored (0 pts added)
                      </div>
                    ) : log.scoring ? (
                      <div className="mt-1 text-slate-600">
                        Score: {log.scoring.previousScore} →{' '}
                        <strong className="text-slate-900">{log.scoring.newScore}/100</strong> (
                        {log.scoring.newLevel})
                        {log.scoring.crossedHighIntent ? (
                          <span className="ml-1 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                            HIGH INTENT ALERT SENT
                          </span>
                        ) : null}
                      </div>
                    ) : (
                      <div className="mt-1 text-slate-500">Stored as anonymous visitor</div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
