"use server";

import { revalidatePath } from "next/cache";
import { setSkeletonVerified } from "@remi/services/server";
import { userMessage } from "@remi/services/shared";
import { requireOperator } from "@/lib/auth/session";
import { ensureDatabase } from "@/lib/database";

/**
 * The one act that marks a dish skeleton « vérifié », and the act that
 * removes the mark (REM-193). The action checks the console session again:
 * an action is an endpoint of its own. The service checks the role and the
 * skeleton, and writes the audit event itself: this action writes no second
 * event.
 */

export type VerifySkeletonState = { error: string | null };

const NOT_SAVED =
  "L'enregistrement a échoué. Rien n'a été enregistré : réessayez.";

export const setSkeletonVerifiedAction = async (
  _previous: VerifySkeletonState,
  formData: FormData,
): Promise<VerifySkeletonState> => {
  const operator = await requireOperator();
  ensureDatabase();
  const key = String(formData.get("key") ?? "");
  const verified = formData.get("verified") === "true";
  // The tick is the deliberate part of the act. A post without it is refused.
  if (verified && formData.get("reviewed") !== "true") {
    return {
      error: "Cochez la case pour confirmer que vous avez relu le canevas.",
    };
  }
  let result;
  try {
    result = await setSkeletonVerified(operator, key, verified);
  } catch (cause) {
    console.error("[skeletons] the verification failed", cause);
    return { error: NOT_SAVED };
  }
  if (!result.ok) {
    return { error: userMessage(result) };
  }
  revalidatePath("/skeletons");
  revalidatePath(`/skeletons/${key}`);
  return { error: null };
};
