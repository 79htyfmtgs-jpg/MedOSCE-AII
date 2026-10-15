import { Router, type IRouter } from "express";
import {
  CompletePracticeSessionParams,
  CompletePracticeSessionResponse,
  CreatePracticeSessionBody,
  CreatePracticeSessionResponse,
  GetStationParams,
  GetStationResponse,
  ListStationLibraryResponse,
  ListStationsResponse,
  SendPracticeMessageBody,
  SendPracticeMessageParams,
  SendPracticeMessageResponse,
} from "@workspace/api-zod";
import {
  answerPatient,
  completeSession,
  createSession,
  getSession,
  getStation,
  listStations,
  listStationLibrary,
  serializeSession,
} from "../lib/medosce";

const router: IRouter = Router();

router.get("/stations", (_req, res): void => {
  res.json(ListStationsResponse.parse(listStations()));
});

router.get("/station-library", (_req, res): void => {
  res.json(ListStationLibraryResponse.parse(listStationLibrary()));
});

router.get("/stations/:id", (req, res): void => {
  const params = GetStationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const station = getStation(params.data.id);
  if (!station) {
    res.status(404).json({ error: "Station not found" });
    return;
  }
  res.json(GetStationResponse.parse(station));
});

router.post("/practice-sessions", (req, res): void => {
  const parsed = CreatePracticeSessionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const session = createSession(parsed.data.stationId);
  if (!session) {
    res.status(404).json({ error: "Station not found" });
    return;
  }
  res.status(201).json(CreatePracticeSessionResponse.parse(serializeSession(session)));
});

router.post("/practice-sessions/:id/messages", async (req, res): Promise<void> => {
  const params = SendPracticeMessageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const body = SendPracticeMessageBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const session = getSession(params.data.id);
  if (!session) {
    res.status(404).json({ error: "Practice session not found" });
    return;
  }
  const result = await answerPatient(session, body.data.content);
  res.json(
    SendPracticeMessageResponse.parse({
      ...result,
      aiMode: session.aiMode,
    }),
  );
});

router.post("/practice-sessions/:id/complete", (req, res): void => {
  const params = CompletePracticeSessionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const session = getSession(params.data.id);
  if (!session) {
    res.status(404).json({ error: "Practice session not found" });
    return;
  }
  res.json(CompletePracticeSessionResponse.parse(completeSession(session)));
});

export default router;