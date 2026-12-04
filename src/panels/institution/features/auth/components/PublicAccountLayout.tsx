import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import BrandLogo from '../../../../../shared/components/BrandLogo';

export default function PublicAccountLayout({ title, subtitle, children, wide = false }: {
  title: string;
  subtitle: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="min-h-screen bg-app text-charcoal-950">
      <header className="border-b border-warm-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <Link to="/" aria-label="AURVED home" className="inline-flex items-center gap-2 font-semibold tracking-wide">
            <BrandLogo size={40} decorative />
            AURVED
          </Link>
          <nav className="flex items-center gap-2 text-sm" aria-label="Account">
            <Link to="/auth/login" className="btn-ghost">Log in</Link>
            <Link to="/auth/signup" className="btn-secondary">Sign up</Link>
          </nav>
        </div>
      </header>
      <main className={`mx-auto px-4 py-8 sm:px-8 sm:py-12 ${wide ? 'max-w-5xl' : 'max-w-xl'}`}>
        <section className="rounded-2xl border border-warm-200 bg-white p-5 shadow-sm sm:p-8">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
          <p className="mb-6 mt-2 text-charcoal-600">{subtitle}</p>
          {children}
        </section>
      </main>
    </div>
  );
}
