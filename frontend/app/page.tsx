import { redirect } from "next/navigation";

// The public homepage is not built yet. Until then, "/" goes to the login page.
export default function HomePage() {
  redirect("/login");
}