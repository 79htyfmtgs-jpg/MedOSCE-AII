import assert from 'node:assert/strict';

class MemoryStorage {
  data = new Map<string, string>();
  fail = false;
  get length() { return this.data.size; }
  key(i: number) { return [...this.data.keys()][i] ?? null; }
  getItem(key: string) { return this.data.get(key) ?? null; }
  setItem(key: string, value: string) { if (this.fail) throw new Error('QuotaExceededError'); this.data.set(key, value); }
  removeItem(key: string) { this.data.delete(key); }
}
const station = {
  id: 'chest-pain', title: 'Chest pain history', subject: 'Medicine', shortTitle: 'Chest pain',
  icon: 'heart', level: 'Intermediate', durationMinutes: 8, brief: 'Existing patient', patientOpening: 'Chest pain',
  checklist: [{ id: 'identity', label: 'Identity', hint: 'Identity', category: 'communication' }],
};
const legacy = {
  sessionId: 'old-run', station, score: 75, grade: 'Pass', summary: 'Original summary', examinerNote: 'Original note', aiMode: 'practice',
  feedback: [{ checklistId: 'identity', label: 'Identity', status: 'covered', coaching: 'Original coaching' }],
  scoreBreakdown: [{ category: 'communication', label: 'Communication', score: 25, maxScore: 25, comment: 'Original comment' }],
};
const snapshot = { id: 'unfinished-run', station, startedAt: '2026-11-20T10:00:00.000Z', aiMode: 'practice', messages: [], coveredChecklistIds: [] };
let checks = 0;
const check = (value: unknown, message: string) => { assert.ok(value, message); checks++; };
let counter = 0;
async function fresh(storage: MemoryStorage) {
  const target = new EventTarget();
  Object.assign(globalThis, { window: Object.assign(target, { localStorage: storage }) });
  return import(`./store.ts?test=${counter++}`) as Promise<typeof import('./store')>;
}

const storage = new MemoryStorage();
storage.setItem('medosce-last-result', JSON.stringify(legacy));
storage.setItem('medosce-session-unfinished-run', JSON.stringify(snapshot));
const store = await fresh(storage);
const s = store.getState();
check(Object.keys(s.attempts).length === 2, 'Migrates latest result AND unfinished snapshots');
check(s.attempts['old-run']!.result!.score === 75, 'Retains original score');
check(s.attempts['old-run']!.rubricVersion === 'legacy-v1', 'Unversioned results are legacy');
check(!s.attempts['old-run']!.completedAt, 'Does not invent historical completion dates');
check(s.attempts['old-run']!.activeSeconds === 0 && store.totalSeconds(s) === 0, 'Does not invent historical practice time');
check(storage.getItem('medosce-last-result') === JSON.stringify(legacy), 'Preserves legacy result bytes');
check(storage.getItem('medosce-session-unfinished-run') === JSON.stringify(snapshot), 'Preserves session snapshot bytes');
check(s.attempts['unfinished-run']!.status === 'in-progress', 'Unfinished snapshots remain available');
check(s.attempts['unfinished-run']!.rubricVersion === 'legacy-v1', 'Old snapshot does not become v2');

store.addActiveSeconds('osce', 12, 'unfinished-run');
check(store.getState().attempts['unfinished-run']!.activeSeconds === 12, 'Measured time accumulates on its attempt');
check(store.totalSeconds(store.getState()) === 12, 'Activity derives from measured time');
const newResult = { ...legacy, sessionId: 'unfinished-run', completedAt: '2026-11-29T10:00:00.000Z', rubricVersion: 'legacy-v1' as const };
store.completeAttempt(newResult as never);
store.completeAttempt({ ...newResult, score: 0 } as never);
check(store.getState().attempts['unfinished-run']!.result!.score === 75, 'Completion is idempotent');
check(JSON.parse(storage.getItem('medosce-last-result')!).score === 75, 'Idempotence includes latest-result copy');
check(store.getState().attempts['unfinished-run']!.activeSeconds === 12, 'Completion retains measured time');

const backup = JSON.parse(store.exportBackup());
backup.learner.bookmarks = ['new-bookmark'];
backup.learner.attempts['unfinished-run'].result.score = 0;
check(store.importBackup(JSON.stringify(backup)) === null, 'Imports valid backup');
check(store.getState().attempts['unfinished-run']!.result!.score === 75, 'Import preserves existing frozen results');
check(store.getState().bookmarks.includes('new-bookmark'), 'Import merges bookmarks');
const before = JSON.stringify(store.getState());
check(store.importBackup('{"learner":{"version":2}}') !== null, 'Rejects malformed backup');
check(JSON.stringify(store.getState()) === before, 'Malformed import is non-destructive');
const hostile = JSON.parse(store.exportBackup()); hostile.legacy = { 'unrelated-application-key': {} };
check(store.importBackup(JSON.stringify(hostile)) !== null, 'Rejects unrelated storage keys');
check(JSON.stringify(store.getState()) === before, 'Rejected key changes no learner data');
storage.fail = true;
const savedDuringFailure = store.update(draft => { draft.profile.name = 'Test learner'; });
check(!savedDuringFailure, 'Failed save is reported to its caller');
check(store.getState().profile.name === 'Test learner', 'Quota failure retains current-tab progress');
storage.fail = false;
store.retryPersist();
check(JSON.parse(storage.getItem(store.STORE_KEY)!).profile.name === 'Test learner', 'Retry saves retained progress');
const otherTab = JSON.parse(storage.getItem(store.STORE_KEY)!);
otherTab.profile.name = 'Updated in another tab';
storage.setItem(store.STORE_KEY, JSON.stringify(otherTab));
const storageEvent = Object.assign(new Event('storage'), { key: store.STORE_KEY });
window.dispatchEvent(storageEvent);
check(store.getState().profile.name === 'Updated in another tab', 'Receives saved progress changes from another tab');
const malformedResult = JSON.parse(store.exportBackup());
malformedResult.learner.attempts['unfinished-run'].result.criticalErrors = { broken: true };
check(store.importBackup(JSON.stringify(malformedResult)) !== null, 'Rejects malformed optional feedback fields');
storage.setItem('medosce-session-broken', '{"id":"broken","station":null}');
check(store.readSessionSnapshot('broken') === null, 'Malformed snapshots cannot crash practice');
check(store.readLegacyResult('unfinished-run')?.score === 75, 'Validated legacy feedback remains usable');

const corrupt = new MemoryStorage();
corrupt.setItem('medosce-learner-v2', '{"version":2,"attempts":null}');
const bad = await fresh(corrupt);
bad.getState();
bad.update(draft => { draft.profile.name = 'Temporary'; });
check(corrupt.getItem(bad.STORE_KEY) === '{"version":2,"attempts":null}', 'Unreadable store is never overwritten');
check(JSON.parse(bad.exportBackup()).preservedLearnerText.includes('"attempts":null'), 'Backup includes unreadable original data');
check(bad.importBackup(JSON.stringify(backup)) !== null, 'Import cannot bypass protected unreadable record');
const future = new MemoryStorage();
future.setItem('medosce-learner-v2', '{"version":99}');
const newer = await fresh(future);
newer.update(draft => { draft.profile.name = 'Temporary'; });
check(future.getItem(newer.STORE_KEY) === '{"version":99}', 'Future schema is preserved unchanged');
const { criteriaFor } = await import('./types');
const stationWithNewAssessment = {
  ...station,
  assessment: {
    rubricVersion: 'clinical-v2',
    criteria: [
      { id: 'new-history', label: 'History', hint: 'History', category: 'history', weight: 2, critical: false },
      { id: 'new-examination', label: 'Examination', hint: 'Examination', category: 'examination', weight: 3, critical: true },
    ],
    actions: [],
  },
};
check(criteriaFor(stationWithNewAssessment as never, 'legacy-v1').length === 1, 'Legacy workspace uses the original checklist even when its station includes a newer rubric');
check(criteriaFor(stationWithNewAssessment as never, 'clinical-v2').length === 2, 'New workspace uses the explicitly selected clinical rubric');
console.log(`MedOSCE learner-store checks passed: ${checks}`);
