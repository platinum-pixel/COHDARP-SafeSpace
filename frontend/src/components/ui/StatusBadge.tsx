import { AlertCircle, CheckCircle2, Clock, FilePlus2 } from 'lucide-react';
import type { CaseStatus } from '../../types';

interface StatusBadgeProps {
  status: CaseStatus;
  size?: 'sm' | 'md';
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
    bg: 'bg-[#F0EEFE]',
    border: 'border-[#7C6FF0]/35',
    text: 'text-[#1A2A4A]',
    iconColor: 'text-[#5B4EDB]',
    Icon: FilePlus2,
  },
  'Under Review': {
    bg: 'bg-[#E6F8F6]',
    border: 'border-[#2EC4B6]/45',
    text: 'text-[#1A2A4A]',
    iconColor: 'text-[#158A7E]',
    Icon: Clock,
  },
  'Additional Information Required': {
    bg: 'bg-[#FFF4E8]',
    border: 'border-[#FF9F45]/50',
    text: 'text-[#1A2A4A]',
    iconColor: 'text-[#C4660E]',
    Icon: AlertCircle,
  },
  Resolved: {
    bg: 'bg-[#F7F8FA]',
    border: 'border-[#D9DEE5]',
    text: 'text-[#1A2A4A]',
    iconColor: 'text-[#1A2A4A]',
    Icon: CheckCircle2,
  },
};

export function StatusBadge({ status, size = 'md' }: StatusBadgeProps) {
  const cfg = STATUS_MAP[status];
  const Icon = cfg.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border font-medium whitespace-nowrap shrink-0 ${cfg.bg} ${cfg.border} ${cfg.text} ${
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs'
      }`}
    >
      <Icon className={`w-3.5 h-3.5 shrink-0 ${cfg.iconColor}`} aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
