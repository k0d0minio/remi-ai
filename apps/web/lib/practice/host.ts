import type { PracticeHost } from "@remi/practice/contract";
import { ensureAuthProvider } from "@/lib/auth/provider";
import { ensureDatabase } from "@/lib/database";
import { fileStoreReady } from "@/lib/files";
import { mailerReady } from "@/lib/mailer";
import {
  actorOf,
  audit,
  clearSession,
  getOperatorSession,
  requireActor,
  requireAdmin,
  requireOperator,
  setOpenGrantCookie,
  setSessionCookie,
} from "./session";

/**
 * The product app's answer to `@remi/practice/host` (`tsconfig.json` and
 * `next.config.ts` map the name to this file). The session is the operator
 * session of `session.ts`. The seams are the ones this app registers for its
 * patients already.
 */
const authProviderReady = () => ensureAuthProvider() !== null;

export {
  actorOf,
  audit,
  authProviderReady,
  clearSession,
  ensureDatabase,
  fileStoreReady,
  getOperatorSession,
  mailerReady,
  requireActor,
  requireAdmin,
  requireOperator,
  setOpenGrantCookie,
  setSessionCookie,
};

/** The compile-time check that this file keeps the contract. */
export const host = {
  actorOf,
  audit,
  authProviderReady,
  clearSession,
  ensureDatabase,
  fileStoreReady,
  getOperatorSession,
  mailerReady,
  requireActor,
  requireAdmin,
  requireOperator,
  setOpenGrantCookie,
  setSessionCookie,
} satisfies PracticeHost;
