import { useState } from 'react';
import { Link } from 'react-router-dom';
import { onboardingStore, reviewJoinRequest } from '../../../../../core/api/onboardingStore';
import type { JoinDecision, OnboardingRecord } from '../../../../../core/api/onboardingStore';
import { useStore } from '../../../../../core/api/persistedStore';
import { recordsStore, staffStore } from '../../../../../core/api/stores';
import { usePortal } from '../../../../../core/context/portalContext';
import { learnerRecords, learnerSections } from '../../../../../core/learners/workspace';
import { rolesOf } from '../../../../../core/org/accessOps';
import { createAccount } from '../../../../../core/staff/ops';
import { isExited } from '../../../../../core/staff/model';
import { StatusBadge } from '../../../../../shared/ui/Badge';
import Button from '../../../../../shared/ui/Button';
import ConfirmDialog from '../../../../../shared/ui/ConfirmDialog';
import { CheckboxField, SelectField } from '../../../../../shared/ui/Field';
import { Dialog } from '../../../../../shared/ui/Overlay';
import type { LearnerSection } from '../../../../../core/learners/workspace';
import { Alert, EmptyState } from '../../../../../shared/ui/Feedback';
import { useToast } from '../../../../../shared/ui/toastContext';
import { useApply } from '../../organization/hooks';

type Request = Extract<OnboardingRecord, { role: 'staff' | 'student' }>;

export default function JoinRequestsPanel({ ids }: { ids: string[] }) {
  const { canIn, institutions, personas, persona, roles } = usePortal();
  const requests = useStore(onboardingStore);
  const { members } = useStore(staffStore);
  const records = useStore(recordsStore);
  const toast = useToast();
  const apply = useApply();
  const [error, setError] = useState('');
  const [decision, setDecision] = useState<{ request: Request; status: JoinDecision } | null>(null);
  const [selected, setSelected] = useState<LearnerSection[]>([]);
  const [roleId, setRoleId] = useState('');
  const matchStaff = (request: Request) => members.find((item) => item.instId === request.instId && !isExited(item.employment.status)
    && item.employment.employeeId.toLowerCase() === request.identifier.toLowerCase()
    && item.person.email.trim().toLowerCase() === request.email
    && item.person.fullName.trim().toLowerCase() === request.name.toLowerCase());
  const staff = decision?.request.role === 'staff' ? matchStaff(decision.request) : undefined;
  const target = institutions.find((item) => item.id === decision?.request.instId);
  const availableRoles = target && staff && !staff.accountId ? rolesOf(roles, target.orgId, false, target.id).filter((role) => role.level === 'inst') : [];
  const staffApproval = decision?.request.role === 'staff' && decision.status === 'approved';
  const studentApproval = decision?.request.role === 'student' && decision.status === 'approved';
  const featuresFor = (id: string) => {
    const institution = institutions.find((item) => item.id === id);
    return institution ? learnerSections(institution.profile).filter((section) => canIn(`${section.feature}.view`, id).allowed) : [];
  };
  const startReview = (request: Request, status: JoinDecision) => {
    setError('');
    setRoleId('');
    setSelected(featuresFor(request.instId).map((section) => section.id));
    setDecision({ request, status });
  };
  const visible = requests.filter((item): item is Request => item.role !== 'owner' && ids.includes(item.instId)
    && canIn('inbox.tasks.view', item.instId).allowed
    && (canIn('inbox.tasks.approve', item.instId).allowed || canIn('inbox.tasks.reject', item.instId).allowed));

  function decide(note: string) {
    if (!decision) return;
    const { request, status } = decision;
    const inst = institutions.find((item) => item.id === request.instId);
    if (!inst || inst.status !== 'active' || !canIn(`inbox.tasks.${status === 'approved' ? 'approve' : 'reject'}`, inst.id).allowed) {
      setError('You need permission to make this decision for an active institution.');
      return;
    }

    if (status === 'approved' && request.role === 'staff' && !canIn('staff.access.edit', inst.id).allowed) {
      setError('Staff access management is required to approve staff sign-up.');
      return;
    }
    if (status === 'approved' && !onboardingStore.get().some((item) => item.id === request.id && item.role !== 'owner' && !item.review)) {
      setError('This request has already been decided.');
      return;
    }

    let studentId: string | undefined;
    if (status === 'approved') {
      const code = request.identifier.toLowerCase();
      if (request.role === 'student') {
        const candidates = learnerRecords(inst, records).filter((item) => item.code.toLowerCase() === code
          && item.name.trim().toLowerCase() === request.name.toLowerCase());
        if (!candidates.length || (inst.profile !== 'institute' && candidates.length !== 1)) {
          setError('Check that the name and ID match an active student or enrolment at this institution.');
          return;
        }
        studentId = candidates[0].id;
      } else {
        if (!staff || !request.email.endsWith('.demo')) {
          setError('Match the applicant’s name, staff ID and demo email to a current staff record.');
          return;
        }
        if (!staff.accountId) {
          if (!roleId) {
            setError('Choose the institution role to assign.');
            return;
          }
          const result = apply((snap, now, actor) => createAccount(snap, staff.id, [roleId], actor, now));
          if (!result.ok) {
            setError(result.error);
            return;
          }
        } else {
          const account = personas.find((item) => item.id === staff.accountId && item.email.toLowerCase() === request.email);
          const hasRole = account?.memberships.some((membership) => membership.scope.type === 'inst' && membership.scope.id === inst.id
            && !membership.delegationId && membership.roleIds.some((id) => roles.some((role) => role.id === id && !role.archived)));
          if (!hasRole) {
            setError('Assign an active institution role under Staff access, then approve this request.');
            return;
          }
        }
      }
    }

    const approvedNote = request.role === 'staff' ? 'Your institution role is ready. Sign in with your assigned demo staff account.' : 'Your active student record is linked to this request.';
    const sections = request.role === 'student' && status === 'approved'
      ? featuresFor(inst.id).filter((section) => selected.includes(section.id)).map((section) => section.id) : undefined;
    const saved = reviewJoinRequest(request.id, inst.id, { status, by: persona.name, note: status === 'approved' ? approvedNote : note.trim(), studentId, sections });
    if (!saved) {
      setError('This request has already been decided or needs a rejection reason.');
      return;
    }
    setError('');
    toast.success(status === 'approved' ? 'Access request approved.' : status === 'revoked' ? 'Student access revoked.' : 'Access request rejected.');
    setDecision(null);
  }

  if (!visible.length) return <EmptyState title="No access requests" description="Staff and student sign-up requests for the institutions you review appear here." />;

  return (
    <>
      {error && <Alert tone="danger" className="mb-4">{error}</Alert>}
      <ul className="space-y-3">
        {visible.map((item) => {
          const inst = institutions.find((institution) => institution.id === item.instId);
          return (
            <li key={item.id} className="card !p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold">{item.name}</h2>
                    <StatusBadge status={item.review?.status ?? 'pending'} />
                  </div>
                  <p className="mt-1 text-sm">{item.role === 'staff' ? 'Staff' : 'Student'} · {inst?.name} · {item.identifier}</p>
                  <p className="mt-1 break-all text-sm">{item.email}</p>
                  <p className="mt-1 text-xs text-charcoal-600">Submitted {item.submittedAt.slice(0, 10)}</p>
                  {(item.history ?? (item.review ? [item.review] : [])).map((review) => (
                    <p key={review.status} className="mt-2 text-sm">{review.note} · {review.by}, {review.at.slice(0, 10)}</p>
                  ))}
                </div>
                {!item.review && inst?.status === 'active' && (
                  <div className="flex flex-wrap gap-2">
                    {item.role === 'staff' && canIn('staff.access.view', item.instId).allowed && <Link className="btn-secondary" to={`/inst/${item.instId}/staff-access`}>Staff access</Link>}
                    <Button size="sm" variant="primary" disabled={!canIn('inbox.tasks.approve', item.instId).allowed || (item.role === 'staff' && !canIn('staff.access.edit', item.instId).allowed)} onClick={() => startReview(item, 'approved')}>Approve</Button>
                    <Button size="sm" disabled={!canIn('inbox.tasks.reject', item.instId).allowed} onClick={() => startReview(item, 'rejected')}>Reject</Button>
                  </div>
                )}
                {item.role === 'student' && item.review?.status === 'approved' && inst?.status === 'active'
                  && canIn('inbox.tasks.reject', item.instId).allowed && <Button size="sm" onClick={() => startReview(item, 'revoked')}>Revoke access</Button>}
              </div>
            </li>
          );
        })}
      </ul>
      <Dialog open={studentApproval} onClose={() => setDecision(null)} title="Approve student access"
        description="Confirm the learner’s identity and choose what they can view within their own record."
        footer={<><Button onClick={() => setDecision(null)}>Cancel</Button><Button variant="primary" onClick={() => decide('')}>Approve</Button></>}>
        {studentApproval && (
          <fieldset className="space-y-3">
            <legend className="mb-3 font-medium">{decision.request.name}</legend>
            {error && <Alert tone="danger">{error}</Alert>}
            {featuresFor(decision.request.instId).map((feature) => (
              <CheckboxField key={feature.id} label={feature.label} checked={selected.includes(feature.id)}
                onChange={(checked) => setSelected((previous) => checked ? [...previous, feature.id] : previous.filter((id) => id !== feature.id))} />
            ))}
            {!featuresFor(decision.request.instId).length && <p className="text-sm">This approval gives access to the student’s profile details.</p>}
          </fieldset>
        )}
      </Dialog>
      <Dialog open={staffApproval} onClose={() => setDecision(null)} title="Approve staff access"
        description="Confirm the staff record and its institution role before approving."
        footer={<><Button onClick={() => setDecision(null)}>Cancel</Button><Button variant="primary" onClick={() => decide('')}>Approve</Button></>}>
        {staffApproval && <div className="space-y-4">
          {error && <Alert tone="danger">{error}</Alert>}
          <p className="font-medium">{decision.request.name}</p>
          {staff && !staff.accountId && <SelectField label="Institution role" required placeholder="Choose a role" value={roleId} onChange={setRoleId}
            options={availableRoles.map((role) => ({ value: role.id, label: role.name }))} />}
          {staff?.accountId && <p className="text-sm">The existing account keeps its assigned roles.</p>}
          {!staff && <p className="text-sm">Create or correct the staff record under Staff access.</p>}
        </div>}
      </Dialog>
      <ConfirmDialog open={decision !== null && !studentApproval && !staffApproval} onClose={() => setDecision(null)} onConfirm={decide}
        title={decision?.status === 'revoked' ? 'Revoke student access' : 'Reject access request'}
        message="The applicant can see the reason when checking their request."
        itemName={decision?.request.name} confirmLabel={decision?.status === 'revoked' ? 'Revoke' : 'Reject'} requireReason />
    </>
  );
}
