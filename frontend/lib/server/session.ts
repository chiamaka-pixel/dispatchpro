import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { ApiError, apiFetch } from "../api";
import { homePathForRole, type Role } from "../roles";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "./cookies";

// What /auth/me/ returns (see backend UserSerializer).
// Hand-written for now. Replace with generated API types later.
export type CurrentUser = {
  id: string | number;
  email: string;
  full_name: string;
  phone: string;
  role: Role;
  company: { name: string } | null;
};

// Returns the signed-in user, or null if nobody is signed in.
// `cache` means that within one page load the backend is asked only once,
// even if the layout and the page both call this.
export const getCurrentUser = cache(
  async (): Promise<CurrentUser | null> => {
    const cookieStore = await cookies();
    const access = cookieStore.get(ACCESS_COOKIE)?.value;
    if (!access) return null;

    try {
      return await apiFetch<CurrentUser>("/auth/me/", { token: access });
    } catch (error) {
      // A rejected token means "not signed in". Anything else (backend off,
      // waking up, a 500) is an outage: we must NOT sign the person out.
      if (error instanceof ApiError && error.status === 401) return null;
      throw error;
    }
  },
);

// Use at the top of a protected page. `returnTo` is the page's own address.
// No user: try to renew the login, or go to /login.
// Wrong role: go to that role's own area.
export async function requireUser(
  allowed: Role[] | undefined,
  returnTo: string,
): Promise<CurrentUser> {
  const user = await getCurrentUser();

  if (!user) {
    // The access cookie may just have expired. If we still hold a
    // refresh cookie, ask the front desk for a new access cookie.
    const cookieStore = await cookies();
    if (cookieStore.get(REFRESH_COOKIE)?.value) {
      redirect(`/api/session/refresh?next=${encodeURIComponent(returnTo)}`);
    }
    redirect("/login");
  }

  if (allowed && !allowed.includes(user.role)) {
    redirect(homePathForRole(user.role) ?? "/login");
  }
  return user;
}