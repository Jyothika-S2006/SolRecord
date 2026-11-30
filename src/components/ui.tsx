import { type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-2xl border border-navy-100 bg-white shadow-card dark:border-white/10 dark:bg-navy-900/70 dark:shadow-card-dark ${className}`}
    >
      {children}
    </div>
  );
}

export function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  tone = 'default',
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  sub?: string;
  tone?: 'default' | 'good' | 'warn' | 'gold';
}) {
  const tones: Record<string, string> = {
    default: 'text-navy-600 dark:text-navy-300 bg-navy-50 dark:bg-navy-800/60',
    good: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30',
    warn: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30',
    gold: 'text-gold-600 dark:text-gold-400 bg-gold-400/10 dark:bg-gold-400/10',
  };
  return (
    <Card className="p-5 transition-transform duration-200 hover:-translate-y-0.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-navy-400 dark:text-navy-300/70">
            {label}
          </p>
          <p className="mt-2 truncate font-display text-2xl font-bold text-navy-900 dark:text-white">
            {value}
          </p>
          {sub && <p className="mt-1 text-sm text-navy-500 dark:text-navy-200/70">{sub}</p>}
        </div>
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}>
          <Icon className="h-5 w-5" />
        </span>
      </div>
    </Card>
  );
}

export function Button({
  children,
  onClick,
  variant = 'primary',
  type = 'button',
  disabled,
  className = '',
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'gold' | 'ghost' | 'danger';
  type?: 'button' | 'submit';
  disabled?: boolean;
  className?: string;
}) {
  const variants: Record<string, string> = {
    primary:
      'bg-navy-600 text-white hover:bg-navy-500 disabled:bg-navy-300 dark:disabled:bg-navy-800 dark:disabled:text-navy-400',
    secondary:
      'bg-navy-50 text-navy-700 hover:bg-navy-100 dark:bg-white/10 dark:text-navy-100 dark:hover:bg-white/20',
    gold: 'bg-gold-400 text-navy-950 hover:bg-gold-300 font-semibold',
    ghost:
      'text-navy-600 hover:bg-navy-50 dark:text-navy-200 dark:hover:bg-white/10',
    danger:
      'bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-400 dark:hover:bg-red-900/50',
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-navy-400 disabled:cursor-not-allowed ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Badge({ children, tone = 'blue' }: { children: ReactNode; tone?: 'blue' | 'gold' | 'red' | 'green' | 'gray' }) {
  const tones: Record<string, string> = {
    blue: 'bg-navy-50 text-navy-600 dark:bg-navy-800/60 dark:text-navy-200',
    gold: 'bg-gold-400/15 text-gold-600 dark:text-gold-300',
    red: 'bg-red-50 text-red-600 dark:bg-red-900/40 dark:text-red-300',
    green: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-300',
    gray: 'bg-navy-50 text-navy-400 dark:bg-white/5 dark:text-navy-300',
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function Input({
  value,
  onChange,
  placeholder,
  type = 'text',
  label,
  required,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  label?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      {label && (
        <span className="mb-1.5 block text-sm font-medium text-navy-700 dark:text-navy-200">{label}</span>
      )}
      <input
        type={type}
        value={value}
        required={required}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-navy-200 bg-white px-3.5 py-2.5 text-sm text-navy-900 placeholder-navy-300 transition-colors focus:border-navy-400 focus:outline-none focus:ring-2 focus:ring-navy-400/25 dark:border-white/10 dark:bg-navy-950/60 dark:text-white dark:placeholder-navy-400/60"
      />
    </label>
  );
}
