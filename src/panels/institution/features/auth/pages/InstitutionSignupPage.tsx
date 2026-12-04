import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { submitOnboarding } from '../../../../../core/api/onboardingStore';
import { saveSampleDocuments } from '../../../../../core/api/sampleDocuments';
import type { OnboardingRecord } from '../../../../../core/api/onboardingStore';
import { authorityCatalogue } from '../../../../../core/platform/academics';
import { blockedPlanBundles, planReleaseProblem } from '../../../../../core/onboarding/customerPlan';
import { PLATFORM_CONFIG_KEY } from '../../../../../core/platform/featureRollout';
import { featureConfigStore, orgStore } from '../../../../../core/api/stores';
import { useStore } from '../../../../../core/api/persistedStore';
import Button from '../../../../../shared/ui/Button';
import { Alert } from '../../../../../shared/ui/Feedback';
import { SelectField, TextField } from '../../../../../shared/ui/Field';
import PlanBuilder from '../../../../../shared/plans/PlanBuilder';
import { CUSTOMER_TYPES } from '../../../../../shared/plans/catalogue';
import type { CustomerType } from '../../../../../shared/plans/catalogue';
import PublicAccountLayout from '../components/PublicAccountLayout';
import ApplicationSummary from '../components/ApplicationSummary';

type Role = 'owner' | 'staff' | 'student';
const roles: Array<{ value: Role; label: string }> = [
  { value: 'owner', label: 'Institution owner or representative' },
  { value: 'staff', label: 'Staff member' },
  { value: 'student', label: 'Student' },
];
const cycles = [{ value: 'monthly', label: 'Monthly' }, { value: 'annual', label: 'Annual' }];

export default function InstitutionSignupPage() {
  const { institutions } = useStore(orgStore);
  const releases = useStore(featureConfigStore)[PLATFORM_CONFIG_KEY]?.releases ?? {};
  const [role, setRole] = useState<Role>('owner');
  const [type, setType] = useState<CustomerType>('school');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [target, setTarget] = useState('');
  const [selection, setSelection] = useState<string[]>([]);
  const [cycle, setCycle] = useState<'monthly' | 'annual'>('monthly');
  const [identifier, setIdentifier] = useState('');
  const [documents, setDocuments] = useState<File[]>([]);
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [registrationNo, setRegistrationNo] = useState('');
  const [authorityId, setAuthorityId] = useState('');
  const catalogue = useStore(authorityCatalogue);
  const authorities = catalogue.filter((item) => item.status === 'verified' && (
    type === 'school' ? /board|curriculum|qualification/i.test(item.kind) :
    type === 'university' || type === 'college' ? /university|college|statutory|campus/i.test(item.kind) : /qualification|statutory|provider/i.test(item.kind)
  ));
  const [saving, setSaving] = useState(false);
  const [documentError, setDocumentError] = useState('');
  const [submitted, setSubmitted] = useState<OnboardingRecord | null>(null);
  const [attempted, setAttempted] = useState(false);
  const fileId = useId();
  const owner = role === 'owner';
  const invalidName = attempted && !name.trim();
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && (role !== 'staff' || email.trim().toLowerCase().endsWith('.demo'));
  const invalidEmail = attempted && !emailValid;
  const invalidTarget = attempted && !target.trim();
  const missingPlan = attempted && owner && selection.length === 0;
  const missingDocument = attempted && owner && documents.length === 0;

  async function submit() {
    if (saving) return;
    setAttempted(true);
    if (!name.trim() || !emailValid || !target.trim()) return;
    const contact = { name: name.trim(), email: email.trim() };
    if (role === 'owner') {
      if (!selection.length || !documents.length) return;
      const blocked = planReleaseProblem(type, selection, releases, []);
      if (blocked) { setDocumentError(blocked); return; }
      setSaving(true);
      setDocumentError('');
      try {
        const sampleDocuments = await saveSampleDocuments(documents);
        const authority = authorities.find((item) => item.id === authorityId);
        setSubmitted(submitOnboarding({
          ...(authority ? { authority: { id: authority.id, canonical: authority.canonical, jurisdiction: authority.jurisdiction, source: authority.source } } : {}),
          ...contact, role, institutionName: target.trim(), type, features: selection, cycle,
          documents: sampleDocuments.map((file) => file.name), sampleDocuments,
          city: city.trim(), country: country.trim(), registrationNo: registrationNo.trim(),
        }));
      } catch (error) {
        setDocumentError(error instanceof Error ? error.message : 'The browser could not save the sample files.');
      } finally {
        setSaving(false);
      }
    } else {
      if (!identifier.trim() || !institutions.some((item) => item.id === target && item.status === 'active')) return;
      setSubmitted(submitOnboarding({ ...contact, role, instId: target, identifier: identifier.trim() }));
    }
  }

  if (submitted) {
    const application = submitted.role === 'owner' ? submitted : null;
    const institution = submitted.role === 'owner' ? submitted.institutionName : institutions.find((item) => item.id === submitted.instId)?.name;
    return (
      <PublicAccountLayout title={application ? 'Application recorded' : 'Access request recorded'} subtitle={institution ?? 'Institution request'}>
        <Alert tone="success" title="Saved in this browser">
          {application ? 'Your application is awaiting AURVED verification.' : 'An authorized institution administrator can review this request in Tasks and approvals.'}
        </Alert>
        <dl className="mt-5 space-y-3 text-sm">
          <div><dt className="font-semibold">Reference</dt><dd className="break-all">{submitted.id}</dd></div>
          {application && <ApplicationSummary application={application} />}
        </dl>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link to={`/auth/request-status?reference=${submitted.id}`} className="btn-primary">Track request</Link>
          <Link to="/auth/login" className="btn-secondary">Back to login</Link>
        </div>
      </PublicAccountLayout>
    );
  }

  return (
    <PublicAccountLayout title="Sign up for AURVED" subtitle="Apply for an institution workspace or request access to one." wide={owner}>
      <form noValidate className="space-y-6" onSubmit={(event) => { event.preventDefault(); submit(); }}>
        <Alert tone="info">Demo form. Use sample contact details and sample files.</Alert>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField label="How are you joining?" value={role} options={roles}
            onChange={(value) => { setRole(value as Role); setTarget(''); setIdentifier(''); setAttempted(false); }} />
          {owner ? (
            <SelectField label="Institution type" value={type} options={CUSTOMER_TYPES}
              onChange={(value) => { setType(value as CustomerType); setSelection([]); setAuthorityId(''); }} />
          ) : (
            <SelectField label="Institution" required value={target} onChange={setTarget} placeholder="Choose an institution"
              options={institutions.filter((inst) => inst.status === 'active').map((inst) => ({ value: inst.id, label: inst.name }))}
              error={invalidTarget ? 'Choose the institution you want to join.' : undefined} />
          )}
          <TextField label="Full name" required value={name} onChange={setName} error={invalidName ? 'Enter a full name.' : undefined} />
          <TextField label="Email" type="email" required value={email} onChange={setEmail} hint={role === 'staff' ? 'Use the demo email on your staff record.' : undefined}
            error={invalidEmail ? (role === 'staff' ? 'Enter the staff record email ending in .demo.' : 'Enter a valid email address.') : undefined} />
          {!owner && <TextField label={role === 'staff' ? 'Staff ID' : 'Student or enrolment ID'} required value={identifier} onChange={setIdentifier}
            error={attempted && !identifier.trim() ? 'Enter the ID issued by your institution.' : undefined} />}
          {owner && <TextField label="Institution name" required value={target} onChange={setTarget}
            error={invalidTarget ? 'Enter the institution name.' : undefined} />}
          {owner && <>
            <TextField label="City" value={city} onChange={setCity} />
            <TextField label="Country" value={country} onChange={setCountry} />
            <TextField label="Institution registration number" value={registrationNo} onChange={setRegistrationNo} />
            {authorities.length > 0 && <SelectField label="Verified academic authority" value={authorityId} onChange={setAuthorityId}
              placeholder="Select if applicable" options={authorities.map((item) => ({ value: item.id, label: `${item.canonical} · ${item.jurisdiction}` }))} />}
          </>}
        </div>
        {owner && (
          <>
            <div className="border-t border-warm-200 pt-5">
              <PlanBuilder type={type} selection={selection} onChange={setSelection} unavailable={blockedPlanBundles(type, releases, []).map((item) => item.id)} />
              {missingPlan && <p role="alert" className="mt-2 text-sm text-danger-700">Choose at least one feature.</p>}
            </div>
            <SelectField label="Billing preference" options={cycles} value={cycle} onChange={(value) => setCycle(value === 'annual' ? 'annual' : 'monthly')} />
            <div>
              <label htmlFor={fileId} className="mb-2 block font-medium">Sample verification documents</label>
              <input id={fileId} type="file" multiple accept=".pdf,.jpg,.jpeg,.png" className="input" aria-required="true"
                aria-describedby={missingDocument ? `${fileId}-error` : undefined} aria-invalid={missingDocument || undefined}
                onChange={(event) => { setDocumentError(''); setDocuments(Array.from(event.currentTarget.files ?? [])); }} />
              {documents.length > 0 && <p className="mt-2 text-sm text-charcoal-700">{documents.map((file) => file.name).join(', ')}</p>}
              {documentError && <Alert className="mt-2" tone="danger">{documentError}</Alert>}
              {missingDocument && <p id={`${fileId}-error`} className="mt-2 text-sm text-danger-700">Attach a sample verification document.</p>}
            </div>
          </>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link to="/auth/login" className="text-sm font-semibold text-primary-700 underline">Already have access? Log in</Link>
          <Button variant="primary" type="submit" loading={saving}>{owner ? 'Submit demo application' : 'Submit demo access request'}</Button>
        </div>
      </form>
    </PublicAccountLayout>
  );
}
