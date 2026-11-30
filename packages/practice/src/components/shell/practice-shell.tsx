import type { ReactNode } from "react";
import { canManageOperators } from "@remi/services/shared";
import { requireOperator } from "@remi/practice/host";
import { teamControls } from "@remi/practice/routes";
import { roleLabels } from "../account/vocabulary";
import { PracticeHeader } from "./header";
import { PracticeSidebar } from "./sidebar";

/**
 * The operator boundary and the shell around it, for the layout of each app.
 * The layout guards what renders. Each server action calls the guard again,
 * because an action is an endpoint of its own.
 *
 * The team rows of the navigation show only where the app has team controls
 * (the console) and to an account that may use them.
 */
export const PracticeShell = async ({ children }: { children: ReactNode }) => {
  const operator = await requireOperator();
  const canManage = teamControls && canManageOperators(operator.role);

  return (
    <div className="min-h-dvh lg:pl-60">
      <PracticeSidebar canManageOperators={canManage} />
      <PracticeHeader
        operatorName={operator.name}
        operatorEmail={operator.email}
        operatorRoleLabel={roleLabels[operator.role]}
        canManageOperators={canManage}
      />
      <main id="content" className="px-4 py-8 md:px-8">
        {children}
      </main>
    </div>
  );
};
