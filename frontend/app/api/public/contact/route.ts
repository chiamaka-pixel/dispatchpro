import { forwardPublic } from "../../../../lib/server/public-forward";

export function POST(request: Request) {
  return forwardPublic(request, "/contact/", [
    "name",
    "company",
    "contact",
    "message",
    "website",
  ]);
}