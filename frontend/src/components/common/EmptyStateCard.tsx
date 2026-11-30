import type { ReactNode } from 'react';
import { StatusBadge } from './StatusBadge';

interface EmptyStateCardProps {
  title: string;
  description: string;
  phaseNote?: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function EmptyStateCard({
  title,
  description,
  phaseNote = 'Phase 1 Foundation — No Active Data',
  icon,
  action,
}: EmptyStateCardProps) {
  return (
    <section
      aria-label={title}
      className="flex flex-col items-start justify-between gap-4 rounded-xl border border-dashed border-industrial-700 bg-industrial-900/70 p-6 sm:p-8"
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {icon ? (
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-industrial-700 bg-industrial-800 text-amber-400">
              {icon}
            </div>
          ) : null}
          <StatusBadge tone="neutral" label={phaseNote} />
        </div>
        <h2 className="text-lg font-semibold text-slate-100">{title}</h2>
        <p className="max-w-2xl text-sm leading-relaxed text-slate-400">
          {description}
        </p>
      </div>
      {action ? <div className="pt-1">{action}</div> : null}
    </section>
  );
}
