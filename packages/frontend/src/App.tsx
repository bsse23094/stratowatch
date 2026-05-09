import { AppProvider, useApp } from './contexts/SocketContext';
import { Shell } from './components/layout/Shell';
import { CommandView } from './views/CommandView';
import { CaptainView } from './views/CaptainView';

function AppContent() {
  const { role } = useApp();
  return (
    <Shell>
      {role === 'command' ? <CommandView /> : <CaptainView />}
    </Shell>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
