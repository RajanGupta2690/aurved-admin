import { useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { sendApplicationCorrections } from '../../../../../core/api/applicationWorkflow';
import { getApplication, learnerSession } from '../../../../../core/api/onboardingStore';
import type { InstitutionApplication } from '../../../../../core/api/onboardingStore';
import { useStore } from '../../../../../core/api/persistedStore';
import { saveSampleDocuments } from '../../../../../core/api/sampleDocuments';
import { accessStore, orgStore, prefsStore } from '../../../../../core/api/stores';
import { APPLICATION_STATUS, applicationStatus } from '../../../../../core/onboarding/verification';
import { availablePlanFeatures } from '../../../../../shared/plans/catalogue';
import Button from '../../../../../shared/ui/Button';
import { Alert } from '../../../../../shared/ui/Feedback';
import { TextareaField } from '../../../../../shared/ui/Field';
import ApplicationSummary from './ApplicationSummary';

export default function ApplicationStatus({ application }: { application: InstitutionApplication }) {
  const status = applicationStatus(application);
  const navigate = useNavigate();
  const { institutions } = useStore(orgStore);
  const fileId = useId();
  const [reply, setReply] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function send() {
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      const documents = files.length ? await saveSampleDocuments(files) : [];
      const result = sendApplicationCorrections(application.id, application.email, reply, documents);
      if (!result.ok) setError(result.error);
      else {
        setReply('');
        setFiles([]);
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'The corrected files could not be saved.');
    } finally {
      setBusy(false);
    }
  }

  function handover() {
    const current = getApplication(application.id)?.verification;
    const inst = institutions.find((item) => item.id === current?.instId && item.status === 'active');
    const owner = accessStore.get().personas.find((item) => item.id === current?.ownerId);
    if (current?.status !== 'active' || !inst || !owner?.memberships.some((membership) => membership.scope.type === 'inst'
      && membership.scope.id === inst.id && membership.roleIds.includes('inst_admin'))) {
      setError('The owner workspace is unavailable.');
      return;
    }
    learnerSession.set(null);
    prefsStore.set((previous) => ({ ...previous, personaId: owner.id }));
    navigate(`/inst/${inst.id}`);
  }

  return (
    <>
      <Alert tone={status === 'active' || status === 'verified' ? 'success' : status === 'submitted' ? 'info' : 'warning'}
        title={status === 'submitted' ? 'Awaiting AURVED verification' : APPLICATION_STATUS[status]}>
        {application.verification?.note || (status === 'active' ? 'Your demo workspace is ready to open.' : `Submitted ${application.submittedAt.slice(0, 10)}`)}
      </Alert>
      {error && <Alert tone="danger">{error}</Alert>}
      {status === 'changes_requested' && <form className="space-y-4 rounded-xl border border-warm-200 p-4"
        onSubmit={(event) => { event.preventDefault(); void send(); }}>
        <TextareaField label="Your reply" value={reply} onChange={setReply} rows={3} />
        <div>
          <label htmlFor={fileId} className="mb-2 block text-sm font-medium">Corrected sample documents</label>
          <input id={fileId} type="file" multiple accept=".pdf,.png,.jpeg,.jpg" className="input"
            onChange={(event) => setFiles(Array.from(event.currentTarget.files ?? []))} />
          <p className="mt-2 text-xs text-charcoal-600">If replacing files, attach the complete corrected set for review.</p>
        </div>
        <Button variant="primary" loading={busy} type="submit">Send corrections</Button>
      </form>}
      {status === 'active' && <>
        <p className="text-sm"><strong>Activated features</strong><br />
          {availablePlanFeatures(application.type).filter((item) => application.verification?.plan?.includes(item.id)).map((item) => item.label).join(', ')}
        </p>
        <Button variant="primary" onClick={handover}>Open institution workspace</Button>
      </>}
      <dl className="space-y-3 text-sm"><ApplicationSummary application={application} /></dl>
    </>
  );
}
