import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Activity, AlertTriangle, Baby, Bone, Brain, HeartPulse, Microscope, ShieldCheck, Stethoscope, Wind, FileText, UserRound } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Link } from 'wouter';
import { retryPersist, useLearner } from '@/lib/store';

const iconMap: Record<string, LucideIcon> = {
  activity: Activity, brain: Brain, heart: HeartPulse, heartpulse: HeartPulse, 'heart-pulse': HeartPulse,
  wind: Wind, baby: Baby, microscope: Microscope, stethoscope: Stethoscope, shield: ShieldCheck, file: FileText, bone: Bone, user: UserRound,
};

export function StationIcon({ name, size = 20 }: { name: string; size?: number }) {
  const Icon = iconMap[name?.toLowerCase?.() ?? ''] ?? Stethoscope;
  return <Icon size={size} strokeWidth={1.8} aria-hidden="true" />;
}

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="page-enter flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="mt-2 text-2xl font-bold tracking-[-0.02em] md:text-[28px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Btn({ children, variant = 'primary', className = '', ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' | 'danger' }) {
  const v = {
    primary: 'bg-primary text-primary-foreground hover:bg-[hsl(var(--teal-dark))]',
    secondary: 'border border-border bg-card text-foreground hover:border-primary/40 hover:text-primary',
    ghost: 'text-muted-foreground hover:bg-muted hover:text-foreground',
    danger: 'border border-destructive/30 bg-destructive/5 text-destructive hover:bg-destructive/10',
  }[variant];
  return (
    <button type="button" className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${v} ${className}`} {...rest}>
      {children}
    </button>
  );
}

export function LinkBtn({ href, children, variant = 'primary', testId }: { href: string; children: ReactNode; variant?: 'primary' | 'secondary'; testId?: string }) {
  const v = variant === 'primary' ? 'bg-primary text-primary-foreground hover:bg-[hsl(var(--teal-dark))]' : 'border border-border bg-card hover:border-primary/40 hover:text-primary';
  return <Link href={href} data-testid={testId} className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors ${v}`}>{children}</Link>;
}

export function Stat({ label, value, hint, icon: Icon, testId }: { label: string; value: ReactNode; hint?: string; icon: LucideIcon; testId?: string }) {
  return (
    <div className="surface p-5" data-testid={testId}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <span className="grid size-8 place-items-center rounded-lg bg-secondary text-primary"><Icon size={16} /></span>
      </div>
      <p className="mt-3 text-2xl font-bold tracking-tight tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function Empty({ icon: Icon, title, body, action }: { icon: LucideIcon; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-card/60 px-6 py-12 text-center">
      <span className="mx-auto grid size-11 place-items-center rounded-xl bg-secondary text-primary"><Icon size={20} /></span>
      <h3 className="mt-4 font-semibold">{title}</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-muted-foreground">{body}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function Bar({ value, max = 100, tone = 'primary' }: { value: number; max?: number; tone?: 'primary' | 'gold' | 'success' }) {
  const pct = max ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  const c = tone === 'gold' ? 'bg-[hsl(var(--gold))]' : tone === 'success' ? 'bg-[hsl(var(--success))]' : 'bg-primary';
  return <div className="h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}><div className={`h-full origin-left rounded-full ${c}`} style={{ width: `${pct}%` }} /></div>;
}

export function Chip({ children, tone = 'muted' }: { children: ReactNode; tone?: 'muted' | 'primary' | 'gold' | 'success' | 'warning' | 'danger' }) {
  const t = { muted: 'bg-muted text-muted-foreground', primary: 'bg-secondary text-primary', gold: 'bg-gold-soft text-[hsl(39_50%_35%)]', success: 'bg-success-soft text-success', warning: 'bg-warning-soft text-[hsl(37_70%_35%)]', danger: 'bg-destructive/10 text-destructive' }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${t}`}>{children}</span>;
}

export function StorageBanner() {
  const { storageError } = useLearner();
  if (!storageError) return null;
  return (
    <div role="alert" className="mx-4 mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive md:mx-8" data-testid="error-storage">
      <AlertTriangle size={16} />
      <span className="flex-1">{storageError}</span>
      <button type="button" className="font-semibold underline" onClick={retryPersist} data-testid="button-retry-storage">Retry save</button>
      <Link href="/settings" className="font-semibold underline">Export backup</Link>
    </div>
  );
}

export function Disclaimer({ children }: { children?: ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-xl bg-muted/70 p-3 text-xs leading-5 text-muted-foreground">
      <ShieldCheck size={14} className="mt-0.5 shrink-0 text-primary" />
      <span>{children ?? 'Educational simulated content. Requires review by a qualified clinician and local guidelines; not medical advice.'}</span>
    </p>
  );
}
