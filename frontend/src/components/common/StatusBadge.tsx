export type StatusTone =
  | 'connected'
  | 'degraded'
  | 'disconnected'
  | 'not_implemented'
  | 'info'
  | 'neutral';

interface StatusBadgeProps {
  tone: StatusTone;
  label: string;
  highContrast?: boolean;
  darkSurface?: boolean;
  livePulse?: boolean;
}

const LIGHT_TONE_CLASSES: Record<StatusTone, string> = {
  connected: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  degraded: 'border-amber-200 bg-amber-50 text-amber-800',
  disconnected: 'border-red-200 bg-red-50 text-red-800',
  not_implemented: 'border-amber-200 bg-amber-50 text-amber-800',
  info: 'border-teal/40 bg-teal-soft text-teal-ink',
  neutral: 'border-canvas-border bg-canvas-subtle text-graphite-700',
};

const DARK_TONE_CLASSES: Record<StatusTone, string> = {
  connected: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300',
  degraded: 'border-amber-400/50 bg-amber-500/15 text-amber-200',
  disconnected: 'border-red-400/50 bg-red-500/15 text-red-200',
  not_implemented: 'border-amber-400/50 bg-amber-500/15 text-amber-200',
  info: 'border-teal/50 bg-teal/15 text-teal',
  neutral: 'border-graphite-700 bg-graphite-800 text-slate-200',
};

const DOT_CLASSES: Record<StatusTone, string> = {
  connected: 'bg-emerald-500',
  degraded: 'bg-amber-500',
  disconnected: 'bg-red-500',
  not_implemented: 'bg-amber-500',
  info: 'bg-teal',
  neutral: 'bg-slate-400',
};

export function StatusBadge({
  tone,
  label,
  highContrast = false,
  darkSurface = false,
  livePulse = false,
}: StatusBadgeProps) {
  const palette = darkSurface || highContrast ? DARK_TONE_CLASSES : LIGHT_TONE_CLASSES;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium tracking-tight transition-colors ${
        palette[tone]
      } ${highContrast ? 'border-2 px-3 py-1.5 text-sm font-semibold' : ''}`}
    >
      <span className="relative flex h-2 w-2 items-center justify-center" aria-hidden="true">
        {livePulse ? (
          <span
            className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${DOT_CLASSES[tone]}`}
          />
        ) : null}
        <span className={`relative h-1.5 w-1.5 rounded-full ${DOT_CLASSES[tone]}`} />
      </span>
      <span>{label}</span>
    </span>
  );
}
