import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { findOnboardingRecord, learnerSession, onboardingStore } from '../../../../../core/api/onboardingStore';
import { useStore } from '../../../../../core/api/persistedStore';
import { orgStore } from '../../../../../core/api/stores';
import Button from '../../../../../shared/ui/Button';
import { TextField } from '../../../../../shared/ui/Field';
import { Alert } from '../../../../../shared/ui/Feedback';
import ApplicationStatus from '../components/ApplicationStatus';
import PublicAccountLayout from '../components/PublicAccountLayout';

export default function RequestStatusPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [reference, setReference] = useState(params.get('reference') ?? '');
  const [email, setEmail] = useState('');
  const [lookup, setLookup] = useState<{ reference: string; email: string } | null>(null);
  const records = useStore(onboardingStore);
  const { institutions } = useStore(orgStore);
  const request = lookup && findOnboardingRecord(records, lookup.reference, lookup.email);
  const review = request && request.role !== 'owner' ? request.review : undefined;

  return (
    <PublicAccountLayout title="Track your request" subtitle="Enter the reference and email from your demo submission.">
      <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); setLookup({ reference, email }); }}>
        <TextField label="Request reference" required value={reference} onChange={setReference} />
        <TextField label="Email" type="email" required value={email} onChange={setEmail} />
        <Button type="submit" variant="primary">Check status</Button>
      </form>
      {lookup && !request && <Alert className="mt-5" tone="warning">No matching request was found in this browser.</Alert>}
      {request && (
        <section className="mt-6 space-y-4 border-t border-warm-200 pt-5" aria-label="Request status" aria-live="polite">
          <h2 className="text-lg font-semibold">{request.role === 'owner' ? request.institutionName : institutions.find((item) => item.id === request.instId)?.name ?? 'Institution access'}</h2>
          {request.role === 'owner' ? <ApplicationStatus key={request.id} application={request} /> : <>
          <Alert tone={review?.status === 'approved' ? 'success' : review ? 'warning' : 'info'}
            title={review?.status === 'approved' ? 'Approved' : review?.status === 'rejected' ? 'Rejected' : review?.status === 'revoked' ? 'Access revoked' : 'Awaiting institution review'}>
            {review ? <>{review.note} <span className="block text-sm">Reviewed by {review.by} on {review.at.slice(0, 10)}.</span></> : 'Submitted ' + request.submittedAt.slice(0, 10)}
          </Alert>
          {request.role === 'staff' && review?.status === 'approved' && <Link className="btn-primary" to="/auth/login">Log in with your staff account</Link>}
          {request.role === 'student' && review?.status === 'approved' && (
            <Button variant="primary" onClick={() => { learnerSession.set(request.id); navigate('/learn'); }}>Open student workspace</Button>
          )}
          </>}
        </section>
      )}
    </PublicAccountLayout>
  );
}
