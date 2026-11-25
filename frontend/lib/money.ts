// Shows an amount from Django, like "2500.5", as money: N2,500.50 with the naira sign.
// The naira sign is written as a code so no tool can damage it.
export function formatNaira(amount: string): string {
  const value = Number(amount);
  if (!Number.isFinite(value)) return amount;
  return `\u20A6${value.toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}