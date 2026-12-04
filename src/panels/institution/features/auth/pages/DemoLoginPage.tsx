import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { learnerSession } from '../../../../../core/api/onboardingStore';
import { accessStore, orgStore, prefsStore } from '../../../../../core/api/stores';
import { useStore } from '../../../../../core/api/persistedStore';
import type { Persona } from '../../../../../core/access/engine';
import { reachableContexts } from '../../../../../core/context/paths';
import Button from '../../../../../shared/ui/Button';
import { SelectField, TextField } from '../../../../../shared/ui/Field';
import { Alert } from '../../../../../shared/ui/Feedback';
import PublicAccountLayout from '../components/PublicAccountLayout';

const DEMO_CODE = 'aurved-demo';

export default function DemoLoginPage() {
  const navigate = useNavigate();
  const { personas } = useStore(accessStore);
  const { organizations, institutions } = useStore(orgStore);
  const [account, setAccount] = useState('');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [verified, setVerified] = useState<Persona | null>(null);
  const [workspace, setWorkspace] = useState('');

  function enter(person: Persona, target: string) {
    learnerSession.set(null);
    prefsStore.set((previous) => ({ ...previous, personaId: person.id }));
    navigate(target);
  }

  function signIn() {
    const person = personas.find((candidate) => !candidate.onboardingApplicationId && candidate.email.toLowerCase() === email.trim().toLowerCase() && candidate.email.endsWith('.demo'));
    if (!person?.memberships.length || code !== DEMO_CODE) {
      setError('Use a listed demo account and its demo access code.');
      return;
    }
    setError('');
    const places = reachableContexts(person, organizations, institutions);
    if (places.organizations.length + places.institutions.length > 1) {
      setVerified(person);
    } else {
      enter(person, '/workspace');
    }
  }

  if (verified) {
    const places = reachableContexts(verified, organizations, institutions);
    const options = [
      ...places.organizations.map((org) => ({ value: `/org/${org.id}`, label: org.name })),
      ...places.institutions.map((inst) => ({ value: `/inst/${inst.id}`, label: inst.name })),
    ];
    return (
      <PublicAccountLayout title="Choose a workspace" subtitle={verified.name}>
        <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); if (options.some((option) => option.value === workspace)) enter(verified, workspace); }}>
          <SelectField label="Workspace" placeholder="Select a workspace" value={workspace} onChange={setWorkspace} options={options} />
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => { setVerified(null); setWorkspace(''); }}>Back</Button>
            <Button type="submit" variant="primary" disabled={!workspace}>Open workspace</Button>
          </div>
        </form>
      </PublicAccountLayout>
    );
  }

  return (
    <PublicAccountLayout title="Log in to AURVED" subtitle="Open your education workspace.">
      <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); signIn(); }}>
        <div className="rounded-xl bg-warm-50 p-4">
          <SelectField label="Choose a demo account" placeholder="Select a sample role" value={account}
            options={personas.filter((person) => !person.onboardingApplicationId && person.email.endsWith('.demo') && person.memberships.length > 0)
              .map((person) => ({ value: person.id, label: `${person.title} · ${person.name}` }))}
            onChange={(id) => {
              setAccount(id);
              setEmail(personas.find((person) => person.id === id)?.email ?? '');
              setCode(id ? DEMO_CODE : '');
              setError('');
            }} />
        </div>
        <TextField label="Email" type="email" required value={email} onChange={setEmail} />
        <TextField label="Demo access code" type="password" required value={code} onChange={setCode} />
        {error && <Alert tone="danger">{error}</Alert>}
        <Button type="submit" variant="primary" className="w-full">Log in</Button>
      </form>
      <p className="mt-5 text-center text-sm text-charcoal-700">New to AURVED? <Link className="font-semibold text-primary-700 underline" to="/auth/signup">Sign up</Link><span className="mx-2" aria-hidden="true">·</span><Link className="font-semibold text-primary-700 underline" to="/auth/request-status">Track a request</Link></p>
    </PublicAccountLayout>
  );
}
