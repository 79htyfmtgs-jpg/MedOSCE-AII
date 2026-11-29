import { useState } from 'react';
import { useLocation } from 'wouter';
import { useCreatePracticeSession } from '@workspace/api-client-react';
import { useToast } from '@/hooks/use-toast';
import { registerAttempt } from './store';
import type { SessionX } from './types';
import { prepareStationTimer } from './station-timer';

export function useStartStation() {
  const create = useCreatePracticeSession();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [startingId, setStartingId] = useState<string | null>(null);
  const start = (stationId: string) => {
    if (create.isPending) return;
    setStartingId(stationId);
    create.mutate(
      { data: { stationId, rubricVersion: 'clinical-v2' } },
      {
        onSuccess: (session) => {
          registerAttempt(session as SessionX);
          try { prepareStationTimer(session.id); }
          catch { toast({ title: 'Timer storage unavailable', description: 'The timer will use the original station start time. Keep this page open.', variant: 'destructive' }); }
          setStartingId(null);
          setLocation(`/practice/${session.id}`);
        },
        onError: () => {
          setStartingId(null);
          toast({ title: 'Station could not open', description: 'The practice server did not respond. Check your connection and try again.', variant: 'destructive' });
        },
      },
    );
  };
  return { start, startingId, isPending: create.isPending };
}
