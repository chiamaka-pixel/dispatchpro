import type { ReactNode } from "react";

import { Providers } from "../../components/providers";

// Every page under /driver loads its data with TanStack Query, which needs
// this provider around it (the dispatcher area gets it from its shell).
export default function DriverLayout({ children }: { children: ReactNode }) {
  return <Providers>{children}</Providers>;
}