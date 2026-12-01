import { AlertCircle, CheckCircle2, Clock, FilePlus2 } from 'lucide-react';
import type { CaseStatus } from '../../types';

interface StatusBadgeProps {
  status: CaseStatus;
  size?: 'sm' | 'md';
  animateChange?: boolean;
}

const STATUS_MAP: Record<
  CaseStatus,
  {
    bg: string;
    border: string;
    text: string;
    iconColor: string;
    Icon: typeof FilePlus2;
  }
> = {
  'New Submission': {
    bg: 'bg-[#EEF4FD]',
    border: 'border-[#2873C8]/30',
    text: 'text-[#0B1F45]',
    iconColor: 'text-[#2873C8]',
    Icon: FilePlus2,
  },
  'Under Review': {
    bg: 'bg-[#FEF8E6]',
    border: 'border-[#D99A16]/35',
    text: 'text-[#0B1F45]',
    iconColor: 'text-[#B87D0A]',
    Icon: Clock,
  },
  'Additional Information Required': {
    bg: 'bg-[#FDF0F0]',
    border: 'border-[#D64545]/35',
    text: 'text-[#172033]',
    iconColor: 'text-[#D64545]',
    Icon: AlertCircle,
  },
  Resolved: {
    bg: 'bg-[#EDF7F2]',
    border: 'border-[#16865B]/30',
    text: 'text-[#0B1F45]',
    iconColor: 'text-[#16865B]',
    Icon: CheckCircle2,
  },
};

export function StatusBadge({ status, size = 'md', animateChange = false }: StatusBadgeProps) {
  const cfg = STATUS_MAP[status];
  const Icon = cfg.Icon;

  return (
    <span
      key={animateChange ? status : undefined}
      className={`inline-flex items-center gap-1.5 rounded-md border font-medium whitespace-nowrap shrink-0 transition-colors duration-200 ${
        animateChange ? 'animate-status-change' : ''
      } ${cfg.bg} ${cfg.border} ${cfg.text} ${
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs'
      }`}
    >
      <Icon className={`w-3.5 h-3.5 shrink-0 ${cfg.iconColor}`} aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
