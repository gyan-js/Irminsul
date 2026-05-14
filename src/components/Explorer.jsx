import { useState } from 'react';
import { useApp } from '../hooks/useApp';
import { api } from '../utils/api';
import { Card, CardHeader, Btn, Input, Badge, AddrDisplay, SectionTitle, Spinner } from './UI';

function TxRow({ tx, coinbase = false }) {
  const [open, setOpen] = useState(false);
  return (
    <div
      className="bg-black/30 border border-emerald-900/20 rounded px-3 py-2 cursor-pointer hover:border-emerald-900/50 transition-colors"
      onClick={() => setOpen(o => !o)}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          {coinbase ? (
            <Badge color="purple">COINBASE</Badge>
          ) : (
            <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
          )}
          <span className="text-xs font-mono text-emerald-600">
            {tx.from ? `${tx.from.slice(0, 10)}…` : 'SYSTEM'}
          </span>
          <span className="text-emerald-900 text-xs">→</span>
          <span className="text-xs font-mono text-emerald-400">{tx.to?.slice(0, 10)}…</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-mono font-bold text-emerald-300">{tx.amount} RSC</span>
          {tx.fee > 0 && <span className="text-xs font-mono text-yellow-600">+{tx.fee} fee</span>}
        </div>
      </div>
      {open && (
        <div className="mt-2 pt-2 border-t border-emerald-900/20 text-xs font-mono text-emerald-700 flex flex-col gap-1">
          <div><span className="text-emerald-800">ID: </span>{tx.id}</div>
          {tx.from && <div><span className="text-emerald-800">From: </span>{tx.from}</div>}
          <div><span className="text-emerald-800">To: </span>{tx.to}</div>
          {tx.data && <div><span className="text-emerald-800">Memo: </span><span className="text-emerald-500">{tx.data}</span></div>}
        </div>
      )}
    </div>
  );
}

function BlockDetail({ block, onClose }) {
  return (
    <Card className="border-cyan-900/40">
      <CardHeader className="justify-between">
        <div className="flex items-center gap-2">
          <span className="text-cyan-400">⬡</span>
          <span className="text-sm font-mono text-cyan-300">Block #{block.index}</span>
          <Badge color="cyan">{block.transactions?.length ?? 0} txs</Badge>
        </div>
        <button onClick={onClose} className="text-emerald-800 hover:text-emerald-400 font-mono text-xs">✕ close</button>
      </CardHeader>
      <div className="p-4 flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs font-mono">
          <div><span className="text-emerald-800">Difficulty</span><div className="text-yellow-400 font-bold">{block.difficulty}</div></div>
          <div><span className="text-emerald-800">Nonce</span><div className="text-cyan-400 font-bold">{block.nonce}</div></div>
          <div><span className="text-emerald-800">Timestamp</span><div className="text-emerald-400">{new Date(block.timestamp).toLocaleString()}</div></div>
          <div><span className="text-emerald-800">Miner</span><div className="text-purple-400 truncate">{block.miner?.slice(0, 16) ?? 'genesis'}…</div></div>
          <div className="col-span-2"><span className="text-emerald-800">Hash</span><div className="text-emerald-500 break-all">{block.hash}</div></div>
          <div className="col-span-2"><span className="text-emerald-800">Previous Hash</span><div className="text-emerald-700 break-all">{block.previousHash}</div></div>
          <div className="col-span-2"><span className="text-emerald-800">Merkle Root</span><div className="text-emerald-600 break-all">{block.merkleRoot}</div></div>
        </div>

        <div className="border-t border-emerald-900/30 pt-3">
          <div className="text-xs text-emerald-700 font-mono mb-2 uppercase tracking-wider">Transactions</div>
          <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto">
            {block.transactions?.map((tx, i) => (
              <TxRow key={tx.id || i} tx={tx} coinbase={i === 0 && !tx.from} />
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}

function BlockRow({ block, onClick }) {
  const time = new Date(block.timestamp).toLocaleTimeString();
  const txCount = block.transactions?.length ?? 0;
  const fees = (block.transactions ?? []).reduce((s, t) => s + (t.fee ?? 0), 0);
  return (
    <div
      className="bg-black/40 border border-emerald-900/30 rounded p-3 flex items-center gap-3 cursor-pointer hover:border-emerald-700/60 hover:bg-black/60 transition-all group"
      onClick={() => onClick(block)}
    >
      <div className="flex-shrink-0 w-10 h-10 bg-emerald-950/60 border border-emerald-900/40 rounded flex items-center justify-center">
        <span className="text-xs font-mono font-bold text-emerald-500">#{block.index}</span>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-mono text-emerald-400 truncate">{block.hash?.slice(0, 32)}…</span>
        </div>
        <div className="flex items-center gap-3 text-xs font-mono text-emerald-800">
          <span>{txCount} txs</span>
          <span>diff: {block.difficulty}</span>
          <span>nonce: {block.nonce}</span>
          {fees > 0 && <span className="text-yellow-700">fees: {fees}</span>}
        </div>
      </div>
      <div className="text-xs font-mono text-emerald-800 flex-shrink-0">{time}</div>
      <div className="text-emerald-900 group-hover:text-emerald-600 text-xs">→</div>
    </div>
  );
}

export default function Explorer() {
  const { blocks, refreshBlocks } = useApp();
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');
  const [searching, setSearching] = useState(false);
  const [addrData, setAddrData] = useState(null);

  const doSearch = async () => {
    if (!search.trim()) return;
    setSearching(true);
    try {
      // Try block index first
      if (/^\d+$/.test(search)) {
        const b = await api.getBlock(parseInt(search));
        setSelected(b);
      } else if (search.startsWith('RSC') || search.startsWith('MSIG')) {
        // Address lookup
        const [bal, hist] = await Promise.all([
          api.getBalance(search),
          api.getHistory(search),
        ]);
        setAddrData({ address: search, ...bal, history: hist });
        setSelected(null);
      } else {
        // Try hash search in loaded blocks
        const found = blocks.find(b => b.hash?.startsWith(search));
        if (found) setSelected(found);
      }
    } catch {}
    setSearching(false);
  };

  return (
    <div className="flex flex-col gap-5">
      <SectionTitle icon="⬡">Block Explorer</SectionTitle>

      {/* Search */}
      <Card className="p-4">
        <div className="flex gap-2">
          <Input
            placeholder="Search by block index, hash, or address..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && doSearch()}
            className="flex-1"
          />
          <Btn onClick={doSearch} disabled={searching}>
            {searching ? <Spinner /> : '⌕'} Search
          </Btn>
          <Btn variant="ghost" onClick={() => { setSelected(null); setAddrData(null); setSearch(''); }}>
            Clear
          </Btn>
        </div>
      </Card>

      {/* Address data */}
      {addrData && (
        <Card className="p-4 border-cyan-900/40">
          <div className="text-xs text-cyan-700 font-mono mb-3 uppercase tracking-wider">Address Lookup</div>
          <div className="text-xs font-mono text-emerald-600 break-all mb-3">{addrData.address}</div>
          <div className="grid grid-cols-3 gap-3 mb-3">
            <div className="text-center bg-black/40 rounded p-2">
              <div className="text-xs text-emerald-800">Balance</div>
              <div className="text-lg font-bold text-emerald-400">{addrData.balance ?? 0}</div>
            </div>
            <div className="text-center bg-black/40 rounded p-2">
              <div className="text-xs text-emerald-800">Pending</div>
              <div className="text-lg font-bold text-yellow-400">{addrData.pendingSpend ?? 0}</div>
            </div>
            <div className="text-center bg-black/40 rounded p-2">
              <div className="text-xs text-emerald-800">Available</div>
              <div className="text-lg font-bold text-cyan-400">{addrData.availableBalance ?? 0}</div>
            </div>
          </div>
          {addrData.history?.length > 0 && (
            <div>
              <div className="text-xs text-emerald-700 font-mono mb-2">Transaction History ({addrData.history.length})</div>
              <div className="flex flex-col gap-1 max-h-40 overflow-y-auto">
                {addrData.history.map((tx, i) => <TxRow key={tx.id || i} tx={tx} />)}
              </div>
            </div>
          )}
        </Card>
      )}

      {/* Block detail */}
      {selected && <BlockDetail block={selected} onClose={() => setSelected(null)} />}

      {/* Block list */}
      <Card>
        <CardHeader className="justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-emerald-600 uppercase tracking-widest">All Blocks</span>
            <Badge color="emerald">{blocks.length}</Badge>
          </div>
          <button onClick={refreshBlocks} className="text-xs font-mono text-emerald-800 hover:text-emerald-500">↻ Refresh</button>
        </CardHeader>
        <div className="p-3 flex flex-col gap-2 max-h-[500px] overflow-y-auto">
          {[...blocks].reverse().map(block => (
            <BlockRow key={block.index} block={block} onClick={setSelected} />
          ))}
        </div>
      </Card>
    </div>
  );
}