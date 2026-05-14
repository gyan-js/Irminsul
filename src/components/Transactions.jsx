import { useState } from 'react';
import { useApp } from '../hooks/useApp';
import { api } from '../utils/api';
import { Card, CardHeader, Btn, Input, Badge, AddrDisplay, Spinner, SectionTitle, Select } from './UI';

function MempoolEntry({ tx }) {
  const [open, setOpen] = useState(false);
  return (
    <div
      className="bg-black/40 border border-emerald-900/30 rounded p-3 cursor-pointer hover:border-emerald-800/60 transition-colors"
      onClick={() => setOpen(o => !o)}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 bg-yellow-400 rounded-full animate-pulse" />
          <span className="text-xs font-mono text-emerald-600">
            {tx.from ? tx.from.slice(0, 10) : 'COINBASE'}…
          </span>
          <span className="text-emerald-900">→</span>
          <span className="text-xs font-mono text-emerald-400">{tx.to?.slice(0, 10)}…</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-emerald-300">{tx.amount} IRM</span>
          {tx.fee > 0 && <Badge color="yellow">+{tx.fee} fee</Badge>}
        </div>
      </div>
      {open && (
        <div className="mt-2 pt-2 border-t border-emerald-900/30 grid grid-cols-2 gap-x-4 gap-y-1">
          <div className="col-span-2">
            <span className="text-xs text-emerald-800 font-mono">ID: </span>
            <span className="text-xs text-emerald-600 font-mono">{tx.id}</span>
          </div>
          {tx.data && (
            <div className="col-span-2">
              <span className="text-xs text-emerald-800 font-mono">Memo: </span>
              <span className="text-xs text-emerald-500 font-mono">{tx.data}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function BuildTxForm() {
  const { wallets, activeWallet, refreshMempool, notify } = useApp();
  const [form, setForm] = useState({ from: activeWallet?.address || '', to: '', amount: '', fee: '0', data: '' });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [mode, setMode] = useState('build'); // build | submit | verify

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleBuild = async () => {
    setLoading(true);
    try {
      const tx = await api.buildTx({
        from: form.from,
        to: form.to,
        amount: parseFloat(form.amount),
        fee: parseFloat(form.fee) || 0,
        data: form.data || undefined,
      });
      setResult(tx);
      notify('Transaction built & signed!');
    } catch (e) { notify(e.message, 'error'); }
    setLoading(false);
  };

  const handleSubmit = async () => {
    if (!result) return;
    setLoading(true);
    try {
      await api.submitTx(result);
      await refreshMempool();
      notify('Transaction submitted to mempool!');
      setResult(null);
      setForm(f => ({ ...f, to: '', amount: '', fee: '0', data: '' }));
    } catch (e) { notify(e.message, 'error'); }
    setLoading(false);
  };

  const handleVerify = async () => {
    if (!result) return;
    setLoading(true);
    try {
      const r = await api.verifyTx(result);
      notify(r.valid ? 'Signature valid ✓' : 'Invalid signature!', r.valid ? 'success' : 'error');
    } catch (e) { notify(e.message, 'error'); }
    setLoading(false);
  };

  return (
    <div className="flex flex-col gap-3">
      <Select
        label="From Wallet"
        value={form.from}
        onChange={e => set('from', e.target.value)}
      >
        <option value="">Select wallet...</option>
        {wallets.map(w => (
          <option key={w.address} value={w.address}>{w.label} — {w.address?.slice(0, 16)}...</option>
        ))}
      </Select>
      <Input label="To Address" value={form.to} onChange={e => set('to', e.target.value)} placeholder="IRM..." />
      <div className="grid grid-cols-2 gap-2">
        <Input label="Amount (IRM)" type="number" value={form.amount} onChange={e => set('amount', e.target.value)} placeholder="0.00" />
        <Input label="Fee (IRM)" type="number" value={form.fee} onChange={e => set('fee', e.target.value)} placeholder="0" />
      </div>
      <Input label="Memo (optional)" value={form.data} onChange={e => set('data', e.target.value)} placeholder="optional memo..." />

      <div className="flex gap-2">
        <Btn onClick={handleBuild} disabled={loading || !form.from || !form.to || !form.amount}>
          {loading ? <Spinner /> : '✎'} Build & Sign
        </Btn>
        {result && (
          <>
            <Btn variant="cyan" onClick={handleSubmit} disabled={loading}>
              {loading ? <Spinner /> : '→'} Submit
            </Btn>
            <Btn variant="ghost" onClick={handleVerify} disabled={loading}>
              ✓ Verify
            </Btn>
          </>
        )}
      </div>

      {result && (
        <div className="bg-black/60 border border-emerald-900/40 rounded p-3">
          <div className="text-xs text-emerald-700 font-mono mb-2">— SIGNED TRANSACTION —</div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs font-mono">
            <span className="text-emerald-800">ID</span><span className="text-emerald-500 truncate">{result.id}</span>
            <span className="text-emerald-800">Amount</span><span className="text-emerald-300">{result.amount} IRM</span>
            <span className="text-emerald-800">Fee</span><span className="text-yellow-500">{result.fee} IRM</span>
            <span className="text-emerald-800">Signed</span><span className="text-emerald-400">{result.signature ? '✓ Yes' : '✗ No'}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Transactions() {
  const { mempool, refreshMempool } = useApp();
  const [tab, setTab] = useState('build');

  return (
    <div className="flex flex-col gap-5">
      <SectionTitle icon="→">Transactions</SectionTitle>

      {/* Mempool */}
      <Card>
        <CardHeader className="justify-between">
          <div className="flex items-center gap-2">
            <span className="text-yellow-400 text-sm">◎</span>
            <span className="text-xs font-mono text-emerald-600 uppercase tracking-widest">Mempool</span>
            <Badge color="yellow">{mempool?.length ?? 0} pending</Badge>
          </div>
          <button onClick={refreshMempool} className="text-xs font-mono text-emerald-800 hover:text-emerald-500">↻</button>
        </CardHeader>
        <div className="p-3 flex flex-col gap-2 max-h-56 overflow-y-auto">
          {!mempool?.length ? (
            <div className="text-center py-4 text-emerald-900 font-mono text-xs">Mempool empty — all transactions confirmed</div>
          ) : (
            mempool.map(tx => <MempoolEntry key={tx.id} tx={tx} />)
          )}
        </div>
      </Card>

      {/* Build TX */}
      <Card>
        <CardHeader>
          <div className="flex gap-1">
            {[{ id: 'build', label: '✎ Build TX' }].map(t => (
              <span key={t.id} className="text-xs font-mono text-emerald-300">{t.label}</span>
            ))}
          </div>
        </CardHeader>
        <div className="p-4">
          <BuildTxForm />
        </div>
      </Card>
    </div>
  );
}