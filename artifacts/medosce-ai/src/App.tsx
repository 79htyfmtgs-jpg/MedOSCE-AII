import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AppShell } from '@/components/shell';
import NotFound from '@/pages/not-found';
import Dashboard from '@/pages/dashboard';
import OsceLibrary from '@/pages/osce-library';
import Practice from '@/pages/practice';
import Results from '@/pages/results';
import ClinicalCases from '@/pages/clinical-cases';
import Flashcards from '@/pages/flashcards';
import QuestionBank from '@/pages/question-bank';
import MyLearning from '@/pages/my-learning';
import Analytics from '@/pages/analytics';
import Simulator from '@/pages/simulator';
import SimulationEncounter from '@/pages/simulation-encounter';
import { Achievements, Help, LegacyPractice, LegacyResults, SettingsPage } from '@/pages/misc';

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } });

function Router() {
  const [location] = useLocation();
  return (
    <ErrorBoundary resetKey={location}>
      <AppShell>
        <Switch>
          <Route path="/" component={Dashboard} />
          <Route path="/osce" component={OsceLibrary} />
          <Route path="/practice" component={LegacyPractice} />
          <Route path="/practice/:id" component={Practice} />
          <Route path="/results" component={LegacyResults} />
          <Route path="/results/:id" component={Results} />
          <Route path="/clinical-cases" component={ClinicalCases} />
          <Route path="/simulator" component={Simulator} />
          <Route path="/simulator/:id" component={SimulationEncounter} />
          <Route path="/flashcards" component={Flashcards} />
          <Route path="/question-bank" component={QuestionBank} />
          <Route path="/my-learning" component={MyLearning} />
          <Route path="/analytics" component={Analytics} />
          <Route path="/achievements" component={Achievements} />
          <Route path="/settings" component={SettingsPage} />
          <Route path="/help" component={Help} />
          <Route component={NotFound} />
        </Switch>
      </AppShell>
    </ErrorBoundary>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
