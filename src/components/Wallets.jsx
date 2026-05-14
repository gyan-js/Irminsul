import { useState } from 'react';
import { useApp } from '../hooks/useApp';
import { api } from '../utils/api';
import { Card, CardHeader, Btn, Input, Badge, AddrDisplay, Spinner, SectionTitle } from './UI';

function WalletCard({ wallet, active, onSelect, onRefresh }) {
  const [expanded, setExpanded] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportData, setExportData] = useState(null);

  const doExport = async (e) => {
    e.stopPropagation();
    setExporting(true);
    try {
      const data = await api.exportWallet(wallet.address);
      setExportData(data);
      setExpanded(true);
    } catch {}
    setExporting(false);
  };

  const balance = wallet.balance ?? 0;
  const pending = wallet.pendingSpend ?? 0;
  const available = wallet.availableBalance ?? (balance - pending);

  return (
    <Card className={`transition-all duration-200 cursor-pointer ${active ? 'border-emerald-500/60 shadow-[0_0_16px_rgba(0,255,100,0.1)]' : 'hover:border-emerald-800/80'}`}>
      <div onClick={() => { onSelect(wallet); setExpanded(e => !e); }} className="p-4 flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${active ? 'bg-emerald-400 shadow-[0_0_6px_#00cc66]' : 'bg-emerald-900'}`} />
            <span className="text-sm font-mono text-emerald-300 font-bold">{wallet.label || 'Wallet'}</span>
            {wallet.type && <Badge color="cyan">{wallet.type}</Badge>}
          </div>
          <div className="text-right">
            <div className="text-lg font-mono font-bold text-emerald-400">{balance.toFixed(2)} IRM</div>
            {pending > 0 && <div className="text-xs font-mono text-yellow-600">-{pending} pending</div>}
          </div>
        </div>
        <AddrDisplay address={wallet.address} />
      </div>

      {expanded && (
        <div className="border-t border-emerald-900/40 p-4 flex flex-col gap-3">
          <div className="grid grid-cols-3 gap-2 text-xs font-mono">
            <div key="balance" className="text-center"><div className="text-emerald-700">Balance</div><div className="text-emerald-400">{balance}</div></div>
            <div key="pending" className="text-center"><div className="text-emerald-700">Pending</div><div className="text-yellow-500">{pending}</div></div>
            <div key="available" className="text-center"><div className="text-emerald-700">Available</div><div className="text-emerald-300">{available}</div></div>
          </div>
          <div className="flex gap-2">
            <Btn size="sm" onClick={doExport} disabled={exporting}>
              {exporting ? <Spinner /> : '↓'} Export Keys
            </Btn>
            <Btn size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); onRefresh(wallet.address); }}>
              ↻ Refresh
            </Btn>
          </div>
          {exportData && (
            <div className="bg-black/60 rounded border border-emerald-900/40 p-3 flex flex-col gap-1">
              <div className="text-xs text-emerald-700 font-mono mb-1">— EXPORTED KEYS —</div>
              <div className="text-xs text-emerald-600 font-mono break-all">
                <div className="text-emerald-800">Public:</div>
                <div className="text-emerald-600">{exportData.publicKey?.slice(0, 80)}...</div>
                <div className="text-red-800 mt-1">Private (KEEP SECRET):</div>
                <div className="text-red-600">{exportData.privateKey?.slice(0, 80)}...</div>
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

function CreateWalletForm({ onCreated }) {
  const [label, setLabel] = useState('');
  const [loading, setLoading] = useState(false);
  const { notify } = useApp();

  const handleCreate = async () => {
    if (!label.trim()) return;
    setLoading(true);
    try {
      const res = await api.createWallet(label.trim());
      // Backend may return wallet directly or nested as { wallet: {...} }
      const w = res?.address ? res : (res?.wallet ?? res);
      onCreated(w);
      setLabel('');
      notify(`Wallet "${label}" created!`);
    } catch (e) { notify(e.message, 'error'); }
    setLoading(false);
  };

  return (
    <div className="flex gap-2">
      <Input
        placeholder="Wallet label..."
        value={label}
        onChange={e => setLabel(e.target.value)}
        onKeyDown={e => e.key === 'Enter' && handleCreate()}
        className="flex-1"
      />
      <Btn onClick={handleCreate} disabled={loading || !label.trim()}>
        {loading ? <Spinner /> : '+'} Create
      </Btn>
    </div>
  );
}

function ImportWalletForm({ onImported }) {
  const [pub, setPub] = useState('');
  const [priv, setPriv] = useState('');
  const [label, setLabel] = useState('');
  const [loading, setLoading] = useState(false);
  const { notify } = useApp();

  const handleImport = async () => {
    setLoading(true);
    try {
      const res = await api.importWallet({ publicKey: pub, privateKey: priv, label });
      const w = res?.address ? res : (res?.wallet ?? res);
      onImported(w);
      setPub(''); setPriv(''); setLabel('');
      notify('Wallet imported!');
    } catch (e) { notify(e.message, 'error'); }
    setLoading(false);
  };

  return (
    <div className="flex flex-col gap-2">
      <Input label="Label" value={label} onChange={e => setLabel(e.target.value)} placeholder="optional" />
      <Input label="Public Key" value={pub} onChange={e => setPub(e.target.value)} placeholder="-----BEGIN PUBLIC KEY-----..." />
      <Input label="Private Key" value={priv} onChange={e => setPriv(e.target.value)} placeholder="-----BEGIN PRIVATE KEY-----..." />
      <Btn onClick={handleImport} disabled={loading || !pub || !priv}>
        {loading ? <Spinner /> : '↑'} Import Wallet
      </Btn>
    </div>
  );
}

function HDWalletForm({ onCreated }) {
  const [seed, setSeed] = useState('');
  const [loading, setLoading] = useState(false);
  const [derived, setDerived] = useState(null);
  const { notify } = useApp();

  const handleCreate = async () => {
    setLoading(true);
    try {
      const res = await api.createHdWallet(seed || undefined);
      // HD wallet returns { seedHex, children } — no address until derived
      setDerived(res);
      setSeed('');
      notify('HD Wallet created! Derive a child to get an address.');
    } catch (e) { notify(e.message, 'error'); }
    setLoading(false);
  };

  const handleDerive = async () => {
    if (!derived?.seedHex) return;
    setLoading(true);
    try {
      const res = await api.deriveHdChild(derived.seedHex, 'm/0/0', 'HD Child');
      // Derived child has address from serializeWallet
      const w = res?.address ? res : (res?.wallet ?? res);
      onCreated(w);
      setDerived(null);
      notify('Child wallet derived!');
    } catch (e) { notify(e.message, 'error'); }
    setLoading(false);
  };

  return (
    <div className="flex flex-col gap-2">
      <Input label="Seed Hex (optional)" value={seed} onChange={e => setSeed(e.target.value)} placeholder="Leave blank to generate" />
      <Btn variant="cyan" onClick={handleCreate} disabled={loading}>
        {loading ? <Spinner /> : '⬡'} Create HD Wallet
      </Btn>
      {derived && (
        <div className="bg-black/40 border border-cyan-900/40 rounded p-3 flex flex-col gap-2">
          <div className="text-xs font-mono text-cyan-700">HD Wallet created — seed:</div>
          <div className="text-xs font-mono text-cyan-500 break-all">{derived.seedHex}</div>
          <Btn variant="cyan" size="sm" onClick={handleDerive} disabled={loading}>
            {loading ? <Spinner /> : '→'} Derive Child Wallet (m/0/0)
          </Btn>
        </div>
      )}
    </div>
  );
}

function MultiSigForm({ wallets, onCreated }) {
  const [selected, setSelected] = useState([]);
  const [required, setRequired] = useState(2);
  const [loading, setLoading] = useState(false);
  const { notify } = useApp();

  const toggle = (addr) => {
    setSelected(s => s.includes(addr) ? s.filter(a => a !== addr) : [...s, addr]);
  };

  const handleCreate = async () => {
    setLoading(true);
    try {
      const res = await api.createMultiSig(selected, required);
      // MultiSig returns wallet.info() shape: { address, signers, required, balance }
      const w = {
        address: res?.address,
        label: `MultiSig ${required}-of-${selected.length}`,
        type: 'MultiSigWallet',
        balance: res?.balance ?? 0,
        pendingSpend: 0,
        availableBalance: res?.balance ?? 0,
        signers: res?.signers ?? selected,
        required: res?.required ?? required,
      };
      onCreated(w);
      setSelected([]); setRequired(2);
      notify('MultiSig wallet created!');
    } catch (e) { notify(e.message, 'error'); }
    setLoading(false);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="text-xs font-mono text-emerald-700 uppercase tracking-wider">Select Signers</div>
      <div className="flex flex-col gap-1 max-h-32 overflow-y-auto">
        {wallets.map(w => (
          <label key={w.address} className="flex items-center gap-2 cursor-pointer group">
            <input
              type="checkbox"
              checked={selected.includes(w.address)}
              onChange={() => toggle(w.address)}
              className="accent-emerald-500"
            />
            <span className="text-xs font-mono text-emerald-600 group-hover:text-emerald-400">{w.label} — {w.address?.slice(0, 12)}...</span>
          </label>
        ))}
      </div>
      {selected.length >= 2 && (
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-emerald-700">Required signatures:</span>
          <input
            type="number" min={1} max={selected.length} value={required}
            onChange={e => setRequired(Number(e.target.value))}
            className="w-16 bg-black/50 border border-emerald-900/60 rounded px-2 py-1 text-xs font-mono text-emerald-300 focus:outline-none"
          />
          <span className="text-xs font-mono text-emerald-800">of {selected.length}</span>
        </div>
      )}
      <Btn variant="cyan" onClick={handleCreate} disabled={loading || selected.length < 2}>
        {loading ? <Spinner /> : 'M'} Create MultiSig
      </Btn>
    </div>
  );
}

export default function Wallets() {
  const { wallets, addWallet, activeWallet, setActiveWallet, refreshWallet } = useApp();
  const [tab, setTab] = useState('create');

  const tabs = [
    { id: 'create', label: '+ New' },
    { id: 'import', label: '↑ Import' },
    { id: 'hd', label: '⬡ HD' },
    { id: 'multisig', label: 'M MultiSig' },
  ];

  const handleCreated = (w) => {
    addWallet(w);
    setActiveWallet(w);
  };

  return (
    <div className="flex flex-col gap-5">
      <SectionTitle icon="◈">Wallet Manager</SectionTitle>

      {/* Wallet list */}
      <div className="flex flex-col gap-2">
        {wallets.length === 0 && (
          <div className="text-center py-8 text-emerald-900 font-mono text-sm border border-dashed border-emerald-900/40 rounded-lg">
            No wallets yet. Create one below.
          </div>
        )}
        {wallets.map((w, i) => (
          <WalletCard
            key={w.address || i}
            wallet={w}
            active={activeWallet?.address === w.address}
            onSelect={setActiveWallet}
            onRefresh={refreshWallet}
          />
        ))}
      </div>

      {/* Forms */}
      <Card>
        <CardHeader>
          <div className="flex gap-1">
            {tabs.map(t => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-3 py-1 text-xs font-mono rounded transition-colors ${
                  tab === t.id ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'text-emerald-700 hover:text-emerald-500'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </CardHeader>
        <div className="p-4">
          {tab === 'create' && <CreateWalletForm onCreated={handleCreated} />}
          {tab === 'import' && <ImportWalletForm onImported={handleCreated} />}
          {tab === 'hd' && <HDWalletForm onCreated={handleCreated} />}
          {tab === 'multisig' && <MultiSigForm wallets={wallets} onCreated={handleCreated} />}
        </div>
      </Card>
    </div>
  );
}