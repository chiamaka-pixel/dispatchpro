// Server only. The visitor's address plus our shared secret, so Django can
// trust it. With no secret set, nothing is added and everything works as before.
export function visitorHeaders(request: Request): Record<string, string> {
  const secret = process.env.BFF_SHARED_SECRET;
  if (!secret) return {};

  const real = request.headers.get("x-real-ip")?.trim();
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = real || forwarded;
  if (!ip) return {};

  return { "X-BFF-Secret": secret, "X-Client-IP": ip };
}