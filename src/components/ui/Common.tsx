import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Dumbbell, Info, X } from 'lucide-react';
import { isSafeImageUrl } from '../../lib/media';
import { ToastMessage } from '../../types';

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}) {
  const base =
    'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed';
  const variants = {
    primary: 'bg-[#A3FF12] text-[#09090B] hover:bg-[#B8FF47] font-semibold',
    secondary: 'bg-zinc-800 text-zinc-100 hover:bg-zinc-700 border border-zinc-700/80',
    ghost: 'text-zinc-300 hover:text-zinc-100 hover:bg-zinc-800/70',
    danger: 'bg-red-500/15 text-red-400 hover:bg-red-500/25 border border-red-500/30',
  };
  const sizes = {
    sm: 'text-xs px-3 py-2 min-h-[36px]',
    md: 'text-sm px-4 py-2.5 min-h-[42px]',
    lg: 'text-base px-5 py-3 min-h-[48px]',
  };
  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props}>
      {children}
    </button>
  );
}

export function InputField({
  label,
  error,
  className = '',
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string;
}) {
  return (
    <label className="block space-y-1.5">
      {label && <span className="block text-xs font-medium text-zinc-400">{label}</span>}
      <input
        className={`w-full rounded-lg bg-[#0B0B0E] border ${
          error ? 'border-red-500/70' : 'border-zinc-800 focus:border-[#A3FF12]'
        } px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 transition-colors min-h-[42px] ${className}`}
        {...props}
      />
      {error && <span className="block text-xs text-red-400">{error}</span>}
    </label>
  );
}

export function SelectField({
  label,
  className = '',
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  return (
    <label className="block space-y-1.5">
      {label && <span className="block text-xs font-medium text-zinc-400">{label}</span>}
      <select
        className={`w-full rounded-lg bg-[#0B0B0E] border border-zinc-800 focus:border-[#A3FF12] px-3.5 py-2.5 text-sm text-zinc-100 transition-colors min-h-[42px] ${className}`}
        {...props}
      >
        {children}
      </select>
    </label>
  );
}

export function TextAreaField({
  label,
  className = '',
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  return (
    <label className="block space-y-1.5">
      {label && <span className="block text-xs font-medium text-zinc-400">{label}</span>}
      <textarea
        className={`w-full rounded-lg bg-[#0B0B0E] border border-zinc-800 focus:border-[#A3FF12] px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 transition-colors ${className}`}
        {...props}
      />
    </label>
  );
}

export function SectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-zinc-50 leading-none">
          {title}
        </h1>
        {subtitle && <p className="mt-2 text-sm text-zinc-400 max-w-2xl">{subtitle}</p>}
      </div>
      {action && <div className="flex items-center gap-2 shrink-0 flex-wrap">{action}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  meta,
  highlight = false,
}: {
  label: string;
  value: string | number;
  meta?: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-4 sm:p-5 transition-colors ${
        highlight
          ? 'bg-[#14170E] border-[#A3FF12]/40'
          : 'bg-[#111114] border-zinc-800/90'
      }`}
    >
      <p className="text-xs font-medium text-zinc-400 truncate">{label}</p>
      <p
        className={`mt-2 font-display text-3xl font-bold tabular-nums leading-none ${
          highlight ? 'text-[#A3FF12]' : 'text-zinc-50'
        }`}
      >
        {value}
      </p>
      {meta && <p className="mt-2 text-xs text-zinc-500 tabular-nums truncate">{meta}</p>}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="rounded-xl border border-zinc-800/90 bg-[#111114] py-14 px-6 text-center">
      <div className="mx-auto w-11 h-11 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-500 mb-4">
        <Dumbbell className="w-5 h-5" />
      </div>
      <h3 className="text-base font-semibold text-zinc-100">{title}</h3>
      <p className="mt-1.5 text-sm text-zinc-400 max-w-md mx-auto">{description}</p>
      {actionLabel && onAction && (
        <div className="mt-5">
          <Button onClick={onAction}>{actionLabel}</Button>
        </div>
      )}
    </div>
  );
}

export function SmartImage({
  src,
  alt,
  className = '',
  fallbackTitle,
}: {
  src?: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}) {
  const [failed, setFailed] = useState(false);
  const safe = isSafeImageUrl(src);
  if (!safe || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-zinc-900 via-zinc-950 to-[#14170E] text-zinc-500 ${className}`}
        role="img"
        aria-label={alt}
      >
        <Dumbbell className="w-7 h-7 opacity-40" />
        {fallbackTitle && <span className="mt-2 text-xs text-zinc-500 px-3 text-center truncate max-w-full">{fallbackTitle}</span>}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
  maxWidth = 'max-w-xl',
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-heading"
    >
      <div
        className={`w-full ${maxWidth} max-h-[90vh] flex flex-col rounded-xl bg-[#111114] border border-zinc-800 shadow-2xl overflow-hidden`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800 shrink-0">
          <h2 id="modal-heading" className="text-lg font-semibold text-zinc-100 truncate pr-4">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal open={open} title={title} onClose={onCancel} maxWidth="max-w-md">
      <p className="text-sm text-zinc-300 leading-relaxed">{message}</p>
      <div className="mt-6 flex items-center justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button variant="danger" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

export function ToastContainer({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)]">
      {toasts.map((t) => {
        const icon =
          t.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#A3FF12] shrink-0" />
          ) : t.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-amber-400 shrink-0" />
          );
        const border =
          t.type === 'success'
            ? 'border-[#A3FF12]/40'
            : t.type === 'error'
              ? 'border-red-500/40'
              : 'border-amber-500/40';
        return (
          <div
            key={t.id}
            className={`flex items-center gap-3 rounded-lg bg-[#17171B] border ${border} px-4 py-3 text-sm text-zinc-100 shadow-lg`}
            role="status"
          >
            {icon}
            <span className="flex-1 leading-snug">{t.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="text-zinc-500 hover:text-zinc-200 cursor-pointer"
              aria-label="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function UserAvatar({
  name,
  avatarUrl,
  size = 'md',
}: {
  name: string;
  avatarUrl?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dims =
    size === 'sm'
      ? 'w-8 h-8 text-xs'
      : size === 'lg'
        ? 'w-16 h-16 text-xl'
        : 'w-10 h-10 text-sm';
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] ?? '')
    .join('')
    .toUpperCase();

  if (avatarUrl && isSafeImageUrl(avatarUrl)) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        referrerPolicy="no-referrer"
        className={`${dims} rounded-full object-cover border border-zinc-700 shrink-0`}
      />
    );
  }
  return (
    <div
      className={`${dims} rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center font-semibold text-[#A3FF12] shrink-0`}
    >
      {initials || 'FP'}
    </div>
  );
}
