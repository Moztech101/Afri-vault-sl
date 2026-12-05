// Sierra Leone's new leone (NLe). 1 NLe = 1,000 old leones.
export const CURRENCY = "NLe";

export function nle(value: any): string {
  const x = Number(value) || 0;
  const hasCents = Math.abs(x - Math.round(x)) > 0.004;
  const text = x.toLocaleString(undefined, hasCents ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 0 });
  return `${CURRENCY} ${text}`;
}
