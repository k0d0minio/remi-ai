import type { ReactNode } from "react";
import { PracticeShell } from "@remi/practice/shell";

/**
 * The practitioner's space (REM-217). The operator boundary of this app: the
 * shell resolves the operator session and sends a visitor without one to the
 * sign-in. Each server action checks the session again.
 *
 * The pages are `@remi/practice`'s: the console renders the same ones. The
 * invitation page is outside this group, because its reader has no session
 * yet.
 */
const PractitionerLayout = ({ children }: { children: ReactNode }) => (
  <PracticeShell>{children}</PracticeShell>
);

export default PractitionerLayout;
