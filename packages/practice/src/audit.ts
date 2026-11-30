import type { AuditAction, Operator } from "@remi/services/server";
import type { AuditTarget } from "./contract";

/**
 * The row of one operator act, as `recordAuditEvent` takes it. Each app's
 * `audit()` builds it here, so that the console and the product app write the
 * same row for the same act. An action never assembles the actor by hand:
 * a missing field would make a row that reads as anonymous.
 */
export const operatorAuditEvent = (
  operator: Operator | null,
  action: AuditAction,
  target?: AuditTarget,
) => ({
  actor: operator
    ? { id: operator.id, email: operator.email, name: operator.name }
    : null,
  action,
  targetType: target?.type,
  targetId: target?.id,
  targetLabel: target?.label,
  detail: target?.detail,
});
