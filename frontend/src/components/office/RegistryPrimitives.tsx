import {
  useEffect,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { createPortal } from 'react-dom';
import { CloseIcon, SearchIcon } from '../common/Icons';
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
      className="flex items-center gap-3 rounded-lg border border-canvas-border bg-canvas-subtle/60 p-6 text-sm text-graphite-700"
    >
      <span
        className="h-4 w-4 animate-spin rounded-full border-2 border-graphite border-t-transparent"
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
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900"
    >
      <p className="min-w-0 flex-1">{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="rounded-md border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-800 transition hover:bg-red-100"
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
    <section className="rounded-lg border border-canvas-border bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-canvas-border px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-graphite sm:text-base">
            {title}
          </h2>
          {subtitle ? (
            <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
          ) : null}
        </div>
        {actions ? (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        ) : null}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function SearchFilterInput({
  value,
  onChange,
  placeholder = 'Search records...',
  ariaLabel = 'Search records',
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  ariaLabel?: string;
}) {
  return (
    <div className="relative min-w-[200px]">
      <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
      <input
        type="search"
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-md border border-canvas-border bg-canvas py-1.5 pl-8 pr-3 text-xs text-graphite placeholder:text-slate-400 transition focus:border-graphite focus:bg-white focus:outline-none"
      />
    </div>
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
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-canvas-border pt-4 text-xs text-slate-500">
      <p>
        Showing{' '}
        <span className="font-mono font-medium text-graphite tabular-nums">
          {start}–{end}
        </span>{' '}
        of{' '}
        <span className="font-mono font-medium text-graphite tabular-nums">
          {total}
        </span>
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={!canPrev}
          onClick={() => onOffsetChange(Math.max(0, offset - limit))}
          className="rounded-md border border-canvas-border bg-white px-3 py-1.5 font-medium text-graphite-700 transition hover:border-canvas-strong hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-40"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={!canNext}
          onClick={() => onOffsetChange(offset + limit)}
          className="rounded-md border border-canvas-border bg-white px-3 py-1.5 font-medium text-graphite-700 transition hover:border-canvas-strong hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-40"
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
    <label htmlFor={id} className="block text-xs font-medium text-graphite-700">
      <span>
        {label}
        {props.required ? <span className="ml-1 text-red-600">*</span> : null}
      </span>
      <input
        id={id}
        {...props}
        className={`mt-1.5 w-full rounded-md border border-canvas-border bg-canvas/50 px-3 py-2 text-sm text-graphite placeholder:text-slate-400 transition focus:border-graphite focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:bg-canvas-subtle disabled:text-slate-500 ${className}`}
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
    <label htmlFor={id} className="block text-xs font-medium text-graphite-700">
      <span>
        {label}
        {props.required ? <span className="ml-1 text-red-600">*</span> : null}
      </span>
      <select
        id={id}
        {...props}
        className={`mt-1.5 w-full rounded-md border border-canvas-border bg-canvas/50 px-3 py-2 text-sm text-graphite transition focus:border-graphite focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:bg-canvas-subtle disabled:text-slate-500 ${className}`}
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
    <label htmlFor={id} className="block text-xs font-medium text-graphite-700">
      <span>{label}</span>
      <textarea
        id={id}
        {...props}
        className={`mt-1.5 w-full rounded-md border border-canvas-border bg-canvas/50 px-3 py-2 text-sm text-graphite placeholder:text-slate-400 transition focus:border-graphite focus:bg-white focus:outline-none ${className}`}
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
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const dialogContent = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="sw-modal-backdrop fixed inset-0 bg-graphite/60 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="sw-modal-panel relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-lg border border-canvas-border bg-white shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-canvas-border bg-canvas/60 px-5 py-4">
          <div>
            <h3 className="text-base font-semibold text-graphite">{title}</h3>
            {subtitle ? (
              <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-md p-1.5 text-slate-500 transition hover:bg-canvas-subtle hover:text-graphite"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') {
    return dialogContent;
  }

  return createPortal(dialogContent, document.body);
}
