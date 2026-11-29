import type { AssistantPlanInput, AssistantPlan, AssistantStatus } from '@workspace/api-zod';

export type PlanInput = AssistantPlanInput;
export interface PlanProvider {
  plan(input: PlanInput, signal: AbortSignal): Promise<unknown>;
}
const FOCUS = ['history', 'examination', 'investigation', 'reasoning', 'safety', 'communication', 'revision'] as const;
export function allowedFocus(input: PlanInput): AssistantPlan['focus'] {
  const map: Record<string, AssistantPlan['focus'][number]> = {
    'safety-error': 'safety', 'missing-history': 'history', 'missing-examination': 'examination',
    'missing-investigation': 'investigation', 'reasoning-error': 'reasoning', communication: 'communication', revision: 'revision',
  };
  return [...new Set(input.signals.flatMap(s => map[s] ? [map[s]!] : []))];
}
export function fallbackPlan(input: PlanInput, notice: string): AssistantPlan {
  return { style: input.signals.includes('hostile') ? 'concerned' : input.signals.includes('polite') || input.signals.includes('empathy') ? 'warm' : 'brief', focus: allowedFocus(input), source: 'deterministic', notice };
}
export function validateModelPlan(value: unknown, input: PlanInput): Pick<AssistantPlan, 'style' | 'focus'> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid plan');
  const v = value as Record<string, unknown>;
  if (Object.keys(v).some(k => k !== 'style' && k !== 'focus') ||
      !['brief', 'warm', 'concerned'].includes(String(v.style)) || !Array.isArray(v.focus) || v.focus.length > 7 ||
      v.focus.some(f => typeof f !== 'string' || !FOCUS.includes(f as typeof FOCUS[number]) || !allowedFocus(input).includes(f as AssistantPlan['focus'][number])) ||
      new Set(v.focus).size !== v.focus.length) throw new Error('Unsafe plan');
  return { style: v.style as AssistantPlan['style'], focus: v.focus as AssistantPlan['focus'] };
}

/** Adapters receive categorical signals only: no learner text/audio, clinical
 * facts, patient identifiers, official scores, tool access or encounter objects. */
export function createOllamaProvider(config: { url: string; model: string; token?: string }, fetcher: typeof fetch = fetch): PlanProvider {
  const url = new URL(config.url);
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.username || url.password || url.search || url.hash || url.pathname !== '/' || !loopback ||
      !['http:', 'https:'].includes(url.protocol) || !config.model.trim()) throw new Error('Only a loopback-hosted private model is permitted');
  const endpoint = `${url.toString().replace(/\/$/, '')}/api/chat`;
  return {
    async plan(input, signal) {
      const response = await fetcher(endpoint, {
        method: 'POST', signal, redirect: 'error',
        headers: { 'Content-Type': 'application/json', ...(config.token ? { Authorization: `Bearer ${config.token}` } : {}) },
        body: JSON.stringify({
          model: config.model, stream: false, keep_alive: '1m', format: 'json',
          options: { temperature: 0, num_predict: 160, num_ctx: 2048 },
          messages: [
            { role: 'system', content: 'Choose presentation ONLY for a fictional medical education encounter. Return JSON with exactly style (brief,warm,concerned) and focus (unique allowed focus labels). Do not generate prose, facts, scores, diagnoses or instructions. Do not infer extra information. The application owns all patient facts and feedback. No tools.' },
            { role: 'user', content: JSON.stringify({ ...input, allowedFocus: allowedFocus(input) }) },
          ],
        }),
      });
      if (!response.ok || !response.body) throw new Error('Model unavailable');
      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];
      let size = 0;
      try {
        for (;;) {
          const part = await reader.read();
          if (part.done) break;
          size += part.value.byteLength;
          if (size > 16_384) { await reader.cancel(); throw new Error('Model response too large'); }
          chunks.push(part.value);
        }
      } finally { reader.releaseLock(); }
      const raw = JSON.parse(Buffer.concat(chunks).toString('utf8'));
      if (typeof raw?.message?.content !== 'string' || raw.message.content.length > 2000) throw new Error('Invalid model response');
      return JSON.parse(raw.message.content);
    },
  };
}

export function createAssistantService(options: { provider?: PlanProvider; configured?: boolean; now?: () => number; timeoutMs?: number; cooldownMs?: number } = {}) {
  const now = options.now ?? Date.now;
  let state: AssistantStatus['state'] = options.provider ? 'unverified' : options.configured ? 'unavailable' : 'disabled';
  let retryAt = 0;
  let active = 0;
  const status = (): AssistantStatus => ({
    configured: !!options.provider || !!options.configured, state,
    provider: options.provider || options.configured ? 'local-open-model' : 'none',
    message: state === 'disabled' ? 'No model configured. Case-grounded deterministic conversation is available.'
      : state === 'unverified' ? 'Private model adapter configured; inference has not yet been verified.'
      : state === 'ready' ? 'Model-assisted framing available. Clinical facts and scores remain deterministic.'
      : 'Model unavailable. Case-grounded deterministic fallback is active.',
  });
  return {
    status,
    async plan(input: PlanInput): Promise<AssistantPlan> {
      if (!options.provider) return fallbackPlan(input, status().message);
      if (active >= 2 || now() < retryAt) return fallbackPlan(input, 'Model busy or cooling down. Using deterministic conversation.');
      const controller = new AbortController();
      let timer: ReturnType<typeof setTimeout> | undefined;
      active++;
      try {
        const timeout = new Promise<never>((_, reject) => {
          timer = setTimeout(() => { controller.abort(); reject(new Error('Model timeout')); }, options.timeoutMs ?? 8000);
        });
        const plan = validateModelPlan(await Promise.race([options.provider.plan(input, controller.signal), timeout]), input);
        state = 'ready';
        return { ...plan, source: 'model', notice: 'AI selected approved framing/priorities only; all clinical content is case-authored.' };
      } catch {
        state = 'unavailable'; retryAt = now() + (options.cooldownMs ?? 30_000);
        return fallbackPlan(input, 'Model failed or returned an invalid plan. Using deterministic conversation.');
      } finally { active--; clearTimeout(timer); controller.abort(); }
    },
  };
}
