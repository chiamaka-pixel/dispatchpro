// Nigerian mobile numbers. Accepts 0801 234 5678, 08012345678,
// 2348012345678 and +2348012345678 (spaces and dashes are allowed).
// Returns +234XXXXXXXXXX, or null if it is not a valid mobile number.
const LOCAL = /^0([789][01]\d{8})$/;
const INTERNATIONAL = /^234([789][01]\d{8})$/;

export function normalizePhone(input: string): string | null {
  const cleaned = input.replace(/[\s-]/g, "").replace(/^\+/, "");
  const match = LOCAL.exec(cleaned) ?? INTERNATIONAL.exec(cleaned);
  return match ? `+234${match[1]}` : null;
}