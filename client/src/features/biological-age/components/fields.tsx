import { Controller, useFormContext, type FieldPath } from 'react-hook-form';
import type { AssessmentFormValues } from '../schemas/assessment.schema';
import {
  CheckboxCard,
  NumberInput,
  RadioGroup,
  SelectInput,
  Slider,
  type CheckboxCardProps,
  type NumberInputProps,
  type RadioGroupProps,
  type SelectInputProps,
  type SliderProps,
} from './inputs';

/**
 * React Hook Form adapters: bind the pure input primitives to a field `name`.
 * The primitives stay RHF-agnostic and reusable; these connectors add form
 * wiring + error surfacing so the step components read declaratively.
 */

type Name = FieldPath<AssessmentFormValues>;

export function NumberField({ name, ...rest }: { name: Name } & Omit<NumberInputProps, 'value' | 'onChange' | 'onBlur' | 'error'>) {
  const { control } = useFormContext<AssessmentFormValues>();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <NumberInput
          {...rest}
          value={field.value as number | undefined}
          onChange={field.onChange}
          onBlur={field.onBlur}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}

export function SelectField({ name, ...rest }: { name: Name } & Omit<SelectInputProps, 'value' | 'onChange' | 'onBlur' | 'error'>) {
  const { control } = useFormContext<AssessmentFormValues>();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <SelectInput {...rest} value={(field.value as string) ?? ''} onChange={field.onChange} onBlur={field.onBlur} error={fieldState.error?.message} />
      )}
    />
  );
}

export function RadioField({ name, ...rest }: { name: Name } & Omit<RadioGroupProps, 'value' | 'onChange' | 'error'>) {
  const { control } = useFormContext<AssessmentFormValues>();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <RadioGroup {...rest} value={(field.value as string) ?? ''} onChange={field.onChange} error={fieldState.error?.message} />
      )}
    />
  );
}

export function SliderField({ name, ...rest }: { name: Name } & Omit<SliderProps, 'value' | 'onChange' | 'error'>) {
  const { control } = useFormContext<AssessmentFormValues>();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Slider {...rest} value={(field.value as number) ?? rest.min} onChange={field.onChange} error={fieldState.error?.message} />
      )}
    />
  );
}

export function CheckboxField({ name, ...rest }: { name: Name } & Omit<CheckboxCardProps, 'checked' | 'onChange'>) {
  const { control } = useFormContext<AssessmentFormValues>();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => <CheckboxCard {...rest} checked={!!field.value} onChange={field.onChange} />}
    />
  );
}
