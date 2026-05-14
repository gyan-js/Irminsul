import { useApp } from '../hooks/useApp';

const NAV = [
  { id: 'dashboard', icon: '◈', label: 'Dashboard' },
  { id: 'wallets', icon: '◎', label: 'Wallets' },
  { id: 'transactions', icon: '→', label: 'Transactions' },
  { id: 'mining', icon: '⛏', label: 'Mining' },
  { id: 'explorer', icon: '⬡', label: 'Explorer' },
];

export default function Sidebar({ active, setActive }) {
  const { wallets, activeWallet, stats, mempool } = useApp();

  return (
    <aside className="w-56 flex-shrink-0 bg-black/70 border-r border-emerald-900/40 backdrop-blur-sm flex flex-col h-screen sticky top-0">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-emerald-900/40">
        <div className="flex items-center gap-2 mb-0.5">
          {/* Hex SVG logo */}
          <svg width="28" height="28" viewBox="0 0 28 28">
            <polygon points="14,2 24,7.5 24,20.5 14,26 4,20.5 4,7.5"
              fill="none" stroke="#00cc66" strokeWidth="1.5" />
            <polygon points="14,7 20,10.5 20,17.5 14,21 8,17.5 8,10.5"
              fill="rgba(0,204,102,0.1)" stroke="#00cc66" strokeWidth="0.8" />
            <text x="14" y="17" textAnchor="middle" fill="#00cc66" fontSize="7" fontFamily="monospace" fontWeight="bold">IRM</text>
          </svg>
          <div>
            <div className="text-emerald-300 font-mono font-bold text-sm tracking-wider">Irminsul</div>
            <div className="text-emerald-800 font-mono text-xs">v1.0.0</div>
          </div>
        </div>
      </div>

      {/* Nav items */}
      <nav className="flex-1 py-4 flex flex-col gap-0.5 px-2">
        {NAV.map(item => (
          <button
            key={item.id}
            onClick={() => setActive(item.id)}
            className={`
              w-full flex items-center gap-3 px-3 py-2.5 rounded text-sm font-mono transition-all duration-150 text-left
              ${active === item.id
                ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 shadow-[0_0_10px_rgba(0,255,100,0.05)]'
                : 'text-emerald-700 hover:text-emerald-400 hover:bg-emerald-900/10 border border-transparent'
              }
            `}
          >
            <span className={`text-base ${active === item.id ? 'text-emerald-400' : 'text-emerald-800'}`}>{item.icon}</span>
            <span>{item.label}</span>
            {item.id === 'transactions' && mempool?.length > 0 && (
              <span className="ml-auto bg-yellow-500/20 border border-yellow-700/40 text-yellow-400 text-xs font-mono rounded px-1.5">
                {mempool.length}
              </span>
            )}
            {item.id === 'wallets' && wallets.length > 0 && (
              <span className="ml-auto text-emerald-800 text-xs font-mono">{wallets.length}</span>
            )}
          </button>
        ))}
      </nav>

      {/* Bottom info */}
      <div className="px-4 py-4 border-t border-emerald-900/40 flex flex-col gap-3">
        {/* Network status */}
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_6px_#00cc66] animate-pulse" />
          <span className="text-xs font-mono text-emerald-700">Network Active</span>
        </div>

        {/* Active wallet */}
        {activeWallet && (
          <div className="bg-emerald-950/40 border border-emerald-900/30 rounded p-2">
            <div className="text-xs font-mono text-emerald-800 mb-1">Active Wallet</div>
            <div className="text-xs font-mono text-emerald-400 font-bold truncate">{activeWallet.label}</div>
            <div className="text-xs font-mono text-emerald-700 truncate">{activeWallet.address?.slice(0, 18)}…</div>
          </div>
        )}

        {/* Chain info */}
        {stats && (
          <div className="text-xs font-mono text-emerald-900 flex flex-col gap-0.5">
            <div>Height: <span className="text-emerald-700">{stats.height}</span></div>
            <div>Difficulty: <span className="text-emerald-700">{stats.difficulty}</span></div>
          </div>
        )}
      </div>
    </aside>
  );
}