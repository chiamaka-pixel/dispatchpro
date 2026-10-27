"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { logout } from "../lib/api";

export function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    try {
      await logout();
      router.push("/login");
      router.refresh();
    } catch {
      // If logging out failed, stay here and let the person try again.
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className="min-h-11 rounded-md border border-border px-4 text-sm font-semibold text-text disabled:opacity-60"
    >
      {loading ? "Logging out..." : "Log out"}
    </button>
  );
}