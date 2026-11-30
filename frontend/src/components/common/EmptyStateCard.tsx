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
  phaseNote = 'No Records Found',
  icon,
  action,
}: EmptyStateCardProps) {
  return (
    <section
      aria-label={title}
      className="sw-engineering-grid flex flex-col items-start justify-between gap-4 rounded-lg border border-dashed border-canvas-strong bg-canvas/70 p-6 sm:p-8"
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {icon ? (
            <div className="flex h-10 w-10 items-center justify-center rounded-md border border-canvas-border bg-white text-graphite">
              {icon}
            </div>
          ) : null}
          <StatusBadge tone="neutral" label={phaseNote} />
        </div>
        <h2 className="text-base font-semibold text-graphite">{title}</h2>
        <p className="max-w-2xl text-sm leading-relaxed text-graphite-600">
          {description}
        </p>
      </div>
      {action ? <div className="pt-1">{action}</div> : null}
    </section>
  );
}
