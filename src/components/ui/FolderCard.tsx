import { ArrowUpRight } from 'lucide-react';
import React from 'react';

export interface FolderCardProps {
  title: string;
  description?: string;
  itemCountLabel: string;
  tone: 'blue' | 'yellow' | 'mint' | 'slate';
  icon: React.ReactNode;
  onClick: () => void;
  actionLabel?: string;
}

const TONE_CLASSES: Record<
  FolderCardProps['tone'],
  {
    tab: string;
    body: string;
    border: string;
    iconBg: string;
    iconText: string;
  }
> = {
  blue: {
    tab: 'bg-[#E3ECFA]',
    body: 'bg-[#EEF4FD]',
    border: 'border-[#D5E2F7] group-hover:border-[#174EA6]/45',
    iconBg: 'bg-white',
    iconText: 'text-[#174EA6]',
  },
  yellow: {
    tab: 'bg-[#FBEEC7]',
    body: 'bg-[#FEF8E6]',
    border: 'border-[#F3DF9E] group-hover:border-[#D99A16]/55',
    iconBg: 'bg-white',
    iconText: 'text-[#0B1F45]',
  },
  mint: {
    tab: 'bg-[#DDF0E6]',
    body: 'bg-[#EDF7F2]',
    border: 'border-[#C8E4D6] group-hover:border-[#16865B]/45',
    iconBg: 'bg-white',
    iconText: 'text-[#16865B]',
  },
  slate: {
    tab: 'bg-[#E9EEF5]',
    body: 'bg-[#F5F7FA]',
    border: 'border-[#E5E9F0] group-hover:border-[#174EA6]/40',
    iconBg: 'bg-white',
    iconText: 'text-[#0B1F45]',
  },
};

export function FolderCard({
  title,
  description,
  itemCountLabel,
  tone,
  icon,
  onClick,
  actionLabel = 'Open folder',
}: FolderCardProps) {
  const styles = TONE_CLASSES[tone];

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${title} — ${itemCountLabel}`}
      className="group text-left w-full cursor-pointer transition-transform duration-[220ms] ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#174EA6] rounded-2xl"
    >
      {/* Signature Curved Folder Tab */}
      <div className="flex items-end">
        <div
          className={`h-3.5 w-24 rounded-t-xl border-t border-l border-r ${styles.tab} ${styles.border} border-b-0 transition-colors duration-200`}
        />
      </div>

      {/* Main Folder Body */}
      <div
        className={`relative rounded-b-2xl rounded-tr-2xl border ${styles.body} ${styles.border} px-5 py-4 transition-all duration-[220ms] shadow-[0_1px_2px_rgba(11,31,69,0.03)] group-hover:shadow-[0_8px_20px_rgba(11,31,69,0.07)]`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 pt-0.5">
            <p className="font-display text-sm font-semibold text-[#172033] leading-snug">
              {title}
            </p>
            {description && (
              <p className="text-xs text-[#667085] mt-1 line-clamp-1">{description}</p>
            )}
          </div>
          <span
            title={actionLabel}
            className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-white/85 border border-[#E5E9F0] text-[#667085] group-hover:text-[#174EA6] group-hover:border-[#174EA6]/35 transition-all duration-200 shrink-0"
          >
            <ArrowUpRight
              className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </span>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center justify-center w-7 h-7 rounded-full border border-[#E5E9F0] ${styles.iconBg} ${styles.iconText}`}
          >
            {icon}
          </span>
          <span className="text-xs font-medium text-[#667085] tabular-nums">
            {itemCountLabel}
          </span>
        </div>
      </div>
    </button>
  );
}
