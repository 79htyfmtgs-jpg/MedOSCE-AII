import { createAssistantPlan, type AssistantPlan, type AssistantPlanInput } from '@workspace/api-client-react';
import { offlinePlan, validPlan } from './patient';

/** Only categorical signals cross the network, never conversation, audio,
 * patient data or the official result. All failure paths remain usable. */
export async function requestAssistantPlan(data: AssistantPlanInput, enabled: boolean, signal?: AbortSignal): Promise<AssistantPlan> {
  if (!enabled) return offlinePlan();
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(abort, 9500);
  try {
    if (signal?.aborted) throw new Error('Request cancelled');
    const value = await createAssistantPlan(data, { signal: controller.signal });
    return validPlan(value) ? value : offlinePlan();
  } catch {
    if (signal?.aborted) throw new Error('Request cancelled');
    return { ...offlinePlan(), notice: 'Assistant unavailable. Deterministic patient conversation remains active.' };
  } finally { clearTimeout(timer); signal?.removeEventListener('abort', abort); }
}
