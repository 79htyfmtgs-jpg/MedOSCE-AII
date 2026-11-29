import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Link, useLocation } from 'wouter';
import {
  Award, BarChart3, Bell, BookOpenCheck, ChevronLeft, ChevronRight, CircleHelp, GraduationCap, Layers,
  LayoutDashboard, ListChecks, Menu, Search, Settings, Stethoscope, UserRound, X, FolderHeart, MonitorDot,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useListStationLibrary, getListStationLibraryQueryKey } from '@workspace/api-client-react';
import { update, useLearner } from '@/lib/store';
import { notifications } from '@/lib/derived';
import { CASES } from '@/content/cases';
import { FLASH_DECKS } from '@/content/flashcards';
import { SIM_CASES } from '@/simulation/cases';
import { StorageBanner } from './kit';

export const NAV: { href: string; label: string; icon: LucideIcon }[] = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/osce', label: 'OSCE Practice', icon: Stethoscope },
  { href: '/clinical-cases', label: 'Clinical Cases', icon: FolderHeart },
  { href: '/simulator', label: 'Clinical Simulator', icon: MonitorDot },
  { href: '/flashcards', label: 'Flashcards', icon: Layers },
  { href: '/question-bank', label: 'Question Bank', icon: ListChecks },
  { href: '/my-learning', label: 'My Learning', icon: GraduationCap },
  { href: '/analytics', label: 'Performance Analytics', icon: BarChart3 },
  { href: '/achievements', label: 'Achievements', icon: Award },
  { href: '/settings', label: 'Settings', icon: Settings },
];

const titles: Record<string, string> = Object.fromEntries(NAV.map((n) => [n.href, n.label]));
titles['/help'] = 'Help and support';

function crumbs(path: string): { label: string; href?: string }[] {
  if (path.startsWith('/practice')) return [{ label: 'OSCE Practice', href: '/osce' }, { label: 'Station workspace' }];
  if (path.startsWith('/results')) return [{ label: 'OSCE Practice', href: '/osce' }, { label: 'Examiner feedback' }];
  if (path.startsWith('/simulator/')) return [{ label: 'Clinical Simulator', href: '/simulator' }, { label: 'Encounter' }];
  return [{ label: titles[path] ?? 'Page' }];
}

function active(href: string, loc: string) {
  if (href === '/') return loc === '/';
  if (href === '/osce') return loc.startsWith('/osce') || loc.startsWith('/practice') || loc.startsWith('/results');
  return loc.startsWith(href);
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.length ? parts.slice(0, 2).map((p) => p[0]!.toUpperCase()).join('') : 'ST';
}

function Logo({ collapsed }: { collapsed?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="MedOSCE home" data-testid="link-logo-home">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
        <span className="relative block size-4" aria-hidden="true">
          <span className="absolute left-1/2 top-0 h-full w-[3px] -translate-x-1/2 rounded-full bg-current" />
          <span className="absolute left-0 top-1/2 h-[3px] w-full -translate-y-1/2 rounded-full bg-[hsl(var(--gold))]" />
        </span>
      </span>
      {!collapsed && (
        <span className="leading-tight">
          <span className="block text-[17px] font-extrabold tracking-[-0.02em]">MedOSCE</span>
          <span className="block text-[9px] font-semibold uppercase tracking-[0.14em] text-[hsl(var(--gold))]">by Stallions MedNexus</span>
        </span>
      )}
    </Link>
  );
}

function SideNav({ collapsed, onNavigate }: { collapsed: boolean; onNavigate?: () => void }) {
  const [loc] = useLocation();
  const { state } = useLearner();
  return (
    <div className="flex h-full flex-col">
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4" aria-label="Primary">
        {NAV.map((item) => {
          const Icon = item.icon;
          const on = active(item.href, loc);
          return (
            <Link key={item.href} href={item.href} onClick={onNavigate} aria-current={on ? 'page' : undefined} title={collapsed ? item.label : undefined}
              data-testid={`link-nav-${item.href.slice(1) || 'dashboard'}`}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${collapsed ? 'justify-center' : ''} ${on ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}>
              <Icon size={18} strokeWidth={on ? 2.1 : 1.8} className={on ? 'text-primary' : ''} />
              {!collapsed && <span>{item.label}</span>}
              {!collapsed && on && <span className="ml-auto size-1.5 rounded-full bg-[hsl(var(--gold))]" />}
            </Link>
          );
        })}
      </nav>
      <div className="space-y-0.5 border-t border-sidebar-border px-3 py-3">
        <Link href="/settings" onClick={onNavigate} className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground ${collapsed ? 'justify-center' : ''}`} data-testid="link-account-settings" title="Account settings">
          <UserRound size={17} />{!collapsed && 'Account settings'}
        </Link>
        <Link href="/help" onClick={onNavigate} className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground ${collapsed ? 'justify-center' : ''}`} data-testid="link-help" title="Help and support">
          <CircleHelp size={17} />{!collapsed && 'Help and support'}
        </Link>
        <div className={`mt-2 flex items-center gap-3 rounded-xl bg-muted/60 p-2.5 ${collapsed ? 'justify-center' : ''}`}>
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">{initials(state.profile.name)}</span>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold" data-testid="text-profile-name">{state.profile.name || 'Student'}</p>
              <p className="truncate text-[11px] text-muted-foreground">{state.profile.programme} · this device</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function useOutside(ref: RefObject<HTMLElement | null>, onClose: () => void, open: boolean) {
  const cb = useRef(onClose);
  cb.current = onClose;
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) cb.current(); };
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') cb.current(); };
    document.addEventListener('mousedown', h);
    document.addEventListener('keydown', k);
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k); };
  }, [open, ref]);
}

function GlobalSearch() {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const [, nav] = useLocation();
  useOutside(ref, () => setOpen(false), open);
  const stations = useListStationLibrary({ query: { queryKey: getListStationLibraryQueryKey() } });
  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return [];
    const r: { label: string; sub: string; href: string }[] = [];
    NAV.forEach((n) => n.label.toLowerCase().includes(t) && r.push({ label: n.label, sub: 'Page', href: n.href }));
    (stations.data ?? []).forEach((s) => `${s.title} ${s.subject} ${s.subjectGroup}`.toLowerCase().includes(t) && r.push({ label: s.title, sub: `Station · ${s.subject}`, href: `/osce?q=${encodeURIComponent(s.title)}` }));
    CASES.forEach((c) => `${c.title} ${c.subject}`.toLowerCase().includes(t) && r.push({ label: c.title, sub: `Case · ${c.subject}`, href: `/clinical-cases?case=${c.id}` }));
    SIM_CASES.forEach((c) => `${c.id} ${c.title} ${c.specialty} ${c.patient.complaint} ${c.objectives.join(' ')} simulator`.toLowerCase().includes(t) && r.push({ label: c.title, sub: `Simulator · ${c.specialty}`, href: '/simulator' }));
    FLASH_DECKS.forEach((d) => `${d.title} ${d.subject}`.toLowerCase().includes(t) && r.push({ label: d.title, sub: 'Flashcard deck', href: `/flashcards?deck=${d.id}` }));
    return r.slice(0, 8);
  }, [q, stations.data]);
  const go = (href: string) => { setOpen(false); setQ(''); nav(href); };
  return (
    <div ref={ref} className="relative w-full max-w-sm">
      <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
      <input value={q} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
        onKeyDown={(e) => { if (e.key === 'Enter' && results[0]) go(results[0].href); }}
        placeholder="Search stations, cases, simulator, decks" aria-label="Search" data-testid="input-global-search"
        className="h-10 w-full rounded-xl border border-border bg-muted/50 pl-9 pr-3 text-sm outline-none focus:border-primary/50 focus:bg-card" />
      {open && q.trim() && (
        <div className="absolute left-0 right-0 top-12 z-50 overflow-hidden rounded-xl border border-border bg-popover shadow-lg" role="listbox">
          {results.length === 0 ? <p className="p-4 text-sm text-muted-foreground">No matches for "{q}".</p> : results.map((r, i) => (
            <button key={`${r.href}-${i}`} type="button" onClick={() => go(r.href)} className="flex w-full flex-col items-start px-4 py-2.5 text-left hover:bg-muted" data-testid={`search-result-${i}`}>
              <span className="text-sm font-medium">{r.label}</span><span className="text-[11px] text-muted-foreground">{r.sub}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Notifications() {
  const { state } = useLearner();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useOutside(ref, () => setOpen(false), open);
  const list = notifications(state);
  const unseen = list.filter((n) => !state.seenNotifications.includes(n.id)).length;
  const toggle = () => {
    setOpen((o) => !o);
    if (!open && unseen) update((s) => { s.seenNotifications = Array.from(new Set([...s.seenNotifications, ...list.map((n) => n.id)])).slice(-100); });
  };
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={toggle} aria-label={`Notifications${unseen ? `, ${unseen} new` : ''}`} aria-expanded={open} data-testid="button-notifications" className="relative grid size-10 place-items-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground">
        <Bell size={18} />
        {unseen > 0 && <span className="absolute right-2 top-2 size-2 rounded-full bg-[hsl(var(--gold))]" />}
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-50 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-border bg-popover shadow-lg">
          <p className="border-b border-border px-4 py-3 text-sm font-semibold">Notifications</p>
          {list.length === 0 ? (
            <p className="px-4 py-6 text-sm text-muted-foreground" data-testid="text-notifications-empty">Nothing is due. Notices appear here only when your own saved progress creates them.</p>
          ) : list.map((n) => (
            <Link key={n.id} href={n.href} onClick={() => setOpen(false)} className="block border-b border-border px-4 py-3 last:border-0 hover:bg-muted">
              <p className="text-sm font-medium">{n.title}</p><p className="text-xs text-muted-foreground">{n.body}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function ProfileMenu() {
  const { state } = useLearner();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useOutside(ref, () => setOpen(false), open);
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Profile menu" data-testid="button-profile-menu" className="grid size-10 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
        {initials(state.profile.name)}
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-50 w-60 overflow-hidden rounded-xl border border-border bg-popover p-1.5 shadow-lg">
          <div className="px-3 py-2"><p className="text-sm font-semibold">{state.profile.name || 'Student'}</p><p className="text-xs text-muted-foreground">Local profile on this device. No account or cloud sync.</p></div>
          {[{ h: '/settings', l: 'Profile and settings' }, { h: '/my-learning', l: 'My learning plan' }, { h: '/help', l: 'Help and support' }].map((i) => (
            <Link key={i.h} href={i.h} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-sm hover:bg-muted">{i.l}</Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [loc] = useLocation();
  const [collapsed, setCollapsed] = useState(() => { try { return window.localStorage.getItem('medosce-sidebar-collapsed') === '1'; } catch { return false; } });
  const [drawer, setDrawer] = useState(false);
  const drawerRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const title = crumbs(loc.split('?')[0]!).at(-1)?.label ?? 'MedOSCE';
    document.title = `${title} · MedOSCE by Stallions MedNexus`;
    const description = `${title}: clinical learning, scripted OSCE practice and device-local progress. Learn. Practice. Perform.`;
    document.querySelector('meta[name="description"]')?.setAttribute('content', description);
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', document.title);
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', description);
  }, [loc]);
  useEffect(() => { try { window.localStorage.setItem('medosce-sidebar-collapsed', collapsed ? '1' : '0'); } catch { /* non-critical */ } }, [collapsed]);
  useEffect(() => { setDrawer(false); }, [loc]);
  useEffect(() => {
    if (!drawer) return;
    drawerRef.current?.querySelector<HTMLElement>('a,button')?.focus();
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawer(false);
      if (e.key !== 'Tab') return;
      const controls = drawerRef.current?.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input,select,[tabindex="0"]');
      if (!controls?.length) return;
      const first = controls[0]!;
      const last = controls[controls.length - 1]!;
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', k);
    document.body.style.overflow = 'hidden';
    const opener = openerRef.current;
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = ''; opener?.focus(); };
  }, [drawer]);
  const c = crumbs(loc.split('?')[0]!);

  return (
    <div className="medosce-app min-h-[100dvh] text-foreground">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-card focus:px-4 focus:py-2">Skip to content</a>
      <aside className={`fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 lg:flex ${collapsed ? 'w-[76px]' : 'w-[248px]'}`}>
        <div className={`flex h-16 items-center ${collapsed ? 'justify-center' : 'justify-between px-5'}`}>
          <Logo collapsed={collapsed} />
        </div>
        <SideNav collapsed={collapsed} />
        <button type="button" onClick={() => setCollapsed((v) => !v)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} data-testid="button-collapse-sidebar"
          className="absolute -right-3 top-20 grid size-6 place-items-center rounded-full border border-border bg-card text-muted-foreground hover:text-primary">
          {collapsed ? <ChevronRight size={13} /> : <ChevronLeft size={13} />}
        </button>
      </aside>

      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <button type="button" className="absolute inset-0 bg-[hsl(201_38%_15%/.35)]" aria-label="Close navigation" onClick={() => setDrawer(false)} />
          <div ref={drawerRef} className="drawer-in absolute inset-y-0 left-0 flex w-[280px] max-w-[85vw] flex-col bg-sidebar shadow-xl">
            <div className="flex h-16 items-center justify-between px-5"><Logo /><button type="button" onClick={() => setDrawer(false)} aria-label="Close navigation" className="rounded-lg p-2 hover:bg-muted" data-testid="button-close-drawer"><X size={18} /></button></div>
            <SideNav collapsed={false} onNavigate={() => setDrawer(false)} />
          </div>
        </div>
      )}

      <div className={`transition-[padding] duration-200 ${collapsed ? 'lg:pl-[76px]' : 'lg:pl-[248px]'}`}>
        <header className="sticky top-0 z-20 border-b border-border bg-[hsl(var(--background)/.88)] backdrop-blur-md">
          <div className="flex h-16 items-center gap-3 px-4 md:px-8">
            <button ref={openerRef} type="button" onClick={() => setDrawer(true)} aria-label="Open navigation" className="rounded-lg p-2 hover:bg-muted lg:hidden" data-testid="button-open-drawer"><Menu size={20} /></button>
            <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1.5 text-sm sm:flex">
              <Link href="/" className="text-muted-foreground hover:text-primary">MedOSCE</Link>
              {c.map((b, i) => (
                <span key={i} className="flex items-center gap-1.5">
                  <ChevronRight size={13} className="text-muted-foreground" />
                  {b.href ? <Link href={b.href} className="text-muted-foreground hover:text-primary">{b.label}</Link> : <span className="truncate font-semibold" aria-current="page">{b.label}</span>}
                </span>
              ))}
            </nav>
            <div className="ml-auto flex flex-1 items-center justify-end gap-2">
              <div className="hidden flex-1 justify-end md:flex"><GlobalSearch /></div>
              <Link href="/help" className="hidden size-10 place-items-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground sm:grid" aria-label="Help" data-testid="link-top-help"><CircleHelp size={18} /></Link>
              <Notifications />
              <ProfileMenu />
            </div>
          </div>
          <div className="px-4 pb-3 md:hidden"><GlobalSearch /></div>
        </header>
        <StorageBanner />
        <main id="main" className="min-h-[calc(100dvh-4rem)]">{children}</main>
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-5 text-[11px] text-muted-foreground md:px-8">
          <span className="flex items-center gap-1.5"><BookOpenCheck size={13} /> MedOSCE · Learn. Practice. Perform.</span>
          <span>A Stallions Nexus Solutions company · Progress stored on this device only</span>
        </footer>
      </div>
    </div>
  );
}
