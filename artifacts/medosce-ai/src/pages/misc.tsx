import { useEffect, useRef, useState } from 'react';
import { Redirect } from 'wouter';
import { Award, Download, Lock, Upload } from 'lucide-react';
import { Bar, Btn, Chip, Disclaimer, LinkBtn, PageHeader } from '@/components/kit';
import { LEGACY_RESULT_KEY, exportBackup, getState, importBackup, readLegacyResult, resetModule, update, useLearner } from '@/lib/store';
import { achievements } from '@/lib/derived';
import { useToast } from '@/hooks/use-toast';

export function Achievements() {
  const { state } = useLearner();
  const list = achievements(state);
  const earned = list.filter((a) => a.progress >= a.target).length;
  return (
    <div className="mx-auto max-w-[1320px] space-y-6 px-4 py-6 md:px-8 md:py-8">
      <PageHeader eyebrow="Achievements" title={`${earned} of ${list.length} earned`} description="Milestones unlock only from activity recorded on this device." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((a) => {
          const ok = a.progress >= a.target;
          return (
            <article key={a.id} className={`surface p-5 ${ok ? 'border-[hsl(var(--gold)/.5)]' : ''}`} data-testid={`card-achievement-${a.id}`}>
              <div className="flex items-center justify-between">
                <span className={`grid size-10 place-items-center rounded-xl ${ok ? 'bg-gold-soft text-gold' : 'bg-muted text-muted-foreground'}`}>{ok ? <Award size={19} /> : <Lock size={17} />}</span>
                {ok ? <Chip tone="gold">Earned</Chip> : <Chip>{a.progress}/{a.target}</Chip>}
              </div>
              <h3 className="mt-4 font-bold">{a.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{a.description}</p>
              <div className="mt-4"><Bar value={a.progress} max={a.target} tone={ok ? 'gold' : 'primary'} /></div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export function SettingsPage() {
  const { state, storageError } = useLearner();
  const { toast } = useToast();
  const [name, setName] = useState(state.profile.name);
  const [programme, setProgramme] = useState(state.profile.programme);
  const [goal, setGoal] = useState(String(state.profile.dailyGoalMinutes));
  const [confirm, setConfirm] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const save = () => {
    const saved = update((s) => { s.profile = { name: name.trim().slice(0, 60), programme: programme.trim().slice(0, 60) || 'Clinical years', dailyGoalMinutes: Math.max(5, Math.min(240, Number(goal) || 20)) }; });
    toast({ title: saved ? 'Profile saved' : 'Profile not saved to device', description: saved ? 'Stored on this device only.' : 'Changes remain in this tab. Check the storage warning and export a backup.', variant: saved ? undefined : 'destructive' });
  };
  const download = () => {
    const blob = new Blob([exportBackup()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `medosce-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    URL.revokeObjectURL(url);
  };
  const onImport = async (f: File | undefined) => {
    if (!f) return;
    const err = importBackup(await f.text());
    toast({ title: err ? 'Import problem' : 'Backup imported', description: err ?? 'Your progress was merged with this device.', variant: err ? 'destructive' : undefined });
  };
  const resets: { id: 'flash' | 'mcq' | 'cases' | 'plan' | 'all'; label: string }[] = [
    { id: 'flash', label: 'Flashcard ratings and schedule' }, { id: 'mcq', label: 'MCQ answers, bookmarks and tests' }, { id: 'cases', label: 'Case reading progress' }, { id: 'plan', label: 'Learning plan' },
  ];
  const sizeKb = Math.round(JSON.stringify(getState()).length / 1024);

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 md:py-8">
      <PageHeader eyebrow="Settings" title="Profile and data" description="MedOSCE has no accounts or cloud sync. Your profile and progress live in this browser." />
      <section className="surface space-y-4 p-5">
        <h2 className="font-semibold">Profile</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm"><span className="text-xs font-semibold text-muted-foreground">Display name</span><input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} className="mt-1 h-10 w-full rounded-xl border border-border bg-card px-3" data-testid="input-profile-name" /></label>
          <label className="text-sm"><span className="text-xs font-semibold text-muted-foreground">Programme or year</span><input value={programme} onChange={(e) => setProgramme(e.target.value)} maxLength={60} className="mt-1 h-10 w-full rounded-xl border border-border bg-card px-3" data-testid="input-profile-programme" /></label>
          <label className="text-sm"><span className="text-xs font-semibold text-muted-foreground">Daily goal (minutes)</span><input type="number" min={5} max={240} value={goal} onChange={(e) => setGoal(e.target.value)} className="mt-1 h-10 w-full rounded-xl border border-border bg-card px-3" data-testid="input-daily-goal" /></label>
        </div>
        <Btn onClick={save} data-testid="button-save-profile">Save profile</Btn>
      </section>

      <section className="surface space-y-3 p-5">
        <h2 className="font-semibold">Backup</h2>
        <p className="text-sm text-muted-foreground">Export a JSON file with your attempts, frozen results, transcripts, ratings, answers, bookmarks and plan ({sizeKb} KB). Import merges into this device without deleting existing attempts.</p>
        {storageError && <p className="text-sm text-destructive">{storageError}</p>}
        <div className="flex flex-wrap gap-2">
          <Btn onClick={download} data-testid="button-export-backup"><Download size={15} /> Export backup</Btn>
          <Btn variant="secondary" onClick={() => fileRef.current?.click()} data-testid="button-import-backup"><Upload size={15} /> Import backup</Btn>
          <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={(e) => { void onImport(e.target.files?.[0]); e.target.value = ''; }} />
        </div>
      </section>

      <section className="surface space-y-3 p-5">
        <h2 className="font-semibold">Reset progress</h2>
        <p className="text-sm text-muted-foreground">Resetting these module records cannot be undone. OSCE history, measured activity time, the original <code className="text-xs">{LEGACY_RESULT_KEY}</code> and session transcripts are retained.</p>
        <ul className="divide-y divide-border">
          {resets.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <span className="text-sm">{r.label}</span>
              {confirm === r.id ? (
                <span className="flex gap-2"><Btn variant="danger" onClick={() => { resetModule(r.id); setConfirm(null); toast({ title: 'Reset complete' }); }} data-testid={`button-confirm-reset-${r.id}`}>Confirm reset</Btn><Btn variant="ghost" onClick={() => setConfirm(null)}>Cancel</Btn></span>
              ) : <Btn variant="ghost" onClick={() => setConfirm(r.id)} data-testid={`button-reset-${r.id}`}>Reset</Btn>}
            </li>
          ))}
        </ul>
      </section>
      <Disclaimer />
    </div>
  );
}

export function Help() {
  const faqs = [
    ['How is my OSCE scored?', 'New attempts use the clinical v2 rubric: weighted criteria across history, examination, clinical reasoning and diagnosis, and management and communication. Missing critical items and choosing inappropriate actions reduce the relevant domain. Older results keep their original legacy v1 score and are never regraded.'],
    ['Why did my session say it could not be resumed?', 'Practice sessions are held in server memory. If the server restarts, the session ends. Your transcript stays on this device and you can start a fresh attempt.'],
    ['How is time measured?', 'Only while the page is visible and you are inside a station, deck, quiz or case. Hidden tabs pause the timer.'],
    ['Where is my data stored?', 'In this browser only. There is no account or cloud sync. Use Settings to export a backup before changing devices or clearing browser data.'],
    ['Is the content medical advice?', 'No. All scenarios, cases and questions are educational simulations that require qualified clinician review and local guideline checks.'],
    ['How do flashcards schedule?', 'Know moves a card up a box (1, 3, 7, 14 then 30 days). Don\u2019t know returns it in 10 minutes and saves it as difficult.'],
  ];
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 md:py-8">
      <PageHeader eyebrow="Help and support" title="How MedOSCE works" description="Short answers to the questions students ask most." />
      <div className="space-y-2">
        {faqs.map(([q, a]) => (
          <details key={q} className="surface group p-5">
            <summary className="cursor-pointer list-none font-semibold">{q}</summary>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{a}</p>
          </details>
        ))}
      </div>
      <section className="surface p-5">
        <h2 className="font-semibold">Need something else?</h2>
        <p className="mt-1 text-sm text-muted-foreground">For clinical-content questions, consult a qualified clinical teacher or your training programme. There is no in-app support channel yet.</p>
        <div className="mt-3 flex gap-2"><LinkBtn href="/osce">Practise a station</LinkBtn><LinkBtn href="/settings" variant="secondary">Export backup</LinkBtn></div>
      </section>
    </div>
  );
}

/** Legacy /practice without an ID: open the latest unfinished attempt, otherwise the library. */
export function LegacyPractice() {
  const open = Object.values(getState().attempts).filter((a) => a.status === 'in-progress').sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
  return <Redirect to={open ? `/practice/${open.id}` : '/osce'} replace />;
}

/** Legacy /results without an ID: open the most recent saved result. */
export function LegacyResults() {
  const [target, setTarget] = useState<string | null>(null);
  useEffect(() => {
    let id: string | undefined;
    id = readLegacyResult()?.sessionId;
    if (!id) id = Object.values(getState().attempts).filter((a) => a.status === 'completed').sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))[0]?.id;
    setTarget(id ? `/results/${id}` : '/my-learning');
  }, []);
  return target ? <Redirect to={target} replace /> : null;
}
