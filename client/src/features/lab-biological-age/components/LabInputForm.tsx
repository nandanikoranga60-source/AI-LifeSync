import { useMemo, useState } from 'react';
import { FlaskConical } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import { LAB_FIELD_GROUPS, type LabBiologicalAgeInput, type Sex } from '../types';

/**
 * Lab value entry form.
 *
 * Every biomarker is optional by design — the model imputes anything left blank,
 * so a user with only a basic panel still gets an estimate. Values are kept as
 * raw strings while typing (so a half-typed "1." isn't clobbered) and converted
 * on submit; blanks are omitted from the payload entirely rather than sent as
 * null, which is what tells the model to impute.
 */
export function LabInputForm({
  onSubmit,
  isSubmitting,
}: {
  onSubmit: (input: LabBiologicalAgeInput) => void;
  isSubmitting: boolean;
}) {
  const [age, setAge] = useState('');
  const [sex, setSex] = useState<Sex | ''>('');
  const [values, setValues] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  const filledCount = useMemo(
    () => Object.values(values).filter((v) => v.trim() !== '').length,
    [values],
  );

  const setField = (key: string, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => (prev[key] ? { ...prev, [key]: '' } : prev));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};

    const ageNum = Number(age);
    if (!age.trim() || Number.isNaN(ageNum)) nextErrors.age = 'Enter your age.';
    else if (ageNum < 20 || ageNum > 84) nextErrors.age = 'This model covers ages 20–84.';
    if (!sex) nextErrors.sex = 'Select an option.';

    const payload: Record<string, unknown> = { age: ageNum, sex };

    for (const group of LAB_FIELD_GROUPS) {
      for (const field of group.fields) {
        const raw = values[field.key]?.trim();
        if (!raw) continue; // omitted -> the model imputes it
        const num = Number(raw);
        if (Number.isNaN(num)) {
          nextErrors[field.key] = 'Enter a number.';
        } else if (num < field.min || num > field.max) {
          nextErrors[field.key] = `Expected ${field.min}–${field.max}.`;
        } else {
          payload[field.key] = num;
        }
      }
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      document.querySelector('[aria-invalid="true"]')?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
      return;
    }
    onSubmit(payload as unknown as LabBiologicalAgeInput);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <Card>
        <h2 className="text-base font-semibold text-ink-900 dark:text-white">About you</h2>
        <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">
          Required. Everything after this is optional.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Input
            label="Age"
            type="number"
            inputMode="numeric"
            min={20}
            max={84}
            value={age}
            onChange={(e) => setAge(e.target.value)}
            error={errors.age}
            suffix="yrs"
            placeholder="52"
          />

          <fieldset>
            <legend className="mb-1.5 block text-sm font-medium text-ink-700 dark:text-ink-200">
              Sex
            </legend>
            <div className="flex gap-2">
              {(['male', 'female'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => {
                    setSex(option);
                    setErrors((prev) => ({ ...prev, sex: '' }));
                  }}
                  aria-pressed={sex === option}
                  className={cn(
                    'h-11 flex-1 rounded-xl border text-sm font-medium capitalize transition',
                    sex === option
                      ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-300'
                      : 'border-ink-300 text-ink-600 hover:bg-ink-50 dark:border-ink-700 dark:text-ink-300 dark:hover:bg-ink-800',
                  )}
                >
                  {option}
                </button>
              ))}
            </div>
            {errors.sex ? <p className="mt-1.5 text-sm text-danger">{errors.sex}</p> : null}
            <p className="mt-1.5 text-xs text-ink-500 dark:text-ink-400">
              The model was trained on NHANES, which records sex as male/female only.
            </p>
          </fieldset>
        </div>
      </Card>

      {LAB_FIELD_GROUPS.map((group) => (
        <Card key={group.title}>
          <h2 className="text-base font-semibold text-ink-900 dark:text-white">{group.title}</h2>
          <p className="mt-1 text-sm text-ink-500 dark:text-ink-400">{group.description}</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {group.fields.map((field) => (
              <Input
                key={field.key}
                label={field.label}
                type="number"
                inputMode="decimal"
                step={field.step}
                min={field.min}
                max={field.max}
                suffix={field.unit}
                placeholder={field.placeholder}
                value={values[field.key] ?? ''}
                onChange={(e) => setField(field.key, e.target.value)}
                error={errors[field.key]}
              />
            ))}
          </div>
        </Card>
      ))}

      <div className="flex flex-col items-center gap-3">
        <Button
          type="submit"
          variant="gradient"
          size="lg"
          loading={isSubmitting}
          leftIcon={<FlaskConical className="h-4 w-4" />}
        >
          Calculate my lab-based age
        </Button>
        <p className="text-xs text-ink-500 dark:text-ink-400">
          {filledCount === 0
            ? 'You can submit with age and sex alone — the rest will be estimated.'
            : `${filledCount} biomarker${filledCount === 1 ? '' : 's'} provided. The rest will be estimated.`}
        </p>
      </div>
    </form>
  );
}
