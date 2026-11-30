"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  acceptInvitation,
  changeOperatorPassword,
  getInvitationByToken,
  setOperatorQuestionnaireQuestion,
  updateOperatorName,
} from "@remi/services/server";
import {
  QUESTIONNAIRE_QUESTION_MAX,
  userMessage,
} from "@remi/services/shared";
import {
  audit,
  ensureDatabase,
  requireOperator,
  setSessionCookie,
} from "@remi/practice/host";
import { invitationRoles, practiceHref } from "@remi/practice/routes";

/**
 * The operator's own account, and the acceptance of an invitation. Each
 * action reaches only the account of the caller. The team actions (invite,
 * revoke, role, remove) stay in the console: `apps/admin/lib/operators`.
 */

const field = (formData: FormData, name: string) =>
  String(formData.get(name) ?? "");

export type AcceptFormState = { error: string | null };

/**
 * The one action here with no operator guard, because it is how someone stops
 * being a stranger: the token IS the credential. The email and the role come
 * from the invitation rather than the form, so a posted `role` field cannot
 * turn an operator invite into an admin account.
 *
 * An app accepts only the roles of `invitationRoles`: the product app accepts
 * a practitioner, never an admin (REM-217). The check reads the invitation
 * before the acceptance spends the token.
 */
export const acceptInvitationAction = async (
  _previous: AcceptFormState,
  formData: FormData,
): Promise<AcceptFormState> => {
  ensureDatabase();
  const token = field(formData, "token");
  const invitation = await getInvitationByToken(token);
  if (!invitation.ok) {
    return { error: userMessage(invitation) };
  }
  if (!invitationRoles.includes(invitation.data.role)) {
    return { error: "cette invitation s'ouvre dans la console" };
  }
  const result = await acceptInvitation(token, {
    name: field(formData, "name"),
    password: field(formData, "password"),
  });
  if (!result.ok) {
    return { error: userMessage(result) };
  }
  await audit(result.data, "operator.joined", {
    type: "operator",
    id: result.data.id,
    label: result.data.email,
  });
  await setSessionCookie(result.data.id);
  redirect(practiceHref("/patients"));
};

export type AccountFormState = { error: string | null; saved: boolean };

export const updateAccountNameAction = async (
  _previous: AccountFormState,
  formData: FormData,
): Promise<AccountFormState> => {
  const operator = await requireOperator();
  ensureDatabase();
  const result = await updateOperatorName(operator.id, field(formData, "name"));
  if (!result.ok) {
    return { error: userMessage(result), saved: false };
  }
  revalidatePath(practiceHref("/account"));
  // The console's team list shows the name too. On the app the path does
  // not exist, and the call does nothing.
  revalidatePath("/team");
  return { error: null, saved: true };
};

/**
 * Sets, changes or clears your own free question for your patients
 * (REM-161). An empty field clears it.
 */
export const updateQuestionnaireQuestionAction = async (
  _previous: AccountFormState,
  formData: FormData,
): Promise<AccountFormState> => {
  const operator = await requireOperator();
  ensureDatabase();
  const result = await setOperatorQuestionnaireQuestion(
    operator.id,
    field(formData, "question"),
  );
  if (!result.ok) {
    return {
      error:
        result.error === "invalid_input"
          ? `La question compte au plus ${QUESTIONNAIRE_QUESTION_MAX} caractères.`
          : userMessage(result),
      saved: false,
    };
  }
  revalidatePath(practiceHref("/account"));
  return { error: null, saved: true };
};

export const changePasswordAction = async (
  _previous: AccountFormState,
  formData: FormData,
): Promise<AccountFormState> => {
  const operator = await requireOperator();
  ensureDatabase();
  if (field(formData, "password") !== field(formData, "confirmation")) {
    return {
      error: "les deux mots de passe ne correspondent pas",
      saved: false,
    };
  }
  const result = await changeOperatorPassword(
    operator.id,
    field(formData, "currentPassword"),
    field(formData, "password"),
  );
  if (!result.ok) {
    return { error: userMessage(result), saved: false };
  }
  return { error: null, saved: true };
};
