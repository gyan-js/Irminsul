import { useState, useEffect } from 'react';
import { useApp } from '../hooks/useApp';
import { Card, CardHeader, Badge, Spinner } from './UI';

function StatBox({ label, value, sub, accent = 'emerald', glow = false }) {
  const colors = {
    emerald: 'text-emerald-400 border-emerald-900/40',
    cyan: 'text-cyan-400 border-cyan-900/40',
    yellow: 'text-yellow-400 border-yellow-900/40',
    purple: 'text-purple-400 border-purple-900/40',
  };
  return (
    <div className={`bg-black/40 border ${colors[accent]} rounded-lg p-4 flex flex-col gap-1 ${glow ? 'shadow-[0_0_14px_rgba(0,255,100,0.07)]' : ''}`}>
      <span className="text-xs font-mono text-emerald-700 uppercase tracking-widest">{label}</span>
      <span className={`text-2xl font-mono font-bold ${colors[accent].split(' ')[0]}`}>{value ?? '—'}</span>
      {sub && <span className="text-xs font-mono text-emerald-800">{sub}</span>}
    </div>
  );
}

function MiniChart({ blocks }) {
  if (!blocks || blocks.length < 2) return null;
  const last = blocks.slice(-20);
  const times = last.map((b, i) => {
    if (i === 0) return 0;
    return (last[i].timestamp - last[i - 1].timestamp) / 1000;
  }).filter(t => t > 0);

  const max = Math.max(...times, 1);
  const w = 260, h = 60, pad = 4;
  const pts = times.map((t, i) => {
    const x = pad + (i / (times.length - 1 || 1)) * (w - pad * 2);
    const y = h - pad - ((t / max) * (h - pad * 2));
    return `${x},${y}`;
  }).join(' ');

  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-mono text-emerald-700 uppercase tracking-widest">Block Time (sec)</span>
      <svg width={w} height={h} className="overflow-visible">
        <defs>
          <linearGradient id="lineGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00cc66" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#00cc66" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polyline points={pts} fill="none" stroke="#00cc66" strokeWidth="1.5" strokeLinejoin="round" />
        {times.map((t, i) => {
          const x = pad + (i / (times.length - 1 || 1)) * (w - pad * 2);
          const y = h - pad - ((t / max) * (h - pad * 2));
          return <circle key={i} cx={x} cy={y} r="2" fill="#00cc66" opacity="0.7" />;
        })}
      </svg>
    </div>
  );
}

function SupplyBar({ circulating, max }) {
  const pct = max > 0 ? Math.min((circulating / max) * 100, 100) : 0;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-between text-xs font-mono">
        <span className="text-emerald-700">CIRCULATING SUPPLY</span>
        <span className="text-emerald-400">{(circulating ?? 0).toLocaleString()} IRM</span>
      </div>
      <div className="h-2 bg-emerald-950 rounded-full overflow-hidden border border-emerald-900/40">
        <div
          className="h-full bg-gradient-to-r from-emerald-600 to-emerald-400 rounded-full transition-all duration-700"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="flex justify-between text-xs font-mono text-emerald-800">
        <span>0</span>
        <span>{pct.toFixed(4)}% mined</span>
        <span>{(max ?? 10000000).toLocaleString()}</span>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { stats, blocks, mempool, refreshStats } = useApp();
  const [validating, setValidating] = useState(false);
  const [valid, setValid] = useState(null);

  const doValidate = async () => {
    setValidating(true);
    try {
      const { api } = await import('../utils/api');
      const res = await api.validateChain();
      setValid(res.valid ?? res.isValid ?? true);
    } catch { setValid(false); }
    setValidating(false);
  };

  const latestBlock = blocks[blocks.length - 1];

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-mono font-bold text-emerald-300 tracking-wider">
            <span className="text-emerald-500">◈</span> Irminsul
            <span className="ml-2 text-sm text-emerald-700 font-normal">IRM Network</span>
          </h1>
          <p className="text-xs font-mono text-emerald-800 mt-0.5">Blockchain Simulation — Live Dashboard</p>
        </div>
        <div className="flex items-center gap-3">
          {valid !== null && (
            <Badge color={valid ? 'emerald' : 'red'}>{valid ? '✓ Chain Valid' : '✗ Chain Invalid'}</Badge>
          )}
          <button
            onClick={doValidate}
            disabled={validating}
            className="text-xs font-mono text-emerald-700 hover:text-emerald-400 transition-colors border border-emerald-900/40 rounded px-3 py-1.5 flex items-center gap-2"
          >
            {validating ? <Spinner /> : '⬡'} Validate Chain
          </button>
          <button onClick={refreshStats} className="text-xs font-mono text-emerald-800 hover:text-emerald-500 transition-colors">
            ↻ Refresh
          </button>
        </div>
      </div>

      {/* Stat boxes */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatBox label="Height" value={stats?.height ?? 0} sub="blocks" accent="emerald" glow />
        <StatBox label="Difficulty" value={stats?.difficulty ?? '—'} sub={`target: ${stats?.targetBlockTime ?? 5000}ms`} accent="cyan" />
        <StatBox label="Mempool" value={mempool?.length ?? 0} sub="pending txs" accent="yellow" />
        <StatBox label="Block Reward" value={`${stats?.currentReward ?? 50} IRM`} sub={`halving @ block ${stats?.nextHalving ?? 10}`} accent="purple" />
      </div>

      {/* Supply bar */}
      <Card className="p-4">
        <SupplyBar circulating={stats?.circulatingSupply ?? 0} max={stats?.maxSupply ?? 21000000} />
      </Card>

      {/* Charts row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-4">
          <MiniChart blocks={blocks} />
        </Card>
        <Card className="p-4 flex flex-col gap-2">
          <span className="text-xs font-mono text-emerald-700 uppercase tracking-widest">Latest Block</span>
          {latestBlock ? (
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between">
                <span className="text-xs text-emerald-700 font-mono">Index</span>
                <span className="text-xs text-emerald-300 font-mono">#{latestBlock.index}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs text-emerald-700 font-mono">Transactions</span>
                <span className="text-xs text-emerald-300 font-mono">{latestBlock.transactions?.length ?? 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs text-emerald-700 font-mono">Nonce</span>
                <span className="text-xs text-emerald-300 font-mono">{latestBlock.nonce}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs text-emerald-700 font-mono">Miner</span>
                <span className="text-xs text-emerald-300 font-mono truncate max-w-[180px]">{latestBlock.miner ? `${latestBlock.miner.slice(0,12)}…` : 'genesis'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs text-emerald-700 font-mono">Hash</span>
                <span className="text-xs text-emerald-500 font-mono truncate max-w-[180px]">{latestBlock.hash?.slice(0, 20)}…</span>
              </div>
              <div className="flex justify-between">
                <span className="text-xs text-emerald-700 font-mono">Time</span>
                <span className="text-xs text-emerald-300 font-mono">{new Date(latestBlock.timestamp).toLocaleTimeString()}</span>
              </div>
            </div>
          ) : (
            <span className="text-xs text-emerald-800 font-mono">No blocks yet</span>
          )}
        </Card>
      </div>
    </div>
  );
}