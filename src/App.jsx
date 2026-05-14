import { useState } from 'react';
import { AppProvider } from './hooks/useApp';
import MatrixRain from './components/MatrixRain';
import Sidebar from './components/Sidebar';
import Notifications from './components/Notifications';
import Dashboard from './components/Dashboard';
import Wallets from './components/Wallets';
import Transactions from './components/Transactions';
import Mining from './components/Mining';
import Explorer from './components/Explorer';

function AppShell() {
  const [page, setPage] = useState('dashboard');

  const pages = {
    dashboard: <Dashboard />,
    wallets: <Wallets />,
    transactions: <Transactions />,
    mining: <Mining />,
    explorer: <Explorer />,
  };

  return (
    <div className="min-h-screen bg-[#020b06] text-emerald-100 flex relative">
      
      <Notifications />

      <Sidebar active={page} setActive={setPage} />

 
      <main className="flex-1 relative z-10 overflow-y-auto">
        {/* Top bar */}
        <div className="sticky top-0 z-20 bg-black/60 backdrop-blur-sm border-b border-emerald-900/30 px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-emerald-800 font-mono text-xs">~/irminchain/</span>
            <span className="text-emerald-500 font-mono text-xs">{page}</span>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono text-emerald-900">
            <span>{new Date().toLocaleTimeString()}</span>
            <span>localhost:3000</span>
          </div>
        </div>

        {/* Page content */}
        <div className="p-6 max-w-4xl mx-auto">
          {pages[page]}
        </div>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}