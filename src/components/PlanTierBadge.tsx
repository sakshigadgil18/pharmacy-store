import { PLAN_DEFINITIONS } from '../data/facilities';
import { PlanTierId } from '../types/facility';

interface PlanTierBadgeProps {
  tier: PlanTierId;
}

export function PlanTierBadge({ tier }: PlanTierBadgeProps) {
  const plan = PLAN_DEFINITIONS[tier];

  const toneClasses: Record<PlanTierId, string> = {
    starter:
      'bg-light-surface-container-high text-light-on-surface-variant border border-light-outline-variant',
    pro: 'bg-light-secondary-container text-light-on-secondary-container',
    enterprise: 'bg-light-surface-container text-light-primary border border-light-outline-variant',
  };

  return (
    <span
      className={`inline-block px-gutter-sm py-gutter-xs rounded font-label text-label-sm whitespace-nowrap shrink-0 ${toneClasses[tier]}`}
    >
      {plan.badgeLabel}
    </span>
  );
}
