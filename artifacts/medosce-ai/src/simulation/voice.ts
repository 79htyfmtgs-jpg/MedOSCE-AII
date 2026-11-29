export type RecognitionResultEvent = { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }> };
export type Recognizer = {
  lang: string; continuous: boolean; interimResults: boolean;
  onresult: ((e: RecognitionResultEvent)=>void) | null; onerror: ((e: { error: string })=>void) | null;
  onstart: (()=>void) | null; onend: (()=>void) | null;
  start(): void; stop(): void; abort(): void;
};
export type SpeechEnvironment = {
  isSecureContext?: boolean;
  SpeechRecognition?: new () => Recognizer;
  webkitSpeechRecognition?: new () => Recognizer;
  speechSynthesis?: Pick<SpeechSynthesis, 'cancel'|'speak'|'getVoices'>;
  SpeechSynthesisUtterance?: new (text: string) => SpeechSynthesisUtterance;
};
export const browserSpeech = (): SpeechEnvironment => typeof window === 'undefined' ? {} : window as unknown as SpeechEnvironment;
export function speechCapabilities(env = browserSpeech()) {
  return { input: env.isSecureContext === true && !!(env.SpeechRecognition || env.webkitSpeechRecognition),
    output: !!(env.speechSynthesis && env.SpeechSynthesisUtterance) };
}
export function createVoiceController(env = browserSpeech()) {
  let recognition: Recognizer | undefined;
  let ended: (()=>void) | undefined;
  const cancelSpeech = () => env.speechSynthesis?.cancel();
  const abort = () => {
    if (recognition) {
      const current = recognition; recognition = undefined;
      current.onresult = null; current.onerror = null; current.onstart = null; current.onend = null;
      try { current.abort(); } catch { /* Browser may have ended already. */ }
    }
    ended?.(); ended = undefined;
  };
  return {
    capabilities: speechCapabilities(env),
    start(onText: (text: string)=>void, onError: (message: string)=>void, onListening: (listening: boolean)=>void) {
      abort(); cancelSpeech();
      if (!speechCapabilities(env).input) { onError('Speech recognition is unavailable or this page is not secure. Type your question instead.'); return; }
      const Constructor = env.SpeechRecognition ?? env.webkitSpeechRecognition!;
      const current = new Constructor();
      recognition = current; ended = () => onListening(false);
      current.lang = 'en-GB'; current.continuous = false; current.interimResults = true;
      current.onresult = e => {
        if (recognition !== current) return;
        onText(Array.from(e.results).map(r=>r[0]?.transcript ?? '').join(' ').slice(0,1200));
      };
      current.onerror = e => {
        if (recognition !== current) return;
        onError(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'Microphone permission was denied. Allow it in your browser settings or use text.'
          : e.error === 'no-speech' ? 'No speech detected. Try again or type your question.'
          : e.error === 'audio-capture' ? 'No microphone is available. Type your question instead.'
          : e.error === 'network' ? 'Browser speech service could not connect. Type your question instead.' : 'Speech recognition stopped. Review the transcript or use text.');
        abort();
      };
      current.onstart = () => { if (recognition === current) onListening(true); };
      current.onend = () => { if (recognition === current) { recognition = undefined; ended?.(); ended = undefined; } };
      try { current.start(); } catch { onError('Microphone could not start. Use text or try again.'); abort(); }
    },
    stop() { try { recognition?.stop(); } catch { abort(); } },
    abort,
    cancelSpeech,
    speak(text: string, onError: (message: string)=>void) {
      abort(); cancelSpeech();
      if (!speechCapabilities(env).output) { onError('Speech output is unavailable. The full patient response remains visible as text.'); return; }
      const utterance = new env.SpeechSynthesisUtterance!(text);
      const voices = env.speechSynthesis!.getVoices();
      utterance.voice = voices.find(v=>v.localService && /^en\b/i.test(v.lang)) ?? voices.find(v=>/^en\b/i.test(v.lang)) ?? null;
      utterance.lang = utterance.voice?.lang ?? 'en-GB';
      utterance.rate = 0.95;
      utterance.onerror = () => onError('Speech output could not be played. Read or replay the visible response.');
      try { env.speechSynthesis!.speak(utterance); } catch { onError('Speech output could not start. The text response is still available.'); }
    },
    dispose() { abort(); cancelSpeech(); },
  };
}
