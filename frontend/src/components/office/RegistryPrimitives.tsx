import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import { CloseIcon } from '../common/Icons';
import type { StatusTone } from '../common/StatusBadge';
import type { JointStatus, ShipStatus } from '../../types/registry';

export function statusToneForShip(status: ShipStatus): StatusTone {
  switch (status) {
    case 'ACTIVE':
      return 'connected';
    case 'COMPLETED':
      return 'info';
    case 'PLANNED':
      return 'degraded';
    case 'ARCHIVED':
      return 'neutral';
  }
}

export function statusToneForJoint(status: JointStatus): StatusTone {
  switch (status) {
    case 'ACCEPTED':
      return 'connected';
    case 'IN_PROGRESS':
    case 'AWAITING_INSPECTION':
      return 'info';
    case 'WELDED':
    case 'PLANNED':
      return 'neutral';
    case 'REWORK_REQUIRED':
      return 'degraded';
    case 'REJECTED':
      return 'disconnected';
  }
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) {
    return '—';
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return parsed.toLocaleString();
}

export function formatDateShort(value: string | null | undefined): string {
  if (!value) {
    return '—';
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return parsed.toLocaleDateString();
}

export function LoadingStatePanel({ label = 'Loading records...' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center gap-3 rounded-xl border border-industrial-700/80 bg-industrial-900/70 p-6 text-sm text-slate-300"
    >
      <span
        className="h-4 w-4 animate-spin rounded-full border-2 border-amber-400 border-t-transparent"
        aria-hidden="true"
      />
      <span>{label}</span>
    </div>
  );
}

export function ErrorStateBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
    >
      <p className="min-w-0 flex-1">{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-lg border border-rose-400/50 bg-rose-500/20 px-3 py-1.5 text-xs font-semibold text-rose-100 transition hover:bg-rose-500/30"
        >
          Retry
        </button>
      ) : null}
    </div>
  );
}

export function SectionPanel({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-industrial-700/80 bg-industrial-900">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-industrial-800 px-5 py-4">
        <div>
          <h2 className="text-base font-semibold text-white">{title}</h2>
          {subtitle ? (
            <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>
          ) : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function PaginationBar({
  total,
  limit,
  offset,
  onOffsetChange,
}: {
  total: number;
  limit: number;
  offset: number;
  onOffsetChange: (nextOffset: number) => void;
}) {
  if (total === 0) {
    return null;
  }

  const start = offset + 1;
  const end = Math.min(offset + limit, total);
  const canPrev = offset > 0;
  const canNext = offset + limit < total;

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-industrial-800 pt-4 text-xs text-slate-400">
      <p>
        Showing <span className="font-mono text-slate-200">{start}–{end}</span> of{' '}
        <span className="font-mono text-slate-200">{total}</span>
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={!canPrev}
          onClick={() => onOffsetChange(Math.max(0, offset - limit))}
          className="rounded-lg border border-industrial-700 bg-industrial-950 px-3 py-1.5 font-medium text-slate-200 transition hover:border-slate-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={!canNext}
          onClick={() => onOffsetChange(offset + limit)}
          className="rounded-lg border border-industrial-700 bg-industrial-950 px-3 py-1.5 font-medium text-slate-200 transition hover:border-slate-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}

interface FormInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

export function FormInput({ label, id, className = '', ...props }: FormInputProps) {
  return (
    <label htmlFor={id} className="block text-xs font-medium text-slate-300">
      <span>
        {label}
        {props.required ? <span className="ml-1 text-amber-400">*</span> : null}
      </span>
      <input
        id={id}
        {...props}
        className={`mt-1.5 w-full rounded-lg border border-industrial-700 bg-industrial-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      />
    </label>
  );
}

interface FormSelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  children: ReactNode;
}

export function FormSelect({
  label,
  id,
  children,
  className = '',
  ...props
}: FormSelectProps) {
  return (
    <label htmlFor={id} className="block text-xs font-medium text-slate-300">
      <span>
        {label}
        {props.required ? <span className="ml-1 text-amber-400">*</span> : null}
      </span>
      <select
        id={id}
        {...props}
        className={`mt-1.5 w-full rounded-lg border border-industrial-700 bg-industrial-950 px-3 py-2 text-sm text-slate-100 focus:border-amber-400 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      >
        {children}
      </select>
    </label>
  );
}

interface FormTextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
}

export function FormTextarea({
  label,
  id,
  className = '',
  ...props
}: FormTextareaProps) {
  return (
    <label htmlFor={id} className="block text-xs font-medium text-slate-300">
      <span>{label}</span>
      <textarea
        id={id}
        {...props}
        className={`mt-1.5 w-full rounded-lg border border-industrial-700 bg-industrial-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none ${className}`}
      />
    </label>
  );
}

export function ModalDialog({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-industrial-700 bg-industrial-900 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-industrial-800 px-5 py-4">
          <div>
            <h3 className="text-base font-semibold text-white">{title}</h3>
            {subtitle ? (
              <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-industrial-800 hover:text-white"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );
}
