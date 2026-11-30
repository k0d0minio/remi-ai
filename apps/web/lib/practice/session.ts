import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import {
  createSessionToken,
  env,
  getOperator,
  operatorActor,
  recordAuditEvent,
  SESSION_TTL_SECONDS,
  verifySessionToken,
  type Actor,
  type AuditAction,
  type Operator,
} from "@remi/services/server";
import { operatorAuditEvent } from "@remi/practice/audit";
import type { AuditTarget } from "@remi/practice/contract";
import { ensureDatabase } from "@/lib/database";
import { practiceHref, signInHref } from "./routes";

/**
 * The operator session of the product app (REM-217): a practitioner signs in
 * here with the account the console made. The token is the console's
 * (`createSessionToken`), in a cookie of this app's own name: on localhost the
 * two apps share the cookies of one host, and the console's session must not
 * open this one.
 *
 * This app has no team controls. The actor never carries an admin open, so an
 * admin account reads its own files only, like a practitioner.
 */
export const OPERATOR_SESSION_COOKIE = "remi-operator-session";

/** Where a signed-in operator starts. */
export const operatorLandingHref = practiceHref("/patients");

export const getOperatorSession = cache(async (): Promise<Operator | null> => {
  const store = await cookies();
  const token = store.get(OPERATOR_SESSION_COOKIE)?.value;
  if (!token) {
    return null;
  }
  const operatorId = verifySessionToken(token);
  if (!operatorId) {
    return null;
  }
  ensureDatabase();
  return getOperator(operatorId);
});

export const requireOperator = async (): Promise<Operator> => {
  const operator = await getOperatorSession();
  if (!operator) {
    redirect(signInHref);
  }
  return operator;
};

/** No team control on this app: an admin is sent to its patients. */
export const requireAdmin = async (): Promise<Operator> => {
  await requireOperator();
  redirect(operatorLandingHref);
};

export const actorOf = async (operator: Operator): Promise<Actor> =>
  operatorActor(operator, []);

export const requireActor = cache(async (): Promise<Actor> =>
  actorOf(await requireOperator()),
);

export const setSessionCookie = async (operatorId: string) => {
  const store = await cookies();
  store.set(OPERATOR_SESSION_COOKIE, createSessionToken(operatorId), {
    httpOnly: true,
    secure: env().NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
};

export const clearSession = async () => {
  const store = await cookies();
  store.delete(OPERATOR_SESSION_COOKIE);
};

/** No admin open on this app. The call is refused, never silently kept. */
export const setOpenGrantCookie = async (
  _operatorId: string,
  _patientId: string,
): Promise<void> => {
  throw new Error("the product app has no admin open (REM-217)");
};

/** The audit trail of an operator act on this app: the console's row. */
export const audit = async (
  operator: Operator | null,
  action: AuditAction,
  target?: AuditTarget,
): Promise<void> => {
  ensureDatabase();
  await recordAuditEvent(operatorAuditEvent(operator, action, target));
};
