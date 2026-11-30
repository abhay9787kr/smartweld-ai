interface MetricPlaceholderCardProps {
  label: string;
  value: string;
  sublabel: string;
}

export function MetricPlaceholderCard({
  label,
  value,
  sublabel,
}: MetricPlaceholderCardProps) {
  return (
    <div className="rounded-xl border border-industrial-700/80 bg-industrial-900 p-5">
      <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
        {label}
      </p>
      <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-slate-100">
        {value}
      </p>
      <p className="mt-2 text-xs text-slate-400">{sublabel}</p>
    </div>
  );
}
