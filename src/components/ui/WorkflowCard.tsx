import { MoreVertical } from 'lucide-react';
import React from 'react';

export interface WorkflowCardProps {
  metaText: string;
  title: string;
  subtitle?: string;
  headerTint: 'navy' | 'blue' | 'yellow' | 'soft';
  badgeIcon: React.ReactNode;
  footerLeft: React.ReactNode;
  footerRight?: React.ReactNode;
  onClick: () => void;
}

const HEADER_TINTS: Record<WorkflowCardProps['headerTint'], string> = {
  navy: 'bg-gradient-to-br from-[#0B1F45] via-[#133268] to-[#174EA6]',
  blue: 'bg-gradient-to-br from-[#174EA6] via-[#2873C8] to-[#5B9AE2]',
  yellow: 'bg-gradient-to-br from-[#F5E09B] via-[#F7EAAC] to-[#EEF4FD]',
  soft: 'bg-gradient-to-br from-[#DFE8F6] via-[#EEF4FD] to-[#F5F7FA]',
};

export function WorkflowCard({
  metaText,
  title,
  subtitle,
  headerTint,
  badgeIcon,
  footerLeft,
  footerRight,
  onClick,
}: WorkflowCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group text-left w-full bg-white rounded-2xl border border-[#E5E9F0] hover:border-[#174EA6]/45 overflow-hidden transition-all duration-150 shadow-[0_1px_3px_rgba(11,31,69,0.04)] hover:shadow-[0_6px_16px_rgba(11,31,69,0.07)] flex flex-col cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#174EA6]"
    >
      {/* Clean understated top band inspired by Floe reference */}
      <div className={`relative h-16 w-full ${HEADER_TINTS[headerTint]} shrink-0`}>
        {/* Recessed white corner action button */}
        <div className="absolute right-2.5 bottom-0 translate-y-1/2 w-8 h-8 rounded-full bg-white border border-[#E5E9F0] flex items-center justify-center text-[#667085] group-hover:text-[#174EA6] shadow-xs transition-colors">
          <MoreVertical className="w-3.5 h-3.5" aria-hidden="true" />
        </div>
      </div>

      {/* Card Body */}
      <div className="p-4 pt-4 flex-1 flex flex-col justify-between gap-4 w-full">
        <div>
          <p className="text-xs text-[#667085] pr-8 truncate">{metaText}</p>
          <h3 className="font-display text-sm font-semibold text-[#172033] mt-1 group-hover:text-[#174EA6] transition-colors line-clamp-1">
            {title}
          </h3>
          {subtitle && (
            <p className="text-xs text-[#667085] mt-1 line-clamp-2 leading-relaxed">
              {subtitle}
            </p>
          )}
        </div>

        <div className="pt-2 flex items-center justify-between gap-2 w-full">
          <div className="flex items-center gap-2 min-w-0 text-xs text-[#667085]">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#F5F7FA] border border-[#E5E9F0] text-[#0B1F45] shrink-0">
              {badgeIcon}
            </span>
            <span className="truncate">{footerLeft}</span>
          </div>
          {footerRight && <div className="shrink-0">{footerRight}</div>}
        </div>
      </div>
    </button>
  );
}
