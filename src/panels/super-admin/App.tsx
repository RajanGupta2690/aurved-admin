import { useState } from 'react';
import { Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { Activity, BookOpen, Building2, ClipboardCheck, Headset, Layers, ListChecks, LogOut, Package, ShieldCheck } from 'lucide-react';
import BrandLogo from '../../shared/components/BrandLogo';
import Button from '../../shared/ui/Button';
import { cn } from '../../shared/ui/cn';
import ApplicationsPage from './ApplicationsPage';
import ApplicationPage from './ApplicationPage';

import AcademicsPage from './AcademicsPage';
import CustomersPage from './CustomersPage';
import CustomerPage from './CustomerPage';
import PackagesPage from './PackagesPage';
import FeatureCataloguePage from './FeatureCataloguePage';
import { AuditPage, SupportPage, UsagePage } from './OperationsPages';

const sections = [
  { to: '/applications', icon: ClipboardCheck, label: 'Applications' },
  { to: '/institutions', icon: Building2, label: 'Institutions' },
  { to: '/packages', icon: Package, label: 'Packages' },
  { to: '/features', icon: Layers, label: 'Features' },
  { to: '/academics', icon: BookOpen, label: 'Academics' },
  { to: '/usage', icon: Activity, label: 'Usage' },
  { to: '/support', icon: Headset, label: 'Support' },
  { to: '/audit', icon: ListChecks, label: 'Audit' },
];

const SESSION = 'aurved.demo.super-admin';
const portal = import.meta.env.BASE_URL;

export default function App() {
  const [entered, setEntered] = useState(() => sessionStorage.getItem(SESSION) === 'reviewer');

  function toggle(allowed: boolean) {
    if (allowed) sessionStorage.setItem(SESSION, 'reviewer');
    else sessionStorage.removeItem(SESSION);
    setEntered(allowed);
  }

  return (
    <div className="min-h-screen bg-[#f5f5ee] text-charcoal-950">
      <header className="border-b border-[#365447] bg-[#233d33] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <span className="rounded-lg bg-white p-1"><BrandLogo size={34} decorative /></span>
            <div>
              <p className="text-xs font-medium tracking-widest text-[#cfddd3]">AURVED</p>
              <p className="text-base font-semibold">Super Admin</p>
            </div>
          </div>
          {entered && <div className="flex items-center gap-3">
            <span className="hidden text-sm text-[#cfddd3] sm:inline">Demo reviewer</span>
            <Button variant="ghost" className="!text-white hover:!bg-white/10" icon={<LogOut size={16} aria-hidden="true" />} onClick={() => toggle(false)}>Exit demo</Button>
          </div>}
        </div>
      </header>

      {entered ? <>
        <nav aria-label="Super Admin" className="border-b border-[#d7dfd5] bg-white">
          <div className="mx-auto flex max-w-7xl flex-wrap gap-x-1 px-4 sm:px-8">
            {sections.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} className={({ isActive }) => cn(
                'flex items-center gap-2 border-b-2 px-3 py-3 text-sm font-semibold',
                isActive ? 'border-[#365447] text-[#233d33]' : 'border-transparent text-charcoal-600 hover:bg-warm-50',
              )}><Icon size={17} aria-hidden="true" />{label}</NavLink>
            ))}
          </div>
        </nav>
        <main id="main-content" className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-10">
          <Routes>
            <Route path="/applications" element={<ApplicationsPage />} />
            <Route path="/institutions" element={<CustomersPage />} />
            <Route path="/institutions/:id" element={<CustomerPage />} />
            <Route path="/packages" element={<PackagesPage />} />
            <Route path="/features" element={<FeatureCataloguePage />} />
            <Route path="/academics" element={<AcademicsPage />} />
            <Route path="/usage" element={<UsagePage />} />
            <Route path="/support" element={<SupportPage />} />
            <Route path="/audit" element={<AuditPage />} />
            <Route path="/applications/:id" element={<ApplicationPage />} />
            <Route path="*" element={<Navigate to="/applications" replace />} />
          </Routes>
        </main>
      </> : (
        <main className="mx-auto max-w-xl px-4 py-12 sm:py-20">
          <section className="rounded-2xl border border-[#d7dfd5] bg-white p-6 shadow-sm sm:p-9">
            <div className="mb-5 inline-flex rounded-xl bg-[#edf2e9] p-3 text-[#365447]"><ShieldCheck size={24} aria-hidden="true" /></div>
            <h1 className="text-3xl font-semibold tracking-tight">Institution verification</h1>
            <p className="mt-3 text-sm leading-6 text-charcoal-700">Review applications and activate institution workspaces. This demo shares sample records with the Institution Panel in this browser.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button variant="primary" onClick={() => toggle(true)}>Open demo console</Button>
              <a className="btn-secondary" href={portal}>Institution Panel</a>
            </div>
          </section>
        </main>
      )}
    </div>
  );
}
