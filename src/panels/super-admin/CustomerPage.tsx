import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useStore } from '../../core/api/persistedStore';
import { onboardingStore } from '../../core/api/onboardingStore';
import { worldStore } from '../../core/api/worldStore';
import { featurePlanRequests, planRequest } from '../../core/api/featurePlanRequests';
import { decideSubscriptionRequest, saveCustomerBilling, setCustomerStatus } from '../../core/platform/customers';
import { platformPackages } from '../../core/platform/packages';
import { usePlatformUsage } from '../../core/platform/usage';
import { decidePlanRequest } from '../../core/api/applicationWorkflow';
import { logPlatform } from '../../core/platform/platformAudit';
import type { Institution } from '../../core/org/types';
import type { CustomerType } from '../../shared/plans/catalogue';
import { availablePlanFeatures } from '../../shared/plans/catalogue';
import PlanBuilder from '../../shared/plans/PlanBuilder';
import { StatusBadge } from '../../shared/ui/Badge';
import Button from '../../shared/ui/Button';
import ConfirmDialog from '../../shared/ui/ConfirmDialog';
import { Alert, EmptyState } from '../../shared/ui/Feedback';
import { SelectField, TextareaField, TextField } from '../../shared/ui/Field';
import { Card, DescriptionList, PageHeader } from '../../shared/ui/Layout';

const lifecycle = {
  active: [{ next: 'suspended', label: 'Suspend' }, { next: 'archived', label: 'Archive' }],
  suspended: [{ next: 'active', label: 'Reactivate' }, { next: 'archived', label: 'Archive' }],
  archived: [{ next: 'active', label: 'Reactivate' }],
  pending: [{ next: 'archived', label: 'Archive' }],
} as const;

function ManageCustomer({ inst, learners }: { inst: Institution; learners: number }) {
  const { billing } = useStore(worldStore);
  const applications = useStore(onboardingStore);
  const requests = useStore(featurePlanRequests);
  const packages = useStore(platformPackages);
  const bill = billing[inst.orgId];
  const application = applications.find((item) => item.role === 'owner' && item.id === inst.onboardingApplicationId);
  const ownerApp = application?.role === 'owner' ? application : undefined;
  const type: CustomerType = ownerApp?.type ?? inst.profile;
  const pending = planRequest(requests[inst.orgId]);
  const initial = ownerApp?.verification?.plan ?? bill?.featureSelection ?? availablePlanFeatures(type).map((feature) => feature.id);
  const [choice, setChoice] = useState('');
  const [selection, setSelection] = useState(initial);
  const [name, setName] = useState(bill?.plan ?? 'Custom feature plan');
  const [cycle, setCycle] = useState<'monthly' | 'annual'>(bill?.cycle ?? 'monthly');
  const [seats, setSeats] = useState(String(bill?.studentSeats ?? 100));
  const [reason, setReason] = useState('');
  const [namedRequest, setNamedRequest] = useState('');
  const [confirm, setConfirm] = useState<{ next: 'active' | 'suspended' | 'archived'; label: string } | null>(null);
  const [feedback, setFeedback] = useState<{ error: boolean; text: string } | null>(null);
  const feedbackFor = (result: { ok: true } | { ok: false; error: string }, text: string) => {
    setFeedback(result.ok ? { error: false, text } : { error: true, text: result.error });
    if (result.ok) setReason('');
  };
  const submit = () => feedbackFor(saveCustomerBilling(inst.id, { selection, plan: name, cycle, seats: Number(seats), reason }, learners), 'Package and limits saved.');

  function decide(decision: 'approved' | 'rejected') {
    if (!pending || pending.status !== 'pending') return;
    if (ownerApp) {
      const result = decidePlanRequest(ownerApp.id, decision, reason);
      if (result.ok && decision === 'approved') setSelection(pending.selection);
      feedbackFor(result, `Request ${decision}.`);
      return;
    }
    if (!reason.trim()) {
      setFeedback({ error: true, text: 'Enter the reason for the decision.' });
      return;
    }
    if (decision === 'approved') {
      const result = saveCustomerBilling(inst.id, { selection: pending.selection, plan: name, cycle, seats: Number(seats), reason }, learners);
      if (!result.ok) { feedbackFor(result, ''); return; }
      setSelection(pending.selection);
    }
    featurePlanRequests.set((previous) => ({ ...previous, [inst.orgId]: { ...pending, status: decision, reason: reason.trim(), decidedAt: new Date().toISOString() } }));
    logPlatform('Packages', inst.name, `Feature request ${decision}`, reason.trim());
    feedbackFor({ ok: true }, `Request ${decision}.`);
  }

  return <>
    <Link className="mb-4 inline-block text-sm font-medium text-primary-800 hover:underline" to="/institutions">Back to institutions</Link>
    <PageHeader title={inst.name} description={`${inst.city}, ${inst.country}`}
      actions={<StatusBadge status={inst.status} />} />
    {feedback && <Alert className="mb-4" tone={feedback.error ? 'danger' : 'success'}>{feedback.text}</Alert>}
    <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div className="space-y-5">
        {inst.status === 'active' && <Card title="Package and subscription">
          {namedRequest && <Alert tone="info" className="mb-4" title="Reviewing a subscription request">
            Confirm the requested package’s features and limits below, then record your decision.
          </Alert>}
          {pending?.status === 'pending' && <Alert tone="info" className="mb-4" title="Pending custom plan request">
            {availablePlanFeatures(type).filter((item) => pending.selection.includes(item.id)).map((item) => item.label).join(', ') || 'Empty feature selection'}
          </Alert>}
          <div className="mb-5 grid gap-3 sm:grid-cols-2">
            <SelectField label="Package template" value={choice} onChange={(id) => {
              setChoice(id);
              const pack = packages.find((item) => item.id === id);
              if (pack) { setName(pack.name); setSeats(String(pack.seats)); setSelection(pack.selection); }
            }} placeholder="Choose a template" options={packages.filter((item) => item.type === type && !item.archived).map((item) => ({ value: item.id, label: item.name }))} />
            <TextField label="Plan name" value={name} onChange={setName} required />
            <SelectField label="Billing cycle" value={cycle} onChange={(value) => setCycle(value === 'annual' ? 'annual' : 'monthly')}
              options={[{ value: 'monthly', label: 'Monthly' }, { value: 'annual', label: 'Annual' }]} />
            <TextField label="Learner seat limit" value={seats} onChange={setSeats} type="number" min={1} required />
          </div>
          <PlanBuilder type={type} selection={selection} onChange={setSelection} />
          <div className="my-5"><TextareaField label="Reason for decision" value={reason} onChange={setReason} rows={2} required /></div>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={submit}>Save package and limits</Button>
            {namedRequest && <>
              {(['approved', 'rejected'] as const).map((decision) => <Button key={decision} variant={decision === 'approved' ? 'secondary' : 'danger'} onClick={() => {
                const result = decideSubscriptionRequest(inst.id, namedRequest, decision, { selection, plan: name, cycle, seats: Number(seats), reason }, learners);
                if (result.ok) setNamedRequest('');
                feedbackFor(result, `Subscription request ${decision}.`);
              }}>{decision === 'approved' ? 'Approve' : 'Reject'} subscription request</Button>)}
            </>}
            {pending?.status === 'pending' && <>
              <Button onClick={() => decide('approved')}>Approve custom request</Button>
              <Button variant="danger" onClick={() => decide('rejected')}>Reject custom request</Button>
            </>}
          </div>
        </Card>}
        {Boolean(bill?.upgradeRequests.length) && <Card title="Subscription requests">
          <ul className="divide-y divide-warm-200">
            {bill?.upgradeRequests.map((item) => <li className="py-2 text-sm" key={item.id}>
              <strong>{item.toPlan}</strong><p>{item.reason}</p><p className="text-xs text-charcoal-600">{item.byName} · {item.at.slice(0, 10)}</p>
              {item.outcome ? <div className="mt-2 space-y-1"><StatusBadge status={item.outcome} /><p>{item.decisionReason}</p></div> :
                inst.status === 'active' && <Button className="mt-2" size="sm" onClick={() => {
                  const pack = packages.find((entry) => !entry.archived && entry.type === type && entry.name === item.toPlan);
                  setNamedRequest(item.id);
                  setName(item.toPlan);
                  if (pack) { setSelection(pack.selection); setSeats(String(pack.seats)); }
                }}>Review {item.toPlan} request</Button>}
            </li>)}
          </ul>
        </Card>}
      </div>
      <aside className="space-y-5">
        <Card title="Customer account">
          <DescriptionList columns={1} items={[
            { label: 'Profile', value: type },
            { label: 'Registration number', value: inst.registrationNo },
            { label: 'Organisation learners', value: learners },
            { label: 'Current seat limit', value: bill?.studentSeats },
            { label: 'Renews on', value: bill?.renewsOn },
          ]} />
          {ownerApp && <Link className="mt-4 inline-block text-sm font-semibold text-primary-800 underline" to={`/applications/${ownerApp.id}`}>View onboarding history</Link>}
        </Card>
        <Card title="Workspace status">
          <div className="flex flex-wrap gap-2">
            {lifecycle[inst.status].map((action) => <Button key={action.next} variant={action.next === 'archived' ? 'danger' : 'secondary'}
              onClick={() => setConfirm(action)}>{action.label} workspace</Button>)}
          </div>
        </Card>
      </aside>
    </div>
    <ConfirmDialog open={confirm !== null} onClose={() => setConfirm(null)} title={`${confirm?.label ?? 'Update'} workspace`}
      message={confirm?.next === 'active' ? 'Institution staff can open working screens again.' : 'Working screens close and this institution’s records are retained.'}
      confirmLabel={confirm?.label} requireReason tone={confirm?.next === 'active' ? 'primary' : 'danger'} itemName={inst.name}
      onConfirm={(reason) => { if (confirm) feedbackFor(setCustomerStatus(inst.id, confirm.next, reason), 'Workspace status updated.'); }} />
  </>;
}

export default function CustomerPage() {
  const { id } = useParams();
  const { byInstitution, byOrganization } = usePlatformUsage();
  const customer = byInstitution.find(({ inst }) => inst.id === id);
  if (!customer) return <EmptyState asPageTitle title="Institution unavailable" description="Choose an institution from the directory." />;
  const learners = byOrganization.find(({ org }) => org.id === customer.inst.orgId)?.students ?? customer.students;
  return <ManageCustomer key={id} inst={customer.inst} learners={learners} />;
}
