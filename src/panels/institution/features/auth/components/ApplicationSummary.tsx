import type { OnboardingRecord } from '../../../../../core/api/onboardingStore';
import { formatPlanPrice } from '../../../../../shared/plans/PlanBuilder';
import { availablePlanFeatures, quotePlan } from '../../../../../shared/plans/catalogue';

export default function ApplicationSummary({ application }: { application: Extract<OnboardingRecord, { role: 'owner' }> }) {
  const prices = quotePlan(application.type, application.features);
  const requested = availablePlanFeatures(application.type).filter((feature) => application.features.includes(feature.id));
  return (
    <>
      <div><dt className="font-semibold">Requested features</dt><dd>{requested.map((item) => item.label).join(', ')}</dd></div>
      <div><dt className="font-semibold">Billing preference</dt><dd>{application.cycle === 'annual' ? 'Annual' : 'Monthly'}</dd></div>
      <div><dt className="font-semibold">Sample estimate</dt><dd>{formatPlanPrice(prices.monthly)} monthly · {formatPlanPrice(prices.annual)} annually</dd></div>
      <div><dt className="font-semibold">Sample documents</dt><dd>{application.documents.join(', ')}</dd></div>
    </>
  );
}
