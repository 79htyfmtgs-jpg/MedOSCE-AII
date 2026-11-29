import { useMemo, useState } from 'react';
import { getGetAssistantStatusQueryKey, useGetAssistantStatus } from '@workspace/api-client-react';
import { ArrowDownWideNarrow, LoaderCircle } from 'lucide-react';
import { Btn, Chip } from '@/components/kit';
import { requestAssistantPlan } from '@/simulation/assistant-client';
import { educationalFeedback } from '@/simulation/tutor';
import { errText } from './sim-ui';
import type { SimAttempt, SimCase } from '@/simulation/types';

export function EducationalFeedback({ c, attempt }: { c: SimCase; attempt: SimAttempt }) {
  const [aiEnabled, setAiEnabled] = useState(false);
  const [ordering, setOrdering] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [focus, setFocus] = useState<Awaited<ReturnType<typeof requestAssistantPlan>>['focus'] | undefined>();
  const query = useGetAssistantStatus({ query: { enabled: aiEnabled, retry: false, staleTime: 10_000, queryKey: getGetAssistantStatusQueryKey() } });
  const initial = useMemo(() => educationalFeedback(c, attempt), [c, attempt]);
  if (!attempt.result) return null;
  const cards = focus ? educationalFeedback(c, attempt, { style:'brief', focus, source:'model', notice:'' }).cards : initial.cards;
  const generate = async () => {
    setError(''); setNotice(''); setOrdering(true);
    try {
      const plan = await requestAssistantPlan({
        caseId: c.id as 'sim-acs' | 'sim-anaphylaxis',
        purpose: 'examiner', signals: initial.signals,
      }, aiEnabled);
      if (plan.source === 'model') {
        setFocus(plan.focus);
        setNotice('Local model selected the order of case-authored feedback priorities only. Feedback text and the frozen result remain unchanged.');
        void query.refetch();
      } else {
        setFocus(undefined);
        setNotice(`${plan.notice} The feedback below is deterministic and based on the frozen checklist.`);
      }
    } catch(e) { setError(errText(e)); }
    finally { setOrdering(false); }
  };
  const modelReady = aiEnabled && query.data?.state === 'ready';
  return (
    <section className="surface p-5" data-testid="panel-educational-feedback">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="eyebrow">Educational feedback</p><p className="mt-1 max-w-2xl text-xs leading-5 text-muted-foreground">Case-grounded review of the recorded checklist and transparent communication phrase checks. Informational only; never changes the frozen score or official result.</p></div>
        <label className="flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-border bg-card px-3 text-xs font-semibold">
          <input type="checkbox" checked={aiEnabled} onChange={e=>{setAiEnabled(e.target.checked);setFocus(undefined);setNotice('');}} data-testid="switch-ai-examiner" />
          Optional local AI prioritisation
        </label>
      </div>
      {aiEnabled && <p className="mt-2 text-[11px] text-muted-foreground" data-testid="text-examiner-status">{query.isLoading ? 'Checking model availability…' : query.data?.message ?? 'Model status is unavailable. Use deterministic feedback.'} No generated clinical prose or model-written feedback is used.</p>}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Btn variant="secondary" disabled={ordering} onClick={generate} data-testid="button-generate-feedback">{ordering ? <LoaderCircle size={15} className="animate-spin" /> : <ArrowDownWideNarrow size={15} />}{ordering ? 'Reviewing' : aiEnabled ? 'Try AI prioritisation' : 'Show deterministic feedback'}</Btn>
        <Chip tone={modelReady && focus ? 'success' : 'muted'}>{modelReady && focus ? 'Optional AI-prioritized' : 'Deterministic case review'}</Chip>
      </div>
      {(error || notice || query.isError && aiEnabled) && <p role={error ? 'alert' : 'status'} className={`mt-2 rounded-lg px-3 py-2 text-xs ${error ? 'bg-destructive/5 text-destructive' : 'bg-muted/50 text-muted-foreground'}`} data-testid="text-feedback-notice">{error || notice || 'Model status could not be checked. Deterministic case review remains available.'}</p>}
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {cards.map((card,i)=><article key={card.id} className="rounded-xl border border-border bg-card p-4" data-testid={`card-feedback-${card.id}`}>
          <div className="flex items-start gap-2"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-secondary font-mono text-[10px] font-bold text-primary">{String(i+1).padStart(2,'0')}</span><h2 className="text-sm font-semibold">{card.title}</h2></div>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{card.text}</p>
        </article>)}
      </div>
      <p className="mt-3 text-[11px] text-muted-foreground">Communication indicators count transparent surface phrases only. They are not validated ratings; human educator review is still needed.</p>
    </section>
  );
}
