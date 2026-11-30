import {
  recordAuditEvent,
  type AuditAction,
  type Operator,
} from "@remi/services/server";
import { operatorAuditEvent } from "@remi/practice/audit";
import type { AuditTarget } from "@remi/practice/contract";
import { ensureDatabase } from "@/lib/database";

/**
 * The console's one way of writing to the audit trail.
 *
 * It exists so an action never has to assemble an actor by hand: the operator
 * it already resolved for its own guard is the actor, and forgetting a field
 * would quietly produce a row that reads as anonymous. `recordAuditEvent`
 * swallows its own failures by design — see the service — so this returns
 * nothing and no caller branches on it.
 */
export const audit = async (
  operator: Operator | null,
  action: AuditAction,
  target?: AuditTarget,
): Promise<void> => {
  ensureDatabase();
  await recordAuditEvent(operatorAuditEvent(operator, action, target));
};
