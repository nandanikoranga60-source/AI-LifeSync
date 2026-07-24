/** Small display formatters for the biological-age feature. */

/** "+3.2 yrs" / "−1.5 yrs" with a real minus sign. */
export function signedYears(years: number): string {
  const rounded = Math.round(years * 10) / 10;
  const sign = rounded > 0 ? '+' : rounded < 0 ? '−' : '';
  return `${sign}${Math.abs(rounded)} yr${Math.abs(rounded) === 1 ? '' : 's'}`;
}

/** Whole-number-ish age label, e.g. "35.2". */
export function ageLabel(age: number): string {
  return (Math.round(age * 10) / 10).toString();
}

export function titleCase(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
