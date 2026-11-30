import { initials } from "@remi/services/shared";
import { Typography } from "@remi/ui/server";
import { shell } from "@remi/practice/routes";
import { MobileNav } from "./mobile-nav";
import { OperatorMenu } from "./operator-menu";

type Props = {
  /** From the session the layout resolved — strings, never the record. */
  operatorName: string;
  operatorEmail: string;
  operatorRoleLabel: string;
  canManageOperators: boolean;
};

/** Sticky, so the way out of a long patient page is always one reach away. */
export const PracticeHeader = ({
  operatorName,
  operatorEmail,
  operatorRoleLabel,
  canManageOperators,
}: Props) => (
  <header className="border-border bg-background/80 sticky top-0 z-30 flex h-14 items-center gap-3 border-b px-4 backdrop-blur-md md:px-8">
    <MobileNav canManageOperators={canManageOperators} />

    <Typography as="span" size="sm" tone="muted" className="hidden sm:inline">
      {shell.title}
    </Typography>

    <div className="ml-auto flex items-center gap-3">
      <OperatorMenu
        name={operatorName}
        initials={initials(operatorName)}
        email={operatorEmail}
        roleLabel={operatorRoleLabel}
      />
    </div>
  </header>
);
