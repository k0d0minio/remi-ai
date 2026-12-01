"use client";

import { BadgeCheck, Undo2 } from "lucide-react";
import { useActionState, useState } from "react";
import { Button, Checkbox } from "@remi/ui";
import { Typography } from "@remi/ui/server";
import {
  setSkeletonVerifiedAction,
  type VerifySkeletonState,
} from "@/lib/skeletons/actions";

const initial: VerifySkeletonState = { error: null };

type Props = {
  skeletonKey: string;
  verified: boolean;
  /** The skeleton has an integrity problem: it cannot be verified. */
  blocked: boolean;
};

/**
 * The mark « vérifié » of a dish skeleton (REM-193). In production REMI
 * generates only from a verified skeleton. The practitioner ticks that she
 * read the whole skeleton, then presses the button. The same control removes
 * the mark.
 */
export const VerifySkeleton = ({ skeletonKey, verified, blocked }: Props) => {
  const [state, action, pending] = useActionState(
    setSkeletonVerifiedAction,
    initial,
  );
  const [reviewed, setReviewed] = useState(false);

  if (blocked && !verified) {
    return (
      <Typography size="sm" tone="muted">
        Ce canevas a un problème de cohérence. Il ne peut pas être vérifié
        avant sa correction.
      </Typography>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="key" value={skeletonKey} />
      <input type="hidden" name="verified" value={verified ? "false" : "true"} />

      {verified ? null : (
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <Checkbox
            name="reviewed"
            value="true"
            checked={reviewed}
            onCheckedChange={(checked) => setReviewed(checked === true)}
          />
          <Typography size="sm">
            J&apos;ai relu les emplacements, les quantités, les rapports, les
            profils de saveur et les étapes de chaque niveau.
          </Typography>
        </label>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {verified ? (
          <Button type="submit" size="sm" variant="ghost" disabled={pending}>
            <Undo2 aria-hidden="true" />
            Retirer la marque « vérifié »
          </Button>
        ) : (
          <Button type="submit" size="sm" disabled={pending || !reviewed}>
            <BadgeCheck aria-hidden="true" />
            Marquer comme vérifié
          </Button>
        )}
        {state.error ? (
          <Typography size="sm" className="text-error-text" role="alert">
            {state.error}
          </Typography>
        ) : null}
      </div>
    </form>
  );
};
