import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { getGetAssistantStatusQueryKey, useGetAssistantStatus } from '@workspace/api-client-react';
import { Bot, LoaderCircle, Mic, MicOff, Send, Volume2, VolumeX } from 'lucide-react';
import { Btn, Chip } from '@/components/kit';
import { requestAssistantPlan } from '@/simulation/assistant-client';
import { offlinePlan, patientReply } from '@/simulation/patient';
import { recordPatientTurn } from '@/simulation/store';
import { createVoiceController } from '@/simulation/voice';
import type { SimAttempt, SimCase } from '@/simulation/types';
import { errText } from './sim-ui';

export function PatientConversation({ c, attempt, live }: { c: SimCase; attempt: SimAttempt; live: boolean }) {
  const [enabled, setEnabled] = useState(false);
  const [voiceMode, setVoiceMode] = useState(false);
  const [consent, setConsent] = useState(false);
  const [muted, setMuted] = useState(false);
  const [listening, setListening] = useState(false);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const abortRef = useRef<AbortController | null>(null);
  const voice = useMemo(() => createVoiceController(), []);
  const modelQuery = useGetAssistantStatus({
    query: { enabled, retry: false, staleTime: 10_000, queryKey: getGetAssistantStatusQueryKey() },
  });
  const turns = attempt.conversation ?? [];
  const canSpeak = voice.capabilities.input;
  const canReplay = voice.capabilities.output;
  const modelReady = enabled && modelQuery.data?.state === 'ready';

  useEffect(() => {
    abortRef.current?.abort(); abortRef.current = null;
    voice.abort(); voice.cancelSpeech(); setListening(false); setPending(false);
  }, [attempt.id, live, voice]);
  useEffect(() => () => { abortRef.current?.abort(); voice.dispose(); }, [voice]);
  useEffect(() => {
    if (!voiceMode || !live) {
      voice.abort(); voice.cancelSpeech(); setListening(false); setConsent(false);
    }
  }, [voiceMode, live, voice]);

  const submit = async (event?: FormEvent) => {
    event?.preventDefault();
    const text = draft.trim();
    if (!live || pending || !text || text.length > 1200) return;
    voice.abort(); voice.cancelSpeech(); setListening(false); setError(''); setNotice(''); setPending(true);
    const controller = new AbortController(); abortRef.current = controller;
    try {
      const local = patientReply(c, text, turns);
      const plan = await requestAssistantPlan({
        caseId: c.id as 'sim-acs' | 'sim-anaphylaxis',
        purpose: 'patient',
        signals: local.signals,
      }, enabled, controller.signal);
      if (controller.signal.aborted) return;
      if (plan.source === 'model') void modelQuery.refetch();
      const turnId = crypto.randomUUID();
      recordPatientTurn(attempt.id, turnId, text, plan, voiceMode ? 'voice' : 'text');
      setDraft('');
      setNotice(plan.notice);
      if (voiceMode && !muted && canReplay) {
        const saved = (attempt.conversation ?? []);
        const committed = saved.find(t => t.id === turnId);
        const reply = patientReply(c, text, saved, plan.style);
        voice.speak(committed?.response ?? reply.response, setError);
      }
    } catch (e) {
      if (!controller.signal.aborted) setError(errText(e));
    } finally {
      if (abortRef.current === controller) { abortRef.current = null; setPending(false); }
    }
  };
  const startMic = () => {
    setError(''); setVoiceMode(true);
    voice.start(setDraft, setError, setListening);
  };

  return (
    <section className="mb-5 rounded-2xl border border-primary/15 bg-secondary/35 p-3 md:p-4" data-testid="panel-patient-conversation">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2"><p className="eyebrow flex items-center gap-1.5"><Bot size={14} /> Patient conversation</p><Chip tone={enabled && modelReady ? 'success' : enabled && modelQuery.data?.configured ? 'warning' : 'muted'} data-testid="status-ai-patient">{modelReady ? 'Local model available' : enabled && modelQuery.data?.configured ? 'Model not verified' : enabled ? 'Deterministic fallback' : 'Optional assistant off'}</Chip></div>
          <p className="mt-1 max-w-2xl text-xs leading-5 text-muted-foreground">Ask naturally. Replies use only this fictional case’s authored history. Matching questions enter the same checklist as the buttons above; voice conversations are optional.</p>
        </div>
        <label className="flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-border bg-card px-3 text-xs font-semibold">
          <input type="checkbox" checked={enabled} onChange={e => { setEnabled(e.target.checked); setNotice(''); setError(''); }} disabled={!live || pending} aria-label="Enable optional local AI framing" data-testid="switch-ai-patient" />
          Optional AI framing
        </label>
      </header>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-xl border border-border bg-card p-1" role="group" aria-label="Conversation mode">
          <button type="button" onClick={() => { setVoiceMode(false); setListening(false); voice.abort(); voice.cancelSpeech(); }} aria-pressed={!voiceMode} data-testid="button-mode-text" className={`min-h-9 rounded-lg px-3 text-xs font-semibold ${voiceMode ? 'text-muted-foreground' : 'bg-secondary text-primary'}`}>Text</button>
          <button type="button" onClick={() => setVoiceMode(true)} disabled={!live} aria-pressed={voiceMode} data-testid="button-mode-voice" className={`min-h-9 rounded-lg px-3 text-xs font-semibold disabled:opacity-45 ${voiceMode ? 'bg-secondary text-primary' : 'text-muted-foreground'}`}>Voice</button>
        </div>
        {voiceMode && (
          <>
            <label className="flex min-h-9 items-center gap-2 text-xs">
              <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} data-testid="checkbox-voice-consent" />
              I understand browser speech recognition may send audio to its provider
            </label>
            {!canSpeak && <Chip tone="warning">Voice input unsupported here; type instead.</Chip>}
            {!canReplay && <Chip tone="warning">Speech output unsupported; replies remain visible.</Chip>}
            <Btn variant="secondary" disabled={!live || !consent || !canSpeak || listening || pending} onClick={startMic} data-testid="button-mic-start"><Mic size={14} /> Start microphone</Btn>
            <Btn variant="ghost" disabled={!listening} onClick={() => voice.stop()} data-testid="button-mic-stop"><MicOff size={14} /> Stop recording</Btn>
            <Btn variant="ghost" disabled={!voiceMode} onClick={() => { voice.abort(); voice.cancelSpeech(); setListening(false); setVoiceMode(false); setDraft(''); }} data-testid="button-voice-disable">Disable voice</Btn>
            <Btn variant="ghost" disabled={!voiceMode || !canReplay} onClick={() => { voice.cancelSpeech(); setMuted(v => !v); }} data-testid="switch-mute">{muted ? <VolumeX size={14} /> : <Volume2 size={14} />}{muted ? 'Muted' : 'Mute voice'}</Btn>
            <p className="w-full text-[11px] leading-4 text-muted-foreground">Voice input uses your browser’s speech service and may require internet. This app does not record or upload audio. Browser support varies; voice is never automatically submitted. Use the visible editable transcript and Send button.</p>
          </>
        )}
      </div>
      {enabled && <p className="mt-2 text-[11px] leading-4 text-muted-foreground" data-testid="text-assistant-status">{modelQuery.isLoading ? 'Checking whether an optional local model is available…' : modelQuery.data?.message ?? 'Model status is unavailable. Deterministic case-grounded conversation remains usable.'} The model selects approved phrasing style only; it never writes patient dialogue or changes clinical state or scores.{modelQuery.data?.configured ? ' Model endpoint stays server-side.' : ' No model is currently configured for this project.'}</p>}

      <ol className="mt-3 max-h-72 space-y-2 overflow-y-auto rounded-xl border border-border bg-card p-3" aria-live="polite" aria-label="Patient conversation transcript" data-testid="panel-patient-transcript">
        {turns.length === 0 && <li className="text-xs text-muted-foreground">No conversation yet. Select a question above or type a patient question below.</li>}
        {turns.map(t => <li key={t.id} className="grid gap-1.5 text-sm" data-testid={`turn-patient-${t.id}`}>
          <p><span className="mr-1.5 text-[10px] font-semibold uppercase text-primary">Student</span>{t.input}</p>
          <p className="border-l-2 border-[hsl(var(--gold))] pl-3"><span className="mr-1.5 text-[10px] font-semibold uppercase text-muted-foreground">{c.patient.name.replace(/\s*\(fictional\)/i,'')} · {t.source === 'model' ? 'AI-framed' : 'case-authored'} · {String(Math.floor(t.at/60)).padStart(2,'0')}:{String(t.at%60).padStart(2,'0')}</span>{t.response}
            {voiceMode && canReplay && !muted && <button type="button" className="ml-2 inline-flex items-center gap-1 text-xs text-primary underline" onClick={() => voice.speak(t.response,setError)} data-testid={`button-replay-response-${t.id}`}><Volume2 size={12} /> Replay</button>}</p>
        </li>)}
      </ol>
      <form className="mt-3 flex flex-col gap-2 sm:flex-row" onSubmit={submit}>
        <label htmlFor="input-patient-question" className="sr-only">Question for the patient</label>
        <textarea id="input-patient-question" value={draft} onChange={e => setDraft(e.target.value.slice(0,1200))} placeholder="Ask a focused question about symptoms or history…" rows={2} maxLength={1200} disabled={!live || pending} data-testid="input-patient-question" className="min-h-11 flex-1 resize-y rounded-xl border border-border bg-card px-3 py-2 text-sm outline-none focus:border-primary/50 disabled:opacity-60" />
        <Btn type="submit" disabled={!live || pending || !draft.trim()} data-testid="button-send-question">{pending ? <LoaderCircle size={15} className="animate-spin" /> : <Send size={15} />}{pending ? 'Thinking' : 'Ask patient'}</Btn>
      </form>
      {(error || notice) && <p role={error ? 'alert' : 'status'} className={`mt-2 rounded-lg px-3 py-2 text-xs ${error ? 'bg-destructive/5 text-destructive' : 'bg-muted/50 text-muted-foreground'}`} data-testid="text-patient-notice">{error || notice}</p>}
      {modelQuery.isError && enabled && <p role="status" className="mt-2 text-xs text-muted-foreground">Model status could not be checked. Case-authored replies remain active.</p>}
      {!live && <p className="mt-2 text-[11px] text-muted-foreground">Resume the encounter to ask or record another question.</p>}
    </section>
  );
}

export function TranscriptReadOnly({ attempt, patientName }: { attempt: SimAttempt; patientName?: string }) {
  const turns = attempt.conversation ?? [];
  if (!turns.length) return null;
  return <section className="surface p-5" data-testid="panel-patient-transcript-final"><p className="eyebrow">Conversation record · {patientName ?? 'Fictional patient'}</p><ol className="mt-3 space-y-3">{turns.map(t=><li key={t.id} className="border-l-2 border-border pl-3 text-sm"><p><span className="text-xs font-semibold text-primary">Student</span> · {t.input}</p><p className="mt-1"><span className="text-xs font-semibold text-muted-foreground">Patient</span> · {t.response}</p><p className="mt-1 text-[10px] text-muted-foreground">{t.mode} · {t.source === 'model' ? 'AI-selected presentation' : 'deterministic case response'}</p></li>)}</ol></section>;
}
