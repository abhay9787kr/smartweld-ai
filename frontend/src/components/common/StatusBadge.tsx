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
}

const TONE_CLASSES: Record<StatusTone, string> = {
  connected: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  degraded: 'border-amber-500/50 bg-amber-500/15 text-amber-300',
  disconnected: 'border-rose-500/50 bg-rose-500/15 text-rose-300',
  not_implemented: 'border-amber-400/50 bg-amber-500/10 text-amber-200',
  info: 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300',
  neutral: 'border-slate-700 bg-slate-800/80 text-slate-300',
};

const DOT_CLASSES: Record<StatusTone, string> = {
  connected: 'bg-emerald-400',
  degraded: 'bg-amber-400',
  disconnected: 'bg-rose-400',
  not_implemented: 'bg-amber-400',
  info: 'bg-cyan-400',
  neutral: 'bg-slate-400',
};

export function StatusBadge({
  tone,
  label,
  highContrast = false,
}: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold tracking-wide ${
        TONE_CLASSES[tone]
      } ${highContrast ? 'border-2 text-sm px-3.5 py-1.5' : ''}`}
    >
      <span
        className={`h-2 w-2 rounded-full ${DOT_CLASSES[tone]}`}
        aria-hidden="true"
      />
      <span>{label}</span>
    </span>
  );
}
