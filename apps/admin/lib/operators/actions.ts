"use server";

import { revalidatePath } from "next/cache";
import {
  createInvitation,
  deleteOperator,
  operatorInvitationEmail,
  revokeInvitation,
  sendEmail,
  setOperatorRole,
} from "@remi/services/server";
import {
  appHref,
  operatorRoles,
  userMessage,
  type OperatorRoleName,
} from "@remi/services/shared";
import { practitionerInvitationPath } from "@remi/practice/invitation";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth/session";
import { ensureDatabase } from "@/lib/database";
import { mailerReady } from "@/lib/mailer";

/**
 * Team management. Every action re-asserts `requireAdmin` before touching
 * anything: the page decides what renders, an action is an endpoint of its
 * own. The actions on your own account, and the acceptance of an invitation,
 * are in `@remi/practice` (`lib/account/actions.ts`): the product app has
 * them too.
 */

const field = (formData: FormData, name: string) =>
  String(formData.get(name) ?? "");

const asRole = (value: string): OperatorRoleName =>
  (operatorRoles as readonly string[]).includes(value)
    ? (value as OperatorRoleName)
    : "practitioner";

export type InviteFormState = {
  error: string | null;
  /** Present on success — the link is shown whether or not the mail went out. */
  invited: {
    email: string;
    url: string;
    emailed: boolean;
  } | null;
};

/**
 * Issues an invitation and, where this deployment can send mail, emails it.
 *
 * The link comes back either way. A send that fails must not lose the only way
 * into the console — the inviter can always paste the link into a message
 * themselves, which is also the answer when the mail lands in a spam folder.
 */
export const inviteOperatorAction = async (
  _previous: InviteFormState,
  formData: FormData,
): Promise<InviteFormState> => {
  const operator = await requireAdmin();
  ensureDatabase();

  const issued = await createInvitation(
    {
      email: field(formData, "email"),
      name: field(formData, "name"),
      role: asRole(field(formData, "role")),
    },
    operator.email,
  );
  if (!issued.ok) {
    return { error: userMessage(issued), invited: null };
  }

  const { invitation, token } = issued.data;
  // A practitioner works in the product app (REM-217): its link opens there.
  // An admin account is for the console, so its link stays here.
  const url =
    invitation.role === "practitioner"
      ? appHref("web", practitionerInvitationPath(token))
      : appHref("admin", `/invitation/${token}`);

  let emailed = false;
  if (mailerReady()) {
    try {
      await sendEmail({
        to: invitation.email,
        ...operatorInvitationEmail({
          name: invitation.name,
          inviterName: operator.name,
          url,
          expiresAt: invitation.expiresAt,
          place:
            invitation.role === "practitioner"
              ? "practitioner_space"
              : "console",
        }),
      });
      emailed = true;
    } catch (cause) {
      // Not an error the inviter has to act on: the link below still works.
      console.error("[invite] the invitation email could not be sent", cause);
    }
  }

  await audit(operator, "operator.invited", {
    type: "operator",
    id: invitation.id,
    label: invitation.email,
    detail: emailed ? "invitation envoyée par email" : "lien à transmettre",
  });
  revalidatePath("/team");

  return { error: null, invited: { email: invitation.email, url, emailed } };
};

export const revokeInvitationAction = async (formData: FormData) => {
  const operator = await requireAdmin();
  ensureDatabase();
  const id = field(formData, "id");
  const email = field(formData, "email");
  const revoked = await revokeInvitation(id);
  if (revoked.ok) {
    await audit(operator, "operator.invite_revoked", {
      type: "operator",
      id,
      label: email,
    });
  }
  revalidatePath("/team");
};

export type OperatorActionState = { error: string | null };

export const setOperatorRoleAction = async (
  _previous: OperatorActionState,
  formData: FormData,
): Promise<OperatorActionState> => {
  const operator = await requireAdmin();
  ensureDatabase();
  const id = field(formData, "id");
  const role = asRole(field(formData, "role"));
  const result = await setOperatorRole(id, role);
  if (!result.ok) {
    return { error: userMessage(result) };
  }
  await audit(operator, "operator.role_changed", {
    type: "operator",
    id,
    label: result.data.email,
    detail: role,
  });
  revalidatePath("/team");
  return { error: null };
};

export const removeOperatorAction = async (
  _previous: OperatorActionState,
  formData: FormData,
): Promise<OperatorActionState> => {
  const operator = await requireAdmin();
  ensureDatabase();
  const id = field(formData, "id");
  const email = field(formData, "email");
  if (id === operator.id) {
    return {
      error: "vous ne pouvez pas supprimer votre propre compte",
    };
  }
  const result = await deleteOperator(id);
  if (!result.ok) {
    return { error: userMessage(result) };
  }
  await audit(operator, "operator.removed", {
    type: "operator",
    id,
    label: email,
  });
  revalidatePath("/team");
  return { error: null };
};
