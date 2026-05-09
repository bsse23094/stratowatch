import { AppProvider, useApp } from './contexts/SocketContext';
import { Shell } from './components/layout/Shell';
import { CommandView } from './views/CommandView';
import { CaptainView } from './views/CaptainView';
import { KaiVoiceAssistant } from './components/voice/KaiVoiceAssistant';

function AppContent() {
  const { role } = useApp();
  return (
    <Shell>
      {role === 'command' ? <CommandView /> : <CaptainView />}
      <KaiVoiceAssistant />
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
