import { useState } from 'react';
import { featureConfigStore } from '../../../../../core/api/stores';
import { blockedPlanBundles } from '../../../../../core/onboarding/customerPlan';
import { isExternal } from '../../../../../core/org/rules';
import { PLATFORM_CONFIG_KEY } from '../../../../../core/platform/featureRollout';
import { worldStore } from '../../../../../core/api/worldStore';
import { useStore } from '../../../../../core/api/persistedStore';
import { featurePlanRequests, planRequest } from '../../../../../core/api/featurePlanRequests';
import { onboardingStore } from '../../../../../core/api/onboardingStore';
import { usePortal } from '../../../../../core/context/portalContext';
import PlanBuilder, { formatPlanPrice } from '../../../../../shared/plans/PlanBuilder';
import type { CustomerType } from '../../../../../shared/plans/catalogue';
import { availablePlanFeatures, quotePlan } from '../../../../../shared/plans/catalogue';
import Button from '../../../../../shared/ui/Button';
import { Alert } from '../../../../../shared/ui/Feedback';
import { Card } from '../../../../../shared/ui/Layout';

const featureKeys: Record<string, string[]> = {
  learners: ['students.directory', 'highereducation.higherapplications', 'coaching.coachingenrolments'],
  attendance: ['attendance.students', 'highereducation.higherattendance', 'coaching.coachingattendance'],
  finance: ['finance.fees', 'coaching.coachinginstalments'],
  assessments: ['schoolresults.schoolmarks', 'highereducation.higherresults', 'coaching.coachingscores'],
  workforce: ['staff.directory'],
  campus: ['facilities.overview', 'inventory.overview', 'library.overview'],
  academics: ['highereducation.highertranscripts'],
  affiliations: ['univaffairs.affiliationcases'],
  coaching: ['coaching.coachingbatches'],
};

export default function FeaturePlanPreview() {
  const { org, inst, institutions, feature, can, persona } = usePortal();
  const applications = useStore(onboardingStore);
  const activated = applications.find((item) => item.role === 'owner' && item.verification?.status === 'active'
    && (inst ? inst.id === item.verification.instId : institutions.some((institution) => institution.id === item.verification?.instId && institution.orgId === org.id)));
  const type: CustomerType = activated?.role === 'owner' ? activated.type
    : inst?.profile ?? (org.type.includes('university') ? 'university' : org.type.includes('college') ? 'college' : 'school');
  const eligible = availablePlanFeatures(type);
  const releases = useStore(featureConfigStore)[PLATFORM_CONFIG_KEY]?.releases ?? {};
  const unavailable = blockedPlanBundles(type, releases, inst ? (isExternal(inst) ? [inst.id] : [inst.id, org.id]) : [org.id]).map((item) => item.id);
  const subscription = useStore(worldStore).billing[org.id];
  const active = (activated?.role === 'owner' ? activated.verification?.plan : undefined)
    ?? subscription?.featureSelection
    ?? eligible.filter((item) => featureKeys[item.id]?.some((key) => feature(key).available)).map((item) => item.id);
  const current = quotePlan(type, active);
  const request = planRequest(useStore(featurePlanRequests)[org.id]);
  const submitted = request?.status === 'pending' ? request.selection : undefined;
  const pending = submitted ? quotePlan(type, submitted) : null;
  const featureNames = (selection: string[]) => eligible.filter((item) => selection.includes(item.id)).map((item) => item.label).join(', ');
  const [selection, setSelection] = useState<string[] | null>(null);
  const canRequest = can('institution.billing.create').allowed;
  const same = (a: string[], b: string[]) => a.length === b.length && a.every((item) => b.includes(item));

  return (
    <Card title="Feature plan preview" className="mt-6">
      <p className="text-sm text-charcoal-600">Compare the estimated price of your enabled features with a different selection.</p>
      <p className="mt-2 text-sm font-medium">Current estimate {formatPlanPrice(current.monthly)} monthly · {formatPlanPrice(current.annual)} annually</p>
      {active.length > 0 && <p className="mt-1 text-sm text-charcoal-700">Enabled features include {featureNames(active)}.</p>}
      {submitted && pending && (
        <Alert className="mt-4" tone="info" title="Demo request pending review">
          <p>{featureNames(submitted) || 'No optional features selected.'}</p>
          <p className="mt-1">{formatPlanPrice(pending.monthly)} monthly · {formatPlanPrice(pending.annual)} annually</p>
        </Alert>
      )}
      {request && request.status !== 'pending' && (
        <Alert className="mt-4" tone={request.status === 'approved' ? 'success' : 'warning'} title={`Plan request ${request.status}`}>
          {request.reason}
        </Alert>
      )}
      {selection ? (
        <div className="mt-5">
          {selection.some((id) => unavailable.includes(id)) && <Alert tone="warning" className="mb-4">Remove unavailable features before submitting a new request.</Alert>}
          <PlanBuilder type={type} selection={selection} onChange={setSelection} unavailable={unavailable} />
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={() => setSelection(null)}>Close preview</Button>
            <Button variant="primary" disabled={!canRequest || !selection.length || selection.some((id) => unavailable.includes(id)) || same(selection, active) || Boolean(submitted && same(selection, submitted))}
              onClick={() => {
                if (!canRequest || !selection.length) return;
                featurePlanRequests.set((previous) => ({ ...previous, [org.id]: {
                  selection, status: 'pending', submittedBy: persona.name, submittedAt: new Date().toISOString(),
                } }));
                setSelection(null);
              }}>Save demo request</Button>
          </div>
        </div>
      ) : (
        <Button className="mt-4" onClick={() => setSelection(submitted ?? active)}>Compare features and price</Button>
      )}
    </Card>
  );
}
