import { CheckboxField } from '../ui/Field';
import { availablePlanFeatures, changePlanSelection, quotePlan } from './catalogue';
import type { CustomerType } from './catalogue';

export const formatPlanPrice = (value: number) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
}).format(value);

export default function PlanBuilder({ type, selection, onChange, unavailable = [] }: {
  type: CustomerType;
  selection: string[];
  onChange: (selection: string[]) => void;
  unavailable?: string[];
}) {
  const features = availablePlanFeatures(type);
  const { monthly, annual } = quotePlan(type, selection);
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_15rem]">
      <fieldset className="space-y-2">
        <legend className="mb-3 text-base font-semibold text-charcoal-950">What do you want to manage?</legend>
        {features.map((feature) => {
          const dependency = features.find((item) => item.id === feature.requires);
          const hint = unavailable.includes(feature.id) ? 'Unavailable under the current release settings.'
            : dependency ? `${feature.description} Requires ${dependency.label}.` : feature.description;
          return (
            <div key={feature.id} className="rounded-lg border border-warm-200 p-3">
              <CheckboxField label={feature.label} hint={`${hint} ${formatPlanPrice(feature.monthly)} per month.`} checked={selection.includes(feature.id)}
                disabled={!selection.includes(feature.id) && (unavailable.includes(feature.id) || Boolean(dependency && unavailable.includes(dependency.id)))}
                onChange={(checked) => onChange(changePlanSelection(type, selection, feature.id, checked))} />
            </div>
          );
        })}
      </fieldset>
      <aside className="h-fit rounded-xl bg-warm-50 p-4" aria-label="Estimated plan total">
        <h2 className="font-semibold text-charcoal-950">Estimated plan total</h2>
        <p className="mt-1 text-sm text-charcoal-600">Sample prices</p>
        <dl className="mt-4 space-y-3" aria-live="polite">
          <div><dt className="text-sm">Monthly</dt><dd className="text-xl font-semibold">{formatPlanPrice(monthly)}</dd></div>
          <div><dt className="text-sm">Annual total</dt><dd className="text-xl font-semibold">{formatPlanPrice(annual)}</dd></div>
        </dl>
      </aside>
    </div>
  );
}
