import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import AIChat from './pages/AIChat';
import SupabaseDemo from './pages/SupabaseDemo';

function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="chat" element={<AIChat />} />
        <Route path="database" element={<SupabaseDemo />} />
      </Route>
    </Routes>
  );
}

export default App;
