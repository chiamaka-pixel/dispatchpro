import { Suspense } from "react";

import { AcceptInviteForm } from "../../../components/auth/accept-invite-form";

export default function AcceptInvitePage() {
  return (
    <Suspense fallback={null}>
      <AcceptInviteForm />
    </Suspense>
  );
}