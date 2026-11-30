import { useEffect, useRef, useState } from 'react';

interface MetricPlaceholderCardProps {
  label: string;
  value: string;
  sublabel: string;
  accent?: 'lime' | 'teal' | 'neutral';
}

export function MetricPlaceholderCard({
  label,
  value,
  sublabel,
  accent = 'neutral',
}: MetricPlaceholderCardProps) {
  const previousValueRef = useRef<string>(value);
  const [changed, setChanged] = useState(false);

  useEffect(() => {
    if (previousValueRef.current !== value && previousValueRef.current !== '—') {
      setChanged(true);
      const timer = window.setTimeout(() => setChanged(false), 520);
      previousValueRef.current = value;
      return () => window.clearTimeout(timer);
    }
    previousValueRef.current = value;
    return undefined;
  }, [value]);

  const accentBar =
    accent === 'lime'
      ? 'bg-lime'
      : accent === 'teal'
        ? 'bg-teal'
        : 'bg-canvas-strong';

  return (
    <div
      className={`group relative overflow-hidden rounded-lg border border-canvas-border bg-white p-5 transition-colors hover:border-canvas-strong ${
        changed ? 'sw-kpi-changed' : ''
      }`}
    >
      <div className={`absolute inset-x-0 top-0 h-[2px] ${accentBar}`} aria-hidden="true" />
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-graphite-600">
        {label}
      </p>
      <p className="mt-2.5 font-mono text-3xl font-semibold tracking-tight text-graphite tabular-nums">
        {value}
      </p>
      <p className="mt-2 text-xs text-slate-500">{sublabel}</p>
    </div>
  );
}
