import { Router, type IRouter } from 'express';
import { CreateAssistantPlanBody, CreateAssistantPlanResponse, GetAssistantStatusResponse } from '@workspace/api-zod';
import { createAssistantService, createOllamaProvider } from '../lib/assistant/provider';
import { RequestLimiter } from '../lib/assistant/rate-limit';

// These are private runtime settings, never returned by this API or bundled in Vite.
let provider;
const configured = process.env.MEDOSCE_AI_PROVIDER === 'ollama';
if (configured) {
  try {
    provider = createOllamaProvider({
      url: process.env.MEDOSCE_OLLAMA_URL ?? '',
      model: process.env.MEDOSCE_OLLAMA_MODEL ?? '',
      token: process.env.MEDOSCE_MODEL_TOKEN,
    });
  } catch { /* Invalid private configuration fails closed to deterministic mode. */ }
}
const service = createAssistantService({ provider, configured });
const limits = new RequestLimiter();
const router: IRouter = Router();
router.get('/assistant/status', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json(GetAssistantStatusResponse.parse(service.status()));
});
router.post('/assistant/plan', async (req, res): Promise<void> => {
  res.set('Cache-Control', 'no-store');
  const origin = req.get('origin');
  if (origin) {
    try {
      if (new URL(origin).host !== req.get('host')) { res.status(403).json({ error: 'Cross-origin assistant requests are not allowed.' }); return; }
    } catch { res.status(403).json({ error: 'Invalid request origin.' }); return; }
  }
  if (!limits.allow(req.ip ?? req.socket.remoteAddress ?? 'unknown')) {
    res.status(429).json({ error: 'Assistant request limit reached. Deterministic conversation remains available.' }); return;
  }
  // Orval schemas strip unknown keys by default; reject them rather than
  // accepting arbitrary learner text, endpoint URLs or clinical data.
  const body = CreateAssistantPlanBody.strict().safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: 'Only supported fictional case IDs, purpose and categorical signals are accepted.' }); return; }
  res.json(CreateAssistantPlanResponse.parse(await service.plan(body.data)));
});
export default router;
