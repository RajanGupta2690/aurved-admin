import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download } from 'lucide-react';
import { activateWorkspace, changeWorkspacePlan, decidePlanRequest, reviewApplication } from '../../core/api/applicationWorkflow';
import { featurePlanRequests, planRequest } from '../../core/api/featurePlanRequests';
import { onboardingStore } from '../../core/api/onboardingStore';
import type { InstitutionApplication } from '../../core/api/onboardingStore';
import { useStore } from '../../core/api/persistedStore';
import { readSampleDocument } from '../../core/api/sampleDocuments';
import { orgStore } from '../../core/api/stores';
import { APPLICATION_STATUS, applicationStatus } from '../../core/onboarding/verification';
import type { DocumentDecision, VerificationAction } from '../../core/onboarding/verification';
import PlanBuilder, { formatPlanPrice } from '../../shared/plans/PlanBuilder';
import { availablePlanFeatures, CUSTOMER_TYPES, quotePlan } from '../../shared/plans/catalogue';
import { StatusBadge } from '../../shared/ui/Badge';
import Button from '../../shared/ui/Button';
import { Alert, EmptyState } from '../../shared/ui/Feedback';
import { SelectField, TextareaField, TextField } from '../../shared/ui/Field';
import { Card, DescriptionList, PageHeader } from '../../shared/ui/Layout';

const decisions = [
  { value: 'pending', label: 'Pending' },
  { value: 'verified', label: 'Verified' },
  { value: 'replace', label: 'Replacement needed' },
];

function DocumentReview({ application }: { application: InstitutionApplication }) {
  const canReview = applicationStatus(application) === 'submitted';
  const [choices, setChoices] = useState<DocumentDecision[]>(() => application.verification?.decisions ?? application.documents.map(() => 'pending'));
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  async function download(index: number) {
    setError('');
    try {
      const file = application.sampleDocuments?.[index];
      const content = file && await readSampleDocument(file.id);
      if (!file || !content) throw new Error('The sample file is unavailable in this browser.');
      const link = document.createElement('a');
      const url = URL.createObjectURL(content);
      link.href = url;
      link.download = file.name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'The sample file could not be downloaded.');
    }
  }

  function decide(action: VerificationAction) {
    const result = reviewApplication(application.id, application.verification?.events.length ?? 0, action, choices, note);
    setError(result.ok ? '' : result.error);
  }

  return (
    <Card title="Sample documents">
      {error && <Alert tone="danger" className="mb-4">{error}</Alert>}
      {!application.documents.length ? <p className="text-sm">No documents attached.</p> : (
        <ul className="divide-y divide-warm-200">
          {application.documents.map((name, index) => (
            <li key={application.sampleDocuments?.[index]?.id ?? `${name}-${index}`} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0">
              <div className="min-w-0">
                <p className="break-all text-sm font-medium">{name}</p>
                {application.sampleDocuments?.[index]
                  ? <Button variant="ghost" size="sm" onClick={() => { void download(index); }} icon={<Download size={15} aria-hidden="true" />}>Download sample</Button>
                  : <p className="mt-1 text-xs text-charcoal-600">Filename from an earlier demo submission</p>}
              </div>
              {canReview ? <SelectField label={`Decision for ${name}`} hideLabel value={choices[index] ?? 'pending'} options={decisions}
                onChange={(value) => setChoices((previous) => previous.map((item, i) => i === index ? value as DocumentDecision : item))} />
                : <StatusBadge status={choices[index] ?? 'pending'} label={decisions.find((item) => item.value === choices[index])?.label ?? 'Pending'} />}
            </li>
          ))}
        </ul>
      )}
      {canReview && <div className="mt-5 space-y-4 border-t border-warm-200 pt-4">
        <TextareaField label="Note to applicant" rows={3} value={note} onChange={setNote} hint="Required when requesting changes or rejecting an application." />
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => decide('verified')}>Verify application</Button>
          <Button onClick={() => decide('changes_requested')}>Request changes</Button>
          <Button variant="danger" onClick={() => decide('rejected')}>Reject application</Button>
        </div>
      </div>}
    </Card>
  );
}

function PlanReview({ application }: { application: InstitutionApplication }) {
  const active = applicationStatus(application) === 'active';
  const { institutions } = useStore(orgStore);
  const institution = institutions.find((item) => item.id === application.verification?.instId);
  const requests = useStore(featurePlanRequests);
  const requestedChange = institution ? planRequest(requests[institution.orgId]) : undefined;
  const [selection, setSelection] = useState(application.verification?.plan ?? application.features);
  const [city, setCity] = useState(application.city ?? '');
  const [country, setCountry] = useState(application.country ?? '');
  const [registrationNo, setRegistrationNo] = useState(application.registrationNo ?? '');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  function update() {
    const result = active ? changeWorkspacePlan(application.id, selection, reason)
      : activateWorkspace(application.id, { city, country, registrationNo, selection });
    setError(result.ok ? '' : result.error);
  }

  function decide(decision: 'approved' | 'rejected') {
    const result = decidePlanRequest(application.id, decision, reason);
    setError(result.ok ? '' : result.error);
  }

  return (
    <Card title={active ? 'Feature assignment' : 'Activate institution workspace'}>
      {error && <Alert tone="danger" className="mb-4">{error}</Alert>}
      {!active && <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <TextField label="City" value={city} onChange={setCity} required />
        <TextField label="Country" value={country} onChange={setCountry} required />
        <TextField label="Registration number" value={registrationNo} onChange={setRegistrationNo} />
      </div>}
      {active && <Alert tone="success" className="mb-4" title="Workspace is active">The owner can open it from the application status page.</Alert>}
      {requestedChange?.status === 'pending' && <div className="mb-5 rounded-xl border border-[#d7dfd5] bg-[#edf2e9] p-4">
        <h3 className="font-semibold">Institution plan change request</h3>
        <p className="mt-2 text-sm">{availablePlanFeatures(application.type).filter((feature) => requestedChange.selection.includes(feature.id)).map((feature) => feature.label).join(', ')}</p>
        <p className="mt-1 text-sm text-charcoal-700">Requested monthly estimate {formatPlanPrice(quotePlan(application.type, requestedChange.selection).monthly)}</p>
      </div>}
      <PlanBuilder type={application.type} selection={selection} onChange={setSelection} />
      {active && <div className="mt-5"><TextareaField label="Reason for feature decision" required rows={2} value={reason} onChange={setReason} /></div>}
      <div className="mt-5 flex flex-wrap gap-2">
        <Button variant="primary" onClick={update}>{active ? 'Save feature assignment' : 'Activate and hand over'}</Button>
        {requestedChange?.status === 'pending' && <>
          <Button onClick={() => decide('approved')}>Approve requested plan</Button>
          <Button variant="danger" onClick={() => decide('rejected')}>Reject requested plan</Button>
        </>}
      </div>
    </Card>
  );
}

export default function ApplicationPage() {
  const { id } = useParams();
  const application = useStore(onboardingStore).find((item): item is InstitutionApplication => item.role === 'owner' && item.id === id);
  if (!application) return <EmptyState asPageTitle title="Application unavailable" description="Check the application queue in this browser."
    action={<Link to="/applications" className="btn-primary">Back to applications</Link>} />;

  const status = applicationStatus(application);
  const events = application.verification?.events ?? [];
  const prices = quotePlan(application.type, application.features);
  return (
    <>
      <Link to="/applications" className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-primary-800 hover:underline">
        <ArrowLeft size={15} aria-hidden="true" /> Applications
      </Link>
      <PageHeader title={application.institutionName}
        description={CUSTOMER_TYPES.find((item) => item.value === application.type)?.label}
        actions={<StatusBadge status={status === 'submitted' ? 'pending' : status} label={APPLICATION_STATUS[status]} />} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <DocumentReview key={`${application.id}:${events.length}`} application={application} />
          {(status === 'verified' || status === 'active') && <PlanReview key={`${application.id}:${status}:${events.length}`} application={application} />}
        </div>
        <aside className="space-y-5">
          <Card title="Application details">
            <DescriptionList columns={1} items={[
              { label: 'Applicant', value: application.name },
              { label: 'Email', value: <span className="break-all">{application.email}</span> },
              { label: 'Reference', value: <span className="break-all">{application.id}</span> },
              { label: 'Submitted', value: application.submittedAt.slice(0, 10) },
              { label: 'Location', value: [application.city, application.country].filter(Boolean).join(', ') || 'To be confirmed' },
              { label: 'Academic authority', value: application.authority?.canonical },
              { label: 'Billing preference', value: application.cycle === 'annual' ? 'Annual' : 'Monthly' },
              { label: 'Requested features', value: availablePlanFeatures(application.type).filter((feature) => application.features.includes(feature.id)).map((feature) => feature.label).join(', ') },
              { label: 'Requested estimate', value: `${formatPlanPrice(prices.monthly)} monthly · ${formatPlanPrice(prices.annual)} annually` },
            ]} />
          </Card>
          <Card title="Application history">
            {events.length === 0 ? <p className="text-sm text-charcoal-600">Review decisions will appear here.</p> :
              <ol className="space-y-4 border-l border-[#d7dfd5] pl-4">
                {[...events].reverse().map((event, index) => <li key={`${event.at}:${index}`}>
                  <p className="text-sm font-semibold">{event.title}</p>
                  <p className="mt-1 text-xs text-charcoal-600">{event.by} · {event.at.slice(0, 10)}</p>
                  {event.note && <p className="mt-1 whitespace-pre-wrap text-sm">{event.note}</p>}
                  {event.plan && <ul className="mt-1 space-y-1 text-xs text-charcoal-600">
                    {availablePlanFeatures(application.type).filter((feature) => event.plan!.after.includes(feature.id) !== event.plan!.before.includes(feature.id))
                      .map((feature) => <li key={feature.id}>{event.plan!.after.includes(feature.id) ? 'Enabled' : 'Removed'} {feature.label}</li>)}
                  </ul>}
                  {event.documents?.map((file, i) => <p key={i} className="mt-1 break-all text-xs text-charcoal-600">{file.name} · {decisions.find((item) => item.value === file.decision)?.label}</p>)}
                </li>)}
              </ol>}
          </Card>
        </aside>
      </div>
    </>
  );
}
