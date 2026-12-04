import { useState } from 'react';
import { z } from 'zod';
import type { Institution } from '../../../../../core/org/types';
import { updateInstitution } from '../../../../../core/org/ops';
import Button from '../../../../../shared/ui/Button';
import { TextField } from '../../../../../shared/ui/Field';
import { Alert } from '../../../../../shared/ui/Feedback';
import { Dialog } from '../../../../../shared/ui/Overlay';
import { strings } from '../../../../../strings/en';
import { useApply } from '../hooks';

const copy = strings.phase5.group;
const fields = [
  { key: 'name', label: copy.branchName },
  { key: 'shortName', label: copy.shortName },
  { key: 'city', label: copy.city },
] as const;
const schema = z.object({
  name: z.string().trim().min(1, copy.enterBranchName),
  shortName: z.string().trim().min(1, copy.enterShortName),
  city: z.string().trim().min(1, copy.enterCity),
});

export default function BranchEditModal({ branch, onClose }: { branch: Institution; onClose: () => void }) {
  const apply = useApply();
  const [values, setValues] = useState({ name: branch.name, shortName: branch.shortName, city: branch.city });
  const [errors, setErrors] = useState<Partial<Record<keyof typeof values, string>>>({});
  const [error, setError] = useState('');

  const save = () => {
    const parsed = schema.safeParse(values);
    setError('');
    if (!parsed.success) {
      const fieldErrors = z.flattenError(parsed.error).fieldErrors;
      setErrors({ name: fieldErrors.name?.[0], shortName: fieldErrors.shortName?.[0], city: fieldErrors.city?.[0] });
      return;
    }
    setErrors({});
    const result = apply((snap, now, actor) => updateInstitution(snap, branch.id, parsed.data, actor, now), copy.branchSaved);
    if (result.ok) onClose();
    else setError(result.error);
  };

  return (
    <Dialog open onClose={onClose} title={copy.editBranch}>
      <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); save(); }}>
        {fields.map(({ key, label }) => (
          <TextField key={key} label={label} required autoFocus={key === 'name'} value={values[key]} error={errors[key]}
            onChange={(value) => setValues((previous) => ({ ...previous, [key]: value }))} />
        ))}
        {error && <Alert tone="danger">{error}</Alert>}
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>{copy.cancel}</Button>
          <Button type="submit" variant="primary">{copy.save}</Button>
        </div>
      </form>
    </Dialog>
  );
}
