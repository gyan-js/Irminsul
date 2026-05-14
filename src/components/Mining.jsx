import { useState, useRef, useEffect } from 'react';
import { useApp } from '../hooks/useApp';
import { Card, CardHeader, Btn, Select, Badge, Spinner, SectionTitle } from './UI';

function MatrixTerminal({ logs }) {
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  return (
    <div className="bg-black rounded-lg border border-emerald-900/60 p-4 h-72 overflow-y-auto font-mono text-xs relative">
      {/* Scanline effect */}
      <div
        className="absolute inset-0 pointer-events-none rounded-lg"
        style={{
          background: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.05) 2px, rgba(0,0,0,0.05) 4px)',
        }}
      />
      {/* CRT glow edge */}
      <div className="absolute inset-0 rounded-lg pointer-events-none"
        style={{ boxShadow: 'inset 0 0 30px rgba(0,255,100,0.04)' }} />

      {logs.length === 0 ? (
        <div className="text-emerald-900 flex flex-col gap-1">
          <div>Irminsul Mining Terminal v1.0</div>
          <div>━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━</div>
          <div className="text-emerald-800">Awaiting mining command...</div>
          <div className="text-emerald-900">{'>'} _</div>
        </div>
      ) : (
        <div className="flex flex-col gap-0.5">
          <div className="text-emerald-900 mb-2">RasChain Mining Terminal v1.0</div>
          {logs.map((entry, i) => (
            <div key={entry.ts + i} className={`
              leading-relaxed
              ${entry.text.includes('✓') ? 'text-emerald-400' : ''}
              ${entry.text.includes('✗') ? 'text-red-400' : ''}
              ${entry.text.includes('Nonce') ? 'text-cyan-400' : ''}
              ${entry.text.includes('hash') || entry.text.includes('Hash') ? 'text-yellow-500' : ''}
              ${entry.text.includes('Reward') ? 'text-purple-400' : ''}
              ${!entry.text.includes('✓') && !entry.text.includes('✗') && !entry.text.includes('Nonce') && !entry.text.includes('hash') && !entry.text.includes('Hash') && !entry.text.includes('Reward') ? 'text-emerald-600' : ''}
            `}>
              {entry.text}
            </div>
          ))}
          <div className="text-emerald-500 animate-pulse">{'>'} _</div>
        </div>
      )}
      <div ref={endRef} />
    </div>
  );
}

function BlockVisualizer({ blocks }) {
  if (!blocks || blocks.length === 0) return null;
  const last8 = blocks.slice(-8);

  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-mono text-emerald-700 uppercase tracking-widest">Chain Visualization</span>
      <div className="flex items-center gap-1 overflow-x-auto pb-2">
        {last8.map((block, i) => (
          <div key={block.index} className="flex items-center gap-1 flex-shrink-0">
            <div className="flex flex-col items-center">
              <div className="w-16 bg-black/60 border border-emerald-800/60 rounded p-2 flex flex-col items-center gap-0.5 hover:border-emerald-500/60 transition-colors">
                <span className="text-xs font-mono text-emerald-600">#{block.index}</span>
                <div className="w-8 h-1 bg-emerald-900/60 rounded overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded"
                    style={{ width: `${Math.min(((block.transactions?.length ?? 0) / 10) * 100, 100)}%` }}
                  />
                </div>
                <span className="text-xs font-mono text-emerald-800">{block.transactions?.length ?? 0}tx</span>
              </div>
            </div>
            {i < last8.length - 1 && (
              <div className="text-emerald-800 font-mono text-xs">→</div>
            )}
          </div>
        ))}
        {/* Pending block */}
        <div className="text-emerald-800 font-mono text-xs">→</div>
        <div className="w-16 bg-black/40 border border-dashed border-emerald-900/40 rounded p-2 flex flex-col items-center gap-0.5">
          <span className="text-xs font-mono text-emerald-900">next</span>
          <div className="w-8 h-1 bg-emerald-950 rounded" />
          <span className="text-xs font-mono text-emerald-900">?tx</span>
        </div>
      </div>
    </div>
  );
}

export default function Mining() {
  const { wallets, blocks, stats, mempool, miningLog, mine, notify } = useApp();
  const [minerAddr, setMinerAddr] = useState('');
  const [mining, setMining] = useState(false);
  const [lastBlock, setLastBlock] = useState(null);

  const handleMine = async () => {
    if (!minerAddr) { notify('Select a miner wallet first', 'warn'); return; }
    setMining(true);
    try {
      const result = await mine(minerAddr);
      setLastBlock(result.block || result);
      notify('Block mined successfully! 🎉');
    } catch (e) {
      notify(e.message, 'error');
    }
    setMining(false);
  };

  return (
    <div className="flex flex-col gap-5">
      <SectionTitle icon="⛏">Mining Console</SectionTitle>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-black/40 border border-emerald-900/40 rounded-lg p-3">
          <div className="text-xs text-emerald-800 font-mono">DIFFICULTY</div>
          <div className="text-xl font-mono font-bold text-cyan-400">{stats?.difficulty ?? '—'}</div>
        </div>
        <div className="bg-black/40 border border-yellow-900/40 rounded-lg p-3">
          <div className="text-xs text-yellow-800 font-mono">MEMPOOL TXs</div>
          <div className="text-xl font-mono font-bold text-yellow-400">{mempool?.length ?? 0}</div>
        </div>
        <div className="bg-black/40 border border-purple-900/40 rounded-lg p-3">
          <div className="text-xs text-purple-800 font-mono">REWARD</div>
          <div className="text-xl font-mono font-bold text-purple-400">{stats?.currentReward ?? 50} IRM</div>
        </div>
      </div>

      {/* Terminal */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <div className="flex gap-1">
              <div className="w-2.5 h-2.5 rounded-full bg-red-500/60" />
              <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/60" />
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500/60" />
            </div>
            <span className="text-xs font-mono text-emerald-700">irminchain@node:~$ mining-terminal</span>
            {mining && <Badge color="yellow">MINING...</Badge>}
          </div>
        </CardHeader>
        <div className="p-3">
          <MatrixTerminal logs={miningLog} />
        </div>
        <div className="p-3 border-t border-emerald-900/40 flex items-center gap-3">
          <Select
            value={minerAddr}
            onChange={e => setMinerAddr(e.target.value)}
            className="flex-1"
          >
            <option value="">Select miner wallet...</option>
            {wallets.map(w => (
              <option key={w.address} value={w.address}>{w.label} — {w.address?.slice(0, 16)}...</option>
            ))}
          </Select>
          <Btn
            onClick={handleMine}
            disabled={mining || !minerAddr}
            size="lg"
            className={mining ? 'animate-pulse' : ''}
          >
            {mining ? <><Spinner /> Mining...</> : '⛏ Mine Block'}
          </Btn>
        </div>
      </Card>

      {/* Chain visualizer */}
      <Card className="p-4">
        <BlockVisualizer blocks={blocks} />
      </Card>

      {/* Last mined block */}
      {lastBlock && (
        <Card className="p-4 border-emerald-600/30 shadow-[0_0_20px_rgba(0,255,100,0.06)]">
          <div className="text-xs text-emerald-600 font-mono mb-3">— LAST MINED BLOCK —</div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs font-mono">
            <div><span className="text-emerald-800">Index:</span> <span className="text-emerald-300">#{lastBlock.index}</span></div>
            <div><span className="text-emerald-800">Nonce:</span> <span className="text-cyan-400">{lastBlock.nonce}</span></div>
            <div><span className="text-emerald-800">Difficulty:</span> <span className="text-yellow-400">{lastBlock.difficulty}</span></div>
            <div><span className="text-emerald-800">TXs:</span> <span className="text-emerald-300">{lastBlock.transactions?.length ?? 0}</span></div>
            <div className="col-span-2"><span className="text-emerald-800">Hash: </span><span className="text-emerald-500 break-all">{lastBlock.hash}</span></div>
            <div className="col-span-2"><span className="text-emerald-800">Merkle: </span><span className="text-emerald-600 break-all">{lastBlock.merkleRoot}</span></div>
          </div>
        </Card>
      )}
    </div>
  );
}