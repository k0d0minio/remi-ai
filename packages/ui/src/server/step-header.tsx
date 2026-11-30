import type { ReactNode } from "react";
import { cn } from "../lib/utils";
import { Progress } from "./progress";
import { Typography } from "./typography";

type HeaderProps = {
  title: string;
  /** A line under the title. The caller shows it where it fits, often on the first step only. */
  intro?: string;
  /** 1-based. */
  current: number;
  total: number;
  /** « Étape 2 sur 6 ». The design system has no language, so the caller gives the words. */
  stepLabel: string;
  /** What the bar is about, for assistive technology. */
  progressLabel: string;
  className?: string;
};

/**
 * The head of one step of a guided journey: the title, the progress bar and
 * « Étape X sur N » (REM-156). The patient's questionnaire and the
 * practitioner's use it (REM-218), so the two read the same.
 */
export const StepHeader = ({
  title,
  intro,
  current,
  total,
  stepLabel,
  progressLabel,
  className,
}: HeaderProps) => (
  <header className={cn("flex flex-col gap-3", className)}>
    <Typography as="h1" size="2xl" weight="semibold">
      {title}
    </Typography>
    {intro ? (
      <Typography as="p" size="base" tone="muted">
        {intro}
      </Typography>
    ) : null}
    <div className="flex flex-col gap-2">
      <Progress
        value={(current / total) * 100}
        label={progressLabel}
        aria-valuetext={stepLabel}
      />
      <Typography as="p" size="sm" tone="muted">
        {stepLabel}
      </Typography>
    </div>
  </header>
);

type ActionsProps = {
  /**
   * The one primary action of the screen: a `Button` (primary, `lg`). The
   * block gives it the full width of the form.
   */
  primary: ReactNode;
  /** The secondary actions under it, as discreet text links. */
  links?: ReactNode;
};

/**
 * The actions under a step (REM-156): the primary action at the full width of
 * the form, and the secondary actions under it, centred. Every step and the
 * end screen use this block, so the actions stay at the same place.
 */
export const StepActions = ({ primary, links }: ActionsProps) => (
  <div className="flex flex-col gap-2 [&>*:first-child]:w-full">
    {primary}
    {links ? (
      <div className="flex flex-wrap items-center justify-center gap-x-6">
        {links}
      </div>
    ) : null}
  </div>
);
