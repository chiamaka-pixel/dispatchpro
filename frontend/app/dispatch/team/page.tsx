import { InviteForm } from "../../../components/dispatch/invite-form";
import { PendingInvitations } from "../../../components/dispatch/pending-invitations";
import { TeamMembers } from "../../../components/dispatch/team-members";
import { requireUser } from "../../../lib/server/session";

export default async function TeamPage() {
  // Only company admins may invite people. Django checks this again.
  await requireUser(["admin"], "/dispatch");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text">Team</h1>
        <p className="mt-1 text-sm text-text-muted">
          Invite dispatchers and drivers to your company.
        </p>
      </div>
      <InviteForm />
      <TeamMembers />
      <PendingInvitations />
    </div>
  );
}