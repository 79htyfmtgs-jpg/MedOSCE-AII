import assert from "node:assert/strict";

const base = process.env.MEDOSCE_API_URL ?? "http://localhost:80/api";
let checks = 0;
const check = (value, message) => { assert.ok(value, message); checks++; };
async function request(path, data, expected = 200) {
  const response = await fetch(`${base}${path}`, data === undefined ? {} : {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data),
  });
  assert.equal(response.status, expected, `${path}: ${await response.clone().text()}`);
  checks++;
  return response.json();
}
const start = id => request("/practice-sessions", { stationId: id, rubricVersion: "clinical-v2" }, 201);
const act = (session, action) => request(`/practice-sessions/${session.id}/messages`, { content: action.label, actionId: action.id });
const finish = session => request(`/practice-sessions/${session.id}/complete`, {});
const catalog = await request("/station-library");
const stations = await request("/stations");
check(catalog.length === 100 && new Set(catalog.map(s => s.id)).size === 100, "100 unique catalog IDs retained");
check(stations.length === 16, "16 runnable stations retained");
check(catalog.filter(s => s.status === "planned").length === 84, "84 unavailable outlines retained");
for (const id of ["chest-pain", "asthma", "stable-angina", "abdominal-pain", "diabetes-counselling", "antenatal-examination"])
  check(stations.some(s => s.id === id), `Original station ${id} retained`);
await request("/practice-sessions", { stationId: catalog.find(s => s.status === "planned").id }, 404);
await request("/practice-sessions", { stationId: stations[0].id, rubricVersion: "unknown" }, 400);

for (const station of stations) {
  const assessment = station.assessment;
  check(assessment.rubricVersion === "clinical-v2", `${station.id}: explicit assessment version`);
  check(new Set(assessment.criteria.map(c => c.id)).size === assessment.criteria.length, `${station.id}: unique criteria`);
  check(new Set(assessment.criteria.map(c => c.category)).size === 4, `${station.id}: four independent domains`);
  check(assessment.criteria.some(c => c.critical && c.weight > 1) && assessment.criteria.some(c => !c.critical), `${station.id}: weighted essential and optional criteria`);
  const empty = await start(station.id);
  const unrelated = await request(`/practice-sessions/${empty.id}/messages`, { content: "The weather is lovely and the football was exciting." });
  check(unrelated.coveredChecklistIds.length === 0, `${station.id}: unrelated prose earns no credit`);
  const zero = await finish(empty);
  check(zero.score === 0 && zero.criticalErrors.length > 0, `${station.id}: empty run scores zero and identifies safety omissions`);
  check(zero.rubricVersion === "clinical-v2", `${station.id}: result tagged`);
  check(zero.feedback.every(c => c.status === "missed"), `${station.id}: zero reconciles with missed checklist`);
  const full = await start(station.id);
  await request(`/practice-sessions/${full.id}/messages`, { content: "Not a valid action", actionId: "invented" }, 400);
  for (const action of assessment.actions.filter(a => !["unsafe-management", "premature-diagnosis"].includes(a.id)))
    await act(full, action);
  const before = await act(full, assessment.actions.find(a => a.id === "focused-examination"));
  const after = await act(full, assessment.actions.find(a => a.id === "focused-examination"));
  check(JSON.stringify(before.coveredChecklistIds) === JSON.stringify(after.coveredChecklistIds), `${station.id}: duplicates earn no extra criteria`);
  const good = await finish(full);
  check(good.score === good.scoreBreakdown.reduce((n, d) => n + d.score, 0), `${station.id}: domain scores reconcile`);
  check(good.feedback.filter(f => f.status === "covered").length === after.coveredChecklistIds.length, `${station.id}: feedback reconciles`);
  check(good.scoreBreakdown.every(d => d.score >= 0 && d.score <= 25 && d.maxScore === 25), `${station.id}: domain bounds`);
  check(good.score === 100 && good.feedback.every(item => item.status === "covered"), `${station.id}: every criterion is reachable with appropriate authored decisions (${good.score})`);
  const again = await finish(full);
  check(JSON.stringify(good) === JSON.stringify(again), `${station.id}: completion frozen and idempotent`);
  await request(`/practice-sessions/${full.id}/messages`, { content: "change my assessment" }, 409);
  const everything = await start(station.id);
  for (const action of assessment.actions) await act(everything, action);
  const penalised = await finish(everything);
  check(penalised.score < good.score, `${station.id}: selecting everything reduces score`);
  check(penalised.criticalErrors.some(s => s.startsWith("Inappropriate:")), `${station.id}: unsafe choices reported`);
  check(penalised.grade === "Safety review required" && penalised.improvementAreas.length > 0 && penalised.revisionTopics.length > 0, `${station.id}: unsafe decisions require safety review and targeted revision even when all criteria are covered`);
  check(penalised.score === penalised.scoreBreakdown.reduce((n, d) => n + d.score, 0), `${station.id}: penalties reconcile`);
  const orderOnly = await start(station.id);
  const order = await act(orderOnly, assessment.actions.find(a => a.id === "investigation-order"));
  check(order.coveredChecklistIds.includes("investigation-order") && !order.coveredChecklistIds.includes("interpret-results"), `${station.id}: ordering is not interpretation`);
  const differential = await act(orderOnly, assessment.actions.find(a => a.id === "differential"));
  check(differential.coveredChecklistIds.includes("differential") && !differential.coveredChecklistIds.includes("working-diagnosis"), `${station.id}: differential is not final diagnosis`);
  check(!order.message.content.match(/\b\d+(?:\.\d+)?\s*(?:mmol|mg|kpa|mmhg|bpm)\b/i), `${station.id}: orders do not fabricate numeric test results`);
  await finish(orderOnly);
  const legacy = await request("/practice-sessions", { stationId: station.id }, 201);
  check(legacy.rubricVersion === "legacy-v1", `${station.id}: API compatibility keeps legacy opt-in/default`);
  const oldResult = await finish(legacy);
  check(oldResult.rubricVersion === "legacy-v1" && oldResult.feedback.length === station.checklist.length, `${station.id}: legacy checklist unchanged`);
}
console.log(`MedOSCE versioned assessment checks passed: ${checks}`);
