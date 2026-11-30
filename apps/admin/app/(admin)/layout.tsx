import type { ReactNode } from "react";
import { PracticeShell } from "@remi/practice/shell";

/**
 * The operator boundary. Every route in the console lives inside this group, so
 * the shell — and the session check beside it — is resolved once here rather
 * than page by page: a route that forgets to check cannot exist, because there
 * is nowhere for it to live outside the group. Server actions still guard
 * themselves — the layout guards what renders, not what can be called.
 *
 * The shell is `@remi/practice`'s: the product app shows the same one to a
 * practitioner (REM-217).
 */
const AdminLayout = ({ children }: { children: ReactNode }) => (
  <PracticeShell>{children}</PracticeShell>
);

export default AdminLayout;
