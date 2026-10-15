import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Brain,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  FileText,
  HeartPulse,
  Info,
  LayoutGrid,
  Lightbulb,
  MessageCircle,
  Microscope,
  MoreHorizontal,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Stethoscope,
  TimerReset,
  UserRound,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
  getGetStationQueryKey,
  getListStationLibraryQueryKey,
  useCompletePracticeSession,
  useCreatePracticeSession,
  useGetStation,
  useListStationLibrary,
  useSendPracticeMessage,
} from '@workspace/api-client-react';
import type {
  PracticeMessage,
  PracticeResults,
  PracticeSession,
  StationLibraryItem,
} from '@workspace/api-client-react';
import { Link, Route, Switch, useLocation, useParams, Router as WouterRouter } from 'wouter';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';

const queryClient = new QueryClient();

const iconMap: Record<string, LucideIcon> = {
  activity: Activity,
  brain: Brain,
  heart: HeartPulse,
  heartpulse: HeartPulse,
  'heart-pulse': HeartPulse,
  wind: Activity,
  baby: UserRound,
  microscope: Microscope,
  stethoscope: Stethoscope,
  shield: ShieldCheck,
  file: FileText,
};

function StationIcon({ name, size = 22 }: { name: string; size?: number }) {
  const Icon = iconMap[name.toLowerCase()] ?? Activity;
  return <Icon size={size} strokeWidth={1.8} aria-hidden="true" />;
}

function useStoredResult() {
  const [result, setResult] = useState<PracticeResults | null>(null);
  useEffect(() => {
    const stored = window.localStorage.getItem('medosce-last-result');
    if (stored) {
      try {
        setResult(JSON.parse(stored) as PracticeResults);
      } catch {
        window.localStorage.removeItem('medosce-last-result');
      }
    }
  }, []);
  return result;
}

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      href="/"
      className="flex items-center gap-3"
      data-testid="link-logo-home"
      aria-label="MedOSCE by Stallions MedNexus home"
    >
      <span className="relative grid size-9 shrink-0 place-items-center rounded-xl bg-[hsl(var(--sidebar-primary))] text-[hsl(var(--sidebar-primary-foreground))] shadow-sm">
        <PlusMark />
      </span>
      {!compact && (
        <span className="leading-tight text-[hsl(var(--sidebar-foreground))]">
          <span className="block font-serif text-xl font-semibold tracking-[-0.03em]">MedOSCE</span>
          <span className="mt-0.5 block font-mono text-[8px] font-semibold uppercase tracking-[0.12em] text-[hsl(var(--sidebar-primary))]">by Stallions MedNexus</span>
        </span>
      )}
    </Link>
  );
}

function PlusMark() {
  return (
    <span className="relative block size-4" aria-hidden="true">
      <span className="absolute left-1/2 top-0 h-full w-[3px] -translate-x-1/2 rounded-full bg-current" />
      <span className="absolute left-0 top-1/2 h-[3px] w-full -translate-y-1/2 rounded-full bg-current" />
    </span>
  );
}

function AppShell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const lastResult = useStoredResult();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const nav = [
    { href: '/', label: 'Station library', icon: LayoutGrid },
    ...(lastResult
      ? [{ href: `/results/${lastResult.sessionId}`, label: 'Last feedback', icon: FileText }]
      : []),
  ];

  return (
    <div className="medosce-app grain min-h-[100dvh] text-[hsl(var(--foreground))]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[272px] flex-col border-r border-[hsl(var(--sidebar-border))] bg-[hsl(var(--sidebar))] md:flex">
        <div className="flex h-20 items-center px-7">
          <Logo />
        </div>
        <div className="flex-1 px-4 py-8">
          <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-[hsl(var(--sidebar-foreground)/.48)]">
            Your study room
          </p>
          <nav className="mt-4 space-y-1" aria-label="Primary">
            {nav.map((item) => {
              const Icon = item.icon;
              const active = item.href === '/' ? location === '/' : location.startsWith('/results');
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[hsl(var(--sidebar-accent))] text-[hsl(var(--sidebar-accent-foreground))]'
                      : 'text-[hsl(var(--sidebar-foreground)/.64)] hover:bg-[hsl(var(--sidebar-accent)/.7)] hover:text-[hsl(var(--sidebar-foreground))]'
                  }`}
                  data-testid={`link-nav-${item.label.toLowerCase().replaceAll(' ', '-')}`}
                >
                  <Icon size={18} strokeWidth={active ? 2 : 1.7} />
                  {item.label}
                  {active && <ChevronRight className="ml-auto" size={15} />}
                </Link>
              );
            })}
          </nav>
          <div className="mt-10 rounded-2xl border border-[hsl(var(--sidebar-border))] bg-[hsl(var(--sidebar-accent)/.54)] p-4">
            <div className="flex items-start gap-2 text-[hsl(var(--sidebar-primary))]">
              <ShieldCheck size={17} />
              <span className="text-xs font-semibold">Practice, not advice</span>
            </div>
            <p className="mt-2 text-xs leading-5 text-[hsl(var(--sidebar-foreground)/.58)]">
              MedOSCE by Stallions MedNexus is a rehearsal space for clinical communication. Always follow your school&apos;s guidance.
            </p>
          </div>
        </div>
        <div className="border-t border-[hsl(var(--sidebar-border))] px-7 py-5">
          <div className="flex items-center gap-3">
            <span className="grid size-8 place-items-center rounded-full bg-[hsl(var(--sidebar-accent))] text-xs font-semibold text-[hsl(var(--sidebar-primary))]">
              MS
            </span>
            <div>
              <p className="text-sm font-medium text-[hsl(var(--sidebar-foreground))]">Medical student</p>
              <p className="text-[11px] text-[hsl(var(--sidebar-foreground)/.48)]">Clinical foundations</p>
              <p className="mt-1 text-[9px] uppercase tracking-[0.08em] text-[hsl(var(--sidebar-foreground)/.34)]">A Stallions Nexus Solutions company</p>
            </div>
            <MoreHorizontal className="ml-auto text-[hsl(var(--sidebar-foreground)/.45)]" size={17} />
          </div>
        </div>
      </aside>

      <div className="md:pl-[272px]">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[hsl(var(--border)/.8)] bg-[hsl(var(--background)/.9)] px-5 backdrop-blur-md md:hidden">
          <Logo compact={false} />
          <button
            type="button"
            className="rounded-lg p-2 text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--muted))]"
            onClick={() => setMobileNavOpen((open) => !open)}
            data-testid="button-toggle-mobile-nav"
            aria-label="Toggle navigation"
          >
            {mobileNavOpen ? <X size={20} /> : <SlidersHorizontal size={20} />}
          </button>
        </header>
        {mobileNavOpen && (
          <nav className="border-b border-[hsl(var(--border))] bg-[hsl(var(--card))] px-5 py-3 md:hidden" aria-label="Mobile primary">
            {nav.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileNavOpen(false)}
                  className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-[hsl(var(--foreground))]"
                  data-testid={`link-mobile-nav-${item.label.toLowerCase().replaceAll(' ', '-')}`}
                >
                  <Icon size={17} /> {item.label}
                </Link>
              );
            })}
          </nav>
        )}
        <main className="min-h-[calc(100dvh-4rem)]">{children}</main>
      </div>
    </div>
  );
}

function PageIntro({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return (
    <div className="page-enter">
      <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.22em] text-[hsl(var(--accent))]">{eyebrow}</p>
      <h1 className="mt-3 max-w-3xl font-serif text-4xl font-semibold leading-[1.06] tracking-[-0.04em] text-[hsl(var(--foreground))] md:text-5xl">
        {title}
      </h1>
      <p className="mt-4 max-w-xl text-sm leading-6 text-[hsl(var(--muted-foreground))]">{description}</p>
    </div>
  );
}

function SkeletonLibrary() {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" data-testid="loading-stations">
      {[1, 2, 3].map((item) => (
        <div key={item} className="h-64 animate-pulse rounded-2xl bg-[hsl(var(--muted))]" />
      ))}
    </div>
  );
}

function Home() {
  const stationsQuery = useListStationLibrary({ query: { queryKey: getListStationLibraryQueryKey() } });
  const createSession = useCreatePracticeSession();
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState('All levels');
  const [subjectGroup, setSubjectGroup] = useState('All subjects');
  const [startingId, setStartingId] = useState<string | null>(null);
  const lastResult = useStoredResult();
  const stations = stationsQuery.data ?? [];

  const levels = useMemo(() => ['All levels', ...Array.from(new Set(stations.map((station) => station.level)))], [stations]);
  const subjectGroups = useMemo(() => ['All subjects', ...Array.from(new Set(stations.map((station) => station.subjectGroup)))], [stations]);
  const filteredStations = useMemo(
    () =>
      stations.filter((station) => {
        const query = search.toLowerCase();
        const searchText = `${station.title} ${station.subject} ${station.subjectGroup} ${station.shortTitle} ${station.brief}`.toLowerCase();
        const matchesSearch = !query || searchText.includes(query);
        return matchesSearch &&
          (level === 'All levels' || station.level === level) &&
          (subjectGroup === 'All subjects' || station.subjectGroup === subjectGroup);
      }),
    [level, search, stations, subjectGroup],
  );

  const startStation = (station: StationLibraryItem) => {
    if (station.status === 'planned') return;
    setStartingId(station.id);
    createSession.mutate(
      { data: { stationId: station.id } },
      {
        onSuccess: (session) => {
          window.localStorage.setItem(`medosce-session-${session.id}`, JSON.stringify(session));
          setLocation(`/practice/${session.id}`);
          setStartingId(null);
        },
        onError: () => setStartingId(null),
      },
    );
  };

  return (
    <div className="paper-grid page-enter mx-auto max-w-[1440px] px-5 py-10 md:px-10 md:py-14 xl:px-16">
      <section className="grid gap-8 lg:grid-cols-[1fr_300px] lg:items-end">
        <PageIntro
          eyebrow="Clinical rehearsal / 01"
          title="Make the room feel familiar before the exam."
          description="Choose a station, speak your way through it, and build the habits that hold up under pressure."
        />
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[hsl(var(--accent))]">Learn. Practice. Perform.</p>
        <div className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card)/.72)] p-5 shadow-[0_10px_35px_hsl(199_39%_22%/.04)]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[hsl(var(--muted-foreground))]">Your rhythm</span>
            <Activity size={18} className="text-[hsl(var(--accent))]" />
          </div>
          <div className="mt-5 flex items-end gap-2">
            <span className="font-serif text-4xl font-semibold text-[hsl(var(--foreground))]">{lastResult?.score ?? 0}</span>
            <span className="mb-1.5 text-xs text-[hsl(var(--muted-foreground))]">{lastResult ? 'last score' : 'start a station'}</span>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[hsl(var(--muted))]">
            <div className="h-full rounded-full bg-[hsl(var(--accent))] transition-all" style={{ width: `${lastResult?.score ?? 0}%` }} />
          </div>
          <p className="mt-3 text-xs leading-5 text-[hsl(var(--muted-foreground))]">
            {lastResult ? 'A single run is a signal, not a verdict. Keep going.' : 'One careful conversation is a good place to begin.'}
          </p>
        </div>
      </section>

      <section className="mt-14 border-t border-[hsl(var(--border))] pt-7" aria-label="Station library">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="font-serif text-2xl font-semibold tracking-[-0.03em]">Station library</h2>
              <span className="rounded-full bg-[hsl(var(--muted))] px-2.5 py-1 font-mono text-[10px] text-[hsl(var(--muted-foreground))]">{stations.length} cases</span>
            </div>
            <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">Six preserved cases, ten ready to practise, and planned cases clearly marked.</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[hsl(var(--muted-foreground))]" size={16} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search stations"
                className="h-10 w-full rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] pl-9 pr-3 text-sm outline-none transition-shadow placeholder:text-[hsl(var(--muted-foreground)/.7)] focus:ring-2 focus:ring-[hsl(var(--accent)/.25)] sm:w-52"
                data-testid="input-search-stations"
                aria-label="Search stations"
              />
            </label>
            <select
              value={subjectGroup}
              onChange={(event) => setSubjectGroup(event.target.value)}
              className="h-10 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] px-3 text-sm text-[hsl(var(--foreground))] outline-none focus:ring-2 focus:ring-[hsl(var(--accent)/.25)]"
              data-testid="select-station-subject"
              aria-label="Filter by subject"
            >
              {subjectGroups.map((option) => <option key={option}>{option}</option>)}
            </select>
            <select
              value={level}
              onChange={(event) => setLevel(event.target.value)}
              className="h-10 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] px-3 text-sm text-[hsl(var(--foreground))] outline-none focus:ring-2 focus:ring-[hsl(var(--accent)/.25)]"
              data-testid="select-station-level"
              aria-label="Filter by level"
            >
              {levels.map((option) => <option key={option}>{option}</option>)}
            </select>
          </div>
        </div>

        <div className="mt-8">
          {stationsQuery.isLoading && <SkeletonLibrary />}
          {stationsQuery.isError && (
            <div className="rounded-2xl border border-[hsl(var(--destructive)/.28)] bg-[hsl(var(--destructive)/.06)] p-7" data-testid="error-stations">
              <div className="flex items-start gap-4">
                <span className="grid size-10 place-items-center rounded-xl bg-[hsl(var(--destructive)/.12)] text-[hsl(var(--destructive))]"><Info size={19} /></span>
                <div>
                  <h3 className="font-semibold">The library is taking a moment</h3>
                  <p className="mt-1 text-sm text-[hsl(var(--muted-foreground))]">We could not load the station list. Your practice space is still here.</p>
                  <button type="button" onClick={() => stationsQuery.refetch()} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[hsl(var(--accent))]" data-testid="button-retry-stations"><RefreshCw size={15} /> Try again</button>
                </div>
              </div>
            </div>
          )}
          {!stationsQuery.isLoading && !stationsQuery.isError && stations.length === 0 && (
            <div className="rounded-2xl border border-dashed border-[hsl(var(--border))] bg-[hsl(var(--card)/.6)] px-6 py-16 text-center" data-testid="empty-stations">
              <BookOpen className="mx-auto text-[hsl(var(--accent))]" size={28} />
              <h3 className="mt-4 font-serif text-2xl font-semibold">Your library is quiet for now.</h3>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[hsl(var(--muted-foreground))]">When stations are available, they will appear here ready for a considered run.</p>
            </div>
          )}
          {!stationsQuery.isLoading && !stationsQuery.isError && stations.length > 0 && filteredStations.length === 0 && (
            <div className="rounded-2xl border border-dashed border-[hsl(var(--border))] bg-[hsl(var(--card)/.6)] px-6 py-14 text-center" data-testid="empty-filtered-stations">
              <Search className="mx-auto text-[hsl(var(--muted-foreground))]" size={25} />
              <p className="mt-3 text-sm text-[hsl(var(--muted-foreground))]">No stations match that search.</p>
              <button type="button" onClick={() => { setSearch(''); setLevel('All levels'); setSubjectGroup('All subjects'); }} className="mt-4 text-sm font-semibold text-[hsl(var(--accent))]" data-testid="button-clear-station-filter">Clear filters</button>
            </div>
          )}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredStations.map((station, index) => (
              <StationCard key={station.id} station={station} featured={index === 0} starting={startingId === station.id} onStart={() => startStation(station)} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

function StationCard({ station, featured, starting, onStart }: { station: StationLibraryItem; featured: boolean; starting: boolean; onStart: () => void }) {
  const isPlanned = station.status === 'planned';
  const statusLabel = station.status === 'preserved' ? 'Preserved' : isPlanned ? 'Planned' : 'Ready to practise';
  return (
    <article className={`group relative flex min-h-[250px] flex-col overflow-hidden rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-6 shadow-[0_12px_35px_hsl(199_39%_22%/.035)] transition-transform duration-300 hover:-translate-y-1 hover:border-[hsl(var(--accent)/.48)] ${featured ? 'md:col-span-2 md:min-h-[290px] md:p-8' : ''}`} data-testid={`card-station-${station.id}`}>
      <div className="flex items-start justify-between">
        <span className={`grid size-11 place-items-center rounded-xl ${featured ? 'bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]' : 'bg-[hsl(var(--secondary))] text-[hsl(var(--primary))]'}`}>
          <StationIcon name={station.icon} size={22} />
        </span>
        <div className="flex flex-col items-end gap-1.5">
          <span className="rounded-full bg-[hsl(var(--muted))] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[hsl(var(--muted-foreground))]">{station.level}</span>
          <span className={`rounded-full px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.06em] ${isPlanned ? 'bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))]' : 'bg-[hsl(var(--accent)/.1)] text-[hsl(var(--accent))]'}`}>{statusLabel}</span>
        </div>
      </div>
      <div className="mt-auto pt-10">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[hsl(var(--accent))]">{station.subject}</p>
        <h3 className={`mt-2 font-serif font-semibold tracking-[-0.03em] ${featured ? 'text-3xl' : 'text-2xl'}`}>{station.title}</h3>
        <p className="mt-2 line-clamp-2 max-w-xl text-sm leading-5 text-[hsl(var(--muted-foreground))]">{station.brief}</p>
      </div>
      <details className="mt-4 border-t border-[hsl(var(--border)/.75)] pt-3 text-xs text-[hsl(var(--muted-foreground))]">
        <summary className="cursor-pointer font-semibold text-[hsl(var(--primary))]">View station blueprint</summary>
        <div className="mt-3 space-y-3 leading-5">
          <p><strong>Setting:</strong> {station.clinicalSetting}</p>
          <BlueprintList title="Learning objectives" items={station.learningObjectives} />
          <p><strong>Scenario:</strong> {station.patientScenario}</p>
          <BlueprintList title="Expected history responses" items={station.expectedHistoryResponses} />
          <BlueprintList title="Examination tasks" items={station.examinationTasks} />
          <BlueprintList title="Investigations" items={station.relevantInvestigations} />
          <BlueprintList title="Critical safety actions" items={station.criticalSafetyActions} />
          <ul className="space-y-1">
            <li className="font-semibold text-[hsl(var(--foreground))]">Checklist and scoring domains</li>
            {station.checklist.map((item) => <li key={item.id}>• {item.label} <span className="uppercase">({item.category})</span></li>)}
          </ul>
          <p><strong>Rubric:</strong> {station.scoringRubric}</p>
          <BlueprintList title="Improvement suggestions" items={station.targetedFeedback} />
          <p className="rounded-lg bg-[hsl(var(--muted)/.65)] p-2">Educational simulator content; clinician and local-guideline review is required before commercial use.</p>
        </div>
      </details>
      <div className="mt-5 flex items-center justify-between border-t border-[hsl(var(--border)/.75)] pt-4">
        <span className="flex items-center gap-1.5 text-xs text-[hsl(var(--muted-foreground))]"><Clock3 size={14} /> {station.durationMinutes} min</span>
        <button type="button" onClick={onStart} disabled={starting || isPlanned} className="inline-flex items-center gap-2 rounded-lg bg-[hsl(var(--primary))] px-3.5 py-2 text-xs font-semibold text-[hsl(var(--primary-foreground))] transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-55" data-testid={`button-start-station-${station.id}`}>
          {starting ? <RefreshCw className="animate-spin" size={14} /> : isPlanned ? 'Not yet available' : <>Begin run <ArrowRight size={14} /></>}
        </button>
      </div>
    </article>
  );
}

function BlueprintList({ title, items }: { title: string; items: string[] }) {
  return (
    <ul className="space-y-1">
      <li className="font-semibold text-[hsl(var(--foreground))]">{title}</li>
      {items.map((item, index) => <li key={`${title}-${index}`}>• {item}</li>)}
    </ul>
  );
}

function Practice() {
  const { id = '' } = useParams<{ id: string }>();
  const [session, setSession] = useState<PracticeSession | null>(null);
  const [messages, setMessages] = useState<PracticeMessage[]>([]);
  const [coveredIds, setCoveredIds] = useState<string[]>([]);
  const [aiMode, setAiMode] = useState<string>('live');
  const [draft, setDraft] = useState('');
  const [timeLeft, setTimeLeft] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const [, setLocation] = useLocation();
  const sendMessage = useSendPracticeMessage();
  const completeSession = useCompletePracticeSession();

  useEffect(() => {
    const stored = window.localStorage.getItem(`medosce-session-${id}`);
    if (!stored) return;
    try {
      const parsed = JSON.parse(stored) as PracticeSession;
      setSession(parsed);
      setMessages(parsed.messages?.length ? parsed.messages : [{ id: 'opening', role: 'patient', content: parsed.station.patientOpening, createdAt: new Date().toISOString() }]);
      setCoveredIds(parsed.coveredChecklistIds ?? []);
      setAiMode(parsed.aiMode);
    } catch {
      setErrorMessage('This session could not be opened.');
    }
  }, [id]);

  const stationId = session?.station.id ?? '';
  const stationQuery = useGetStation(stationId || 'missing', {
    query: { enabled: Boolean(stationId), queryKey: getGetStationQueryKey(stationId || 'missing') },
  });
  const station = stationQuery.data ?? session?.station;
  const durationSeconds = (station?.durationMinutes ?? 8) * 60;

  useEffect(() => {
    if (!session) return;
    const start = new Date(session.startedAt).getTime();
    const tick = () => setTimeLeft(Math.max(0, durationSeconds - Math.floor((Date.now() - start) / 1000)));
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [durationSeconds, session]);

  const sendDraft = () => {
    const content = draft.trim();
    if (!content || !session || sendMessage.isPending) return;
    setErrorMessage('');
    const optimistic: PracticeMessage = { id: `local-${Date.now()}`, role: 'learner', content, createdAt: new Date().toISOString() };
    setMessages((current) => [...current, optimistic]);
    setDraft('');
    sendMessage.mutate(
      { id: session.id, data: { content } },
      {
        onSuccess: (response) => {
          const updatedMessages = [...messages, optimistic, response.message];
          const updatedSession: PracticeSession = {
            ...session,
            messages: updatedMessages,
            coveredChecklistIds: response.coveredChecklistIds,
            aiMode: response.aiMode,
          };
          window.localStorage.setItem(`medosce-session-${session.id}`, JSON.stringify(updatedSession));
          setSession(updatedSession);
          setMessages(updatedMessages);
          setCoveredIds(response.coveredChecklistIds);
          setAiMode(response.aiMode);
          if (response.aiMode === 'practice') setErrorMessage('');
        },
        onError: () => {
          setErrorMessage('The patient response did not arrive. Try sending your question again.');
        },
      },
    );
  };

  const finishStation = () => {
    if (!session || completeSession.isPending) return;
    completeSession.mutate(
      { id: session.id },
      {
        onSuccess: (results) => {
          window.localStorage.setItem('medosce-last-result', JSON.stringify(results));
          setLocation(`/results/${results.sessionId}`);
        },
        onError: () => setErrorMessage('We could not close this station yet. Your conversation is still safe; try again.'),
      },
    );
  };

  if (!session || !station) {
    return (
      <div className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-xl items-center justify-center px-6 py-16">
        <div className="w-full rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-8 text-center shadow-sm" data-testid="empty-practice-session">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-[hsl(var(--secondary))] text-[hsl(var(--primary))]"><TimerReset size={24} /></span>
          <h1 className="mt-5 font-serif text-3xl font-semibold">This room is not open.</h1>
          <p className="mt-2 text-sm leading-6 text-[hsl(var(--muted-foreground))]">{errorMessage || 'Start a station from the library to begin a practice session.'}</p>
          <Link href="/" className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[hsl(var(--primary))] px-4 py-2.5 text-sm font-semibold text-[hsl(var(--primary-foreground))]" data-testid="link-return-library"><ArrowLeft size={15} /> Return to library</Link>
        </div>
      </div>
    );
  }

  const minutes = Math.floor(timeLeft / 60).toString().padStart(2, '0');
  const seconds = (timeLeft % 60).toString().padStart(2, '0');
  const isPracticeMode = aiMode === 'practice';

  return (
    <div className="mx-auto max-w-[1450px] px-4 py-5 md:px-8 md:py-7">
      <div className="flex flex-col gap-5">
        <header className="flex flex-col gap-4 border-b border-[hsl(var(--border))] pb-5 md:flex-row md:items-end md:justify-between">
          <div>
            <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[hsl(var(--muted-foreground))] transition-colors hover:text-[hsl(var(--accent))]" data-testid="link-practice-back"><ArrowLeft size={14} /> Station library</Link>
            <div className="mt-4 flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]"><StationIcon name={station.icon} size={20} /></span>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[hsl(var(--accent))]">{station.subject}</p>
                <h1 className="font-serif text-2xl font-semibold tracking-[-0.03em] md:text-3xl" data-testid="text-practice-station-title">{station.title}</h1>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 ${timeLeft < 60 ? 'border-[hsl(var(--destructive)/.35)] bg-[hsl(var(--destructive)/.06)] text-[hsl(var(--destructive))]' : 'border-[hsl(var(--border))] bg-[hsl(var(--card))]'}`} data-testid="status-practice-timer">
              <Clock3 size={16} /><span className="font-mono text-sm font-semibold tabular-nums">{minutes}:{seconds}</span>
            </div>
            <button type="button" onClick={finishStation} disabled={completeSession.isPending} className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] px-3.5 py-2 text-xs font-semibold transition-colors hover:border-[hsl(var(--accent)/.5)] hover:text-[hsl(var(--accent))] disabled:opacity-60" data-testid="button-finish-practice">
              {completeSession.isPending ? 'Closing…' : 'Finish station'}
            </button>
          </div>
        </header>

        {isPracticeMode && (
          <div className="flex items-start gap-3 rounded-xl border border-[hsl(var(--primary)/.16)] bg-[hsl(var(--primary)/.06)] px-4 py-3 text-sm" data-testid="status-practice-mode">
            <Sparkles className="mt-0.5 shrink-0 text-[hsl(var(--primary))]" size={16} />
            <p className="leading-5 text-[hsl(var(--foreground)/.78)]"><span className="font-semibold text-[hsl(var(--primary))]">Local simulator is on.</span> This station uses a scripted clinical scenario, so you can practise without an external AI account or subscription.</p>
          </div>
        )}
        {errorMessage && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[hsl(var(--destructive)/.25)] bg-[hsl(var(--destructive)/.06)] px-4 py-3 text-sm text-[hsl(var(--destructive))]" data-testid="error-practice">
            <span>{errorMessage}</span><button type="button" onClick={() => setErrorMessage('')} aria-label="Dismiss error" data-testid="button-dismiss-practice-error"><X size={16} /></button>
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_330px]">
          <section className="flex min-h-[620px] flex-col overflow-hidden rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] shadow-[0_16px_45px_hsl(199_39%_22%/.05)]" aria-label="Patient conversation">
            <div className="flex items-center justify-between border-b border-[hsl(var(--border))] px-5 py-4 md:px-7">
              <div className="flex items-center gap-2.5">
                <span className="grid size-8 place-items-center rounded-full bg-[hsl(var(--secondary))] text-[hsl(var(--primary))]"><MessageCircle size={15} /></span>
                <div><p className="text-sm font-semibold">Conversation</p><p className="text-[11px] text-[hsl(var(--muted-foreground))]">Ask, listen, clarify</p></div>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[hsl(var(--muted-foreground))]">{messages.length} turns</span>
            </div>
            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-6 md:px-10" data-testid="conversation-message-list">
              {messages.map((message) => (
                <div key={message.id} className={`flex gap-3 ${message.role === 'learner' ? 'flex-row-reverse' : ''}`} data-testid={`message-${message.id}`}>
                  <span className={`grid size-8 shrink-0 place-items-center rounded-full text-[10px] font-bold ${message.role === 'patient' ? 'bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]' : 'bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))]'}`}>{message.role === 'patient' ? 'VP' : 'YOU'}</span>
                  <div className={`max-w-[82%] ${message.role === 'learner' ? 'items-end text-right' : ''}`}>
                    <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[hsl(var(--muted-foreground))]">{message.role === 'patient' ? 'Virtual patient' : 'Your question'}</p>
                    <div className={`rounded-2xl px-4 py-3 text-sm leading-6 ${message.role === 'patient' ? 'rounded-tl-sm bg-[hsl(var(--muted))] text-[hsl(var(--foreground))]' : 'rounded-tr-sm bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]'}`}>{message.content}</div>
                  </div>
                </div>
              ))}
              {sendMessage.isPending && <div className="flex gap-3" data-testid="status-patient-thinking"><span className="grid size-8 place-items-center rounded-full bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]"><Sparkles size={14} /></span><div className="rounded-2xl rounded-tl-sm bg-[hsl(var(--muted))] px-4 py-3"><span className="flex gap-1"><i className="size-1.5 animate-pulse rounded-full bg-[hsl(var(--muted-foreground))]" /><i className="size-1.5 animate-pulse rounded-full bg-[hsl(var(--muted-foreground))] [animation-delay:150ms]" /><i className="size-1.5 animate-pulse rounded-full bg-[hsl(var(--muted-foreground))] [animation-delay:300ms]" /></span></div></div>}
            </div>
            <div className="border-t border-[hsl(var(--border))] p-4 md:p-5">
              <div className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--background))] p-2 transition-colors focus-within:border-[hsl(var(--accent)/.6)]">
                <textarea
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendDraft(); } }}
                  placeholder="What would you like to ask the patient?"
                  rows={2}
                  maxLength={1000}
                  className="w-full resize-none bg-transparent px-2 py-1 text-sm leading-6 outline-none placeholder:text-[hsl(var(--muted-foreground)/.72)]"
                  data-testid="input-patient-question"
                  aria-label="Question for virtual patient"
                />
                <div className="flex items-center justify-between px-2 pt-1">
                  <span className="text-[10px] text-[hsl(var(--muted-foreground))]">Enter to send · Shift + Enter for a new line</span>
                  <button type="button" onClick={sendDraft} disabled={!draft.trim() || sendMessage.isPending} className="grid size-8 place-items-center rounded-lg bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))] transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40" data-testid="button-send-patient-question" aria-label="Send question"><Send size={15} /></button>
                </div>
              </div>
            </div>
          </section>

          <aside className="h-fit rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card)/.82)] p-5 lg:sticky lg:top-5" aria-label="Station checklist">
            <div className="flex items-start justify-between">
              <div><p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[hsl(var(--accent))]">Examiner lens</p><h2 className="mt-2 font-serif text-2xl font-semibold tracking-[-0.03em]">Station checklist</h2></div>
              <span className="font-mono text-sm font-semibold text-[hsl(var(--accent))]" data-testid="text-checklist-progress">{coveredIds.length}/{station.checklist.length}</span>
            </div>
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[hsl(var(--muted))]"><div className="h-full rounded-full bg-[hsl(var(--accent))] transition-all duration-500" style={{ width: `${station.checklist.length ? (coveredIds.length / station.checklist.length) * 100 : 0}%` }} /></div>
            <div className="mt-6 space-y-3">
              {station.checklist.map((item) => {
                const covered = coveredIds.includes(item.id);
                return <div key={item.id} className={`rounded-xl border p-3 transition-colors ${covered ? 'border-[hsl(var(--accent)/.28)] bg-[hsl(var(--accent)/.07)]' : 'border-[hsl(var(--border))] bg-[hsl(var(--background)/.5)]'}`} data-testid={`checklist-item-${item.id}`}>
                  <div className="flex items-start gap-3"><span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border ${covered ? 'border-[hsl(var(--accent))] bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]' : 'border-[hsl(var(--border))] text-transparent'}`}><Check size={12} strokeWidth={3} /></span><div><p className={`text-sm font-medium ${covered ? 'text-[hsl(var(--foreground))]' : 'text-[hsl(var(--muted-foreground))]'}`}>{item.label}</p><p className="mt-1 text-xs leading-5 text-[hsl(var(--muted-foreground))]">{item.hint}</p></div></div>
                </div>;
              })}
            </div>
            <div className="mt-5 flex gap-2 rounded-xl bg-[hsl(var(--secondary)/.55)] p-3 text-xs leading-5 text-[hsl(var(--muted-foreground))]"><Lightbulb className="mt-0.5 shrink-0 text-[hsl(var(--accent))]" size={15} /><span>Do not chase the checklist. Let the patient&apos;s story guide your next question.</span></div>
          </aside>
        </div>
      </div>
    </div>
  );
}

function Results() {
  const { id = '' } = useParams<{ id: string }>();
  const result = useStoredResult();
  const [, setLocation] = useLocation();
  const createSession = useCreatePracticeSession();
  const restart = () => {
    if (!result) return;
    createSession.mutate({ data: { stationId: result.station.id } }, { onSuccess: (session) => { window.localStorage.setItem(`medosce-session-${session.id}`, JSON.stringify(session)); setLocation(`/practice/${session.id}`); } });
  };

  if (!result || result.sessionId !== id) {
    return (
      <div className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-xl items-center justify-center px-6 py-16">
        <div className="w-full rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-8 text-center" data-testid="empty-results">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-[hsl(var(--secondary))] text-[hsl(var(--primary))]"><FileText size={23} /></span>
          <h1 className="mt-5 font-serif text-3xl font-semibold">Feedback waits at the end of a run.</h1>
          <p className="mt-2 text-sm leading-6 text-[hsl(var(--muted-foreground))]">Complete a station to see the examiner lens, coaching notes, and your next focus.</p>
          <Link href="/" className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[hsl(var(--primary))] px-4 py-2.5 text-sm font-semibold text-[hsl(var(--primary-foreground))]" data-testid="link-results-library"><ArrowLeft size={15} /> Browse stations</Link>
        </div>
      </div>
    );
  }

  const covered = result.feedback.filter((item) => item.status === 'covered').length;
  const completedItems = result.feedback.filter((item) => item.status === 'covered');
  const missedItems = result.feedback.filter((item) => item.status === 'missed');
  const scoreBreakdown = result.scoreBreakdown ?? [];
  const score = Math.max(0, Math.min(100, result.score));
  return (
    <div className="paper-grid mx-auto max-w-[1200px] px-5 py-10 md:px-10 md:py-14">
      <div className="flex flex-col gap-5 border-b border-[hsl(var(--border))] pb-8 md:flex-row md:items-end md:justify-between">
        <PageIntro eyebrow="Examiner lens / completed" title="A useful debrief, while the room is still fresh." description={`${result.station.shortTitle} · ${result.station.subject}`} />
        <div className="flex gap-2">
          <button type="button" onClick={restart} disabled={createSession.isPending} className="inline-flex items-center gap-2 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] px-4 py-2.5 text-sm font-semibold hover:border-[hsl(var(--accent)/.5)] hover:text-[hsl(var(--accent))] disabled:opacity-60" data-testid="button-restart-station"><RefreshCw size={15} /> {createSession.isPending ? 'Opening…' : 'Run again'}</button>
          <Link href="/" className="inline-flex items-center gap-2 rounded-xl bg-[hsl(var(--primary))] px-4 py-2.5 text-sm font-semibold text-[hsl(var(--primary-foreground))]" data-testid="link-results-home">Library <ArrowRight size={15} /></Link>
        </div>
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-[300px_1fr]">
        <section className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-6" data-testid="card-results-score">
          <div className="flex items-start justify-between"><div><p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[hsl(var(--accent))]">Station score</p><p className="mt-3 font-serif text-2xl font-semibold">{result.grade}</p></div><span className="rounded-full bg-[hsl(var(--secondary))] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-[hsl(var(--primary))]">Local simulator</span></div>
          <div className="relative mx-auto mt-7 grid size-44 place-items-center rounded-full score-ring" style={{ '--score': `${score}%` } as CSSProperties}><span className="relative z-10 text-center"><strong className="block font-serif text-5xl font-semibold tracking-[-0.06em]">{score}</strong><small className="font-mono text-[10px] uppercase tracking-[0.15em] text-[hsl(var(--muted-foreground))]">out of 100</small></span></div>
          <div className="mt-7 flex items-center justify-between border-t border-[hsl(var(--border))] pt-4 text-xs"><span className="text-[hsl(var(--muted-foreground))]">Checklist covered</span><strong className="font-mono">{covered}/{result.feedback.length}</strong></div>
        </section>

        <div className="space-y-5">
          <section className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-6 md:p-7" data-testid="card-results-summary">
            <div className="flex items-center gap-2 text-[hsl(var(--accent))]"><Sparkles size={17} /><span className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em]">Overall reflection</span></div>
            <p className="mt-4 max-w-3xl font-serif text-2xl font-medium leading-[1.25] tracking-[-0.02em] text-[hsl(var(--foreground))]">“{result.summary}”</p>
            <div className="mt-6 flex items-start gap-3 rounded-xl bg-[hsl(var(--secondary)/.52)] p-4"><UserRound className="mt-0.5 shrink-0 text-[hsl(var(--primary))]" size={17} /><div><p className="text-xs font-semibold uppercase tracking-[0.12em] text-[hsl(var(--primary))]">Examiner note</p><p className="mt-1 text-sm leading-6 text-[hsl(var(--foreground)/.72)]">{result.examinerNote}</p></div></div>
          </section>

          <section className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-6 md:p-7" data-testid="card-results-checklist-summary">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[hsl(var(--accent))]">Checklist outcome</p>
                <h2 className="mt-2 font-serif text-2xl font-semibold tracking-[-0.03em]">Completed and missed domains</h2>
              </div>
              <span className="font-mono text-sm font-semibold text-[hsl(var(--accent))]">{covered}/{result.feedback.length}</span>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[hsl(var(--accent)/.2)] bg-[hsl(var(--accent)/.06)] p-4" data-testid="results-completed-items">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[hsl(var(--accent))]">Completed</p>
                {completedItems.length > 0 ? (
                  <ul className="mt-3 space-y-2 text-sm leading-5">
                    {completedItems.map((item) => <li key={item.checklistId} className="flex gap-2"><CheckCircle2 className="mt-0.5 shrink-0 text-[hsl(var(--accent))]" size={15} />{item.label}</li>)}
                  </ul>
                ) : (
                  <p className="mt-3 text-sm leading-5 text-[hsl(var(--muted-foreground))]">No checklist domains were covered yet.</p>
                )}
              </div>
              <div className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--background)/.5)] p-4" data-testid="results-missed-items">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[hsl(var(--muted-foreground))]">Missed</p>
                {missedItems.length > 0 ? (
                  <ul className="mt-3 space-y-2 text-sm leading-5 text-[hsl(var(--muted-foreground))]">
                    {missedItems.map((item) => <li key={item.checklistId} className="flex gap-2"><Info className="mt-0.5 shrink-0" size={15} />{item.label}</li>)}
                  </ul>
                ) : (
                  <p className="mt-3 text-sm leading-5 text-[hsl(var(--muted-foreground))]">All checklist domains were covered.</p>
                )}
              </div>
            </div>
            <div className="mt-4 flex items-start gap-3 rounded-xl bg-[hsl(var(--secondary)/.52)] p-4" data-testid="results-improvement-suggestions">
              <Lightbulb className="mt-0.5 shrink-0 text-[hsl(var(--accent))]" size={17} />
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[hsl(var(--primary))]">Improvement suggestions</p>
                <p className="mt-1 text-sm leading-6 text-[hsl(var(--foreground)/.72)]">
                  {missedItems.length > 0
                    ? missedItems.map((item) => item.coaching).join(' ')
                    : 'Keep the same systematic structure, and reflect the patient’s answers back before moving on.'}
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-6 md:p-7" data-testid="card-results-breakdown">
            <div className="flex items-end justify-between">
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[hsl(var(--accent))]">Examiner scoring</p>
                <h2 className="mt-2 font-serif text-2xl font-semibold tracking-[-0.03em]">Four habits that shape the run</h2>
              </div>
              <span className="text-xs text-[hsl(var(--muted-foreground))]">25 points each</span>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {scoreBreakdown.map((item) => (
                <div key={item.category} className="rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--background)/.5)] p-4" data-testid={`score-${item.category}`}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold">{item.label}</span>
                    <span className="font-mono text-sm font-semibold text-[hsl(var(--accent))]">{item.score}/{item.maxScore}</span>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[hsl(var(--muted))]">
                    <div className="h-full rounded-full bg-[hsl(var(--accent))] transition-all" style={{ width: `${(item.score / item.maxScore) * 100}%` }} />
                  </div>
                  <p className="mt-3 text-xs leading-5 text-[hsl(var(--muted-foreground))]">{item.comment}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-6 md:p-7" data-testid="card-results-feedback">
            <div className="flex items-end justify-between"><div><p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[hsl(var(--accent))]">Checklist review</p><h2 className="mt-2 font-serif text-2xl font-semibold tracking-[-0.03em]">What to keep noticing</h2></div><span className="text-xs text-[hsl(var(--muted-foreground))]">{result.feedback.length} observations</span></div>
            <div className="mt-6 divide-y divide-[hsl(var(--border))]">
              {result.feedback.map((item) => {
                const isCovered = item.status === 'covered';
                return <div key={item.checklistId} className="flex gap-4 py-4 first:pt-0 last:pb-0" data-testid={`feedback-item-${item.checklistId}`}>
                  <span className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg ${isCovered ? 'bg-[hsl(var(--accent)/.13)] text-[hsl(var(--accent))]' : 'bg-[hsl(var(--muted))] text-[hsl(var(--muted-foreground))]'}`}>{isCovered ? <CheckCircle2 size={16} /> : <Info size={16} />}</span>
                  <div><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-semibold">{item.label}</h3><span className={`text-[10px] font-semibold uppercase tracking-[0.12em] ${isCovered ? 'text-[hsl(var(--accent))]' : 'text-[hsl(var(--muted-foreground))]'}`}>{isCovered ? 'Covered' : 'Keep in view'}</span></div><p className="mt-1.5 text-sm leading-6 text-[hsl(var(--muted-foreground))]">{item.coaching}</p></div>
                </div>;
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function Router() {
  const [location] = useLocation();
  return (
    <ErrorBoundary resetKey={location}>
      <AppShell>
        <Switch>
          <Route path="/" component={Home} />
          <Route path="/practice/:id" component={Practice} />
          <Route path="/results/:id" component={Results} />
          <Route component={NotFound} />
        </Switch>
      </AppShell>
    </ErrorBoundary>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;