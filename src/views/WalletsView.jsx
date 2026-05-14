import { useState } from "react";
import {
  createWallet, getWallet, exportWallet, getWalletHistory,
  createHdWallet, deriveHdChild, createMultiSigWallet, getBalance
} from "../api";
import { useToast } from "../context/ToastContext";
import CopyButton from "../components/Copybutton";

function addrShort(addr) {
  if (!addr) return "—";
  return addr.length > 22 ? addr.slice(0, 10) + "..." + addr.slice(-8) : addr;
}

export default function WalletsView() {
  const toast = useToast();
  const [tab, setTab] = useState("standard"); // standard | hd | multisig | lookup

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div className="fade-in" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 900, color: "var(--text-primary)", letterSpacing: "0.08em" }}>
            WALLET <span style={{ color: "var(--neon-green)" }}>MANAGER</span>
          </div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>
            CREATE · INSPECT · EXPORT · HD · MULTISIG
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, background: "var(--bg-panel)", padding: 4, borderRadius: 3, border: "1px solid var(--border-subtle)", width: "fit-content" }}>
        {[["standard", "◆ Standard"], ["hd", "⬡ HD Wallet"], ["multisig", "⊛ MultiSig"], ["lookup", "◈ Lookup"]].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            style={{
              background: tab === id ? "rgba(0,255,136,0.12)" : "transparent",
              border: tab === id ? "1px solid var(--border-dim)" : "1px solid transparent",
              borderRadius: 2,
              padding: "7px 18px",
              color: tab === id ? "var(--neon-green)" : "var(--text-muted)",
              fontFamily: "var(--font-display)",
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: "0.1em",
              cursor: "pointer",
              transition: "all 0.2s",
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "standard" && <StandardWallet toast={toast} />}
      {tab === "hd" && <HDWalletPanel toast={toast} />}
      {tab === "multisig" && <MultiSigPanel toast={toast} />}
      {tab === "lookup" && <WalletLookup toast={toast} />}
    </div>
  );
}

// ── Standard Wallet ──
function StandardWallet({ toast }) {
  const [label, setLabel] = useState("");
  const [loading, setLoading] = useState(false);
  const [created, setCreated] = useState(null);
  const [address, setAddress] = useState("");
  const [walletData, setWalletData] = useState(null);
  const [exported, setExported] = useState(null);
  const [history, setHistory] = useState(null);
  const [lookupLoading, setLookupLoading] = useState(false);

  const handleCreate = async () => {
    if (!label.trim()) { toast("Enter a wallet label", "error"); return; }
    setLoading(true);
    try {
      const data = await createWallet(label.trim());
      setCreated(data);
      toast("Wallet created successfully!", "success");
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleLookup = async () => {
    if (!address.trim()) { toast("Enter an address", "error"); return; }
    setLookupLoading(true);
    try {
      const [w, h] = await Promise.all([getWallet(address.trim()), getWalletHistory(address.trim())]);
      setWalletData(w);
      setHistory(h.transactions || h || []);
    } catch (e) {
      toast(e.message, "error");
    } finally {
      setLookupLoading(false);
    }
  };

  const handleExport = async (addr) => {
    try {
      const data = await exportWallet(addr);
      setExported(data);
      toast("Wallet exported", "success");
    } catch (e) {
      toast(e.message, "error");
    }
  };

  return (
    <div className="grid-2" style={{ alignItems: "start" }}>
      {/* Create */}
      <div className="panel fade-in">
        <div className="panel-header"><span className="dot" />Create New Wallet</div>
        <div className="panel-body">
          <div className="form-group">
            <label className="form-label">Wallet Label</label>
            <input className="form-input" placeholder="e.g. Alice, Bob, Miner" value={label} onChange={e => setLabel(e.target.value)} />
          </div>
          <button className="btn btn-primary w-full" onClick={handleCreate} disabled={loading}>
            {loading ? "GENERATING KEYS…" : "◆ CREATE WALLET"}
          </button>

          {created && (
            <div style={{ marginTop: 20 }}>
              <div className="section-title">WALLET CREATED</div>
              <WalletCard wallet={created} onExport={() => handleExport(created.address)} />
            </div>
          )}
        </div>
      </div>

      {/* Lookup by address */}
      <div className="panel fade-in-delay-1">
        <div className="panel-header"><span className="dot cyan" />Inspect Wallet</div>
        <div className="panel-body">
          <div className="form-group">
            <label className="form-label">Wallet Address</label>
            <input className="form-input" placeholder="RSC..." value={address} onChange={e => setAddress(e.target.value)} />
          </div>
          <button className="btn btn-outline w-full" onClick={handleLookup} disabled={lookupLoading}>
            {lookupLoading ? "LOOKING UP…" : "◈ INSPECT WALLET"}
          </button>

          {walletData && (
            <div style={{ marginTop: 20 }}>
              <div className="section-title">WALLET INFO</div>
              <WalletCard wallet={walletData} onExport={() => handleExport(walletData.address)} />
              {history && history.length > 0 && (
                <div style={{ marginTop: 16 }}>
                  <div className="section-title">HISTORY ({history.length})</div>
                  <div style={{ maxHeight: 200, overflowY: "auto" }}>
                    <table className="data-table">
                      <thead><tr><th>TYPE</th><th>AMOUNT</th><th>BLOCK</th></tr></thead>
                      <tbody>
                        {history.map((tx, i) => (
                          <tr key={tx.id || i}>
                            <td>
                              <span className={`badge ${tx.from === null ? "badge-gold" : tx.from === address ? "badge-red" : "badge-green"}`}>
                                {tx.from === null ? "COINBASE" : tx.from === address ? "SENT" : "RECEIVED"}
                              </span>
                            </td>
                            <td style={{ color: tx.from === address ? "var(--neon-red)" : "var(--neon-green)", fontFamily: "var(--font-display)", fontSize: 12 }}>
                              {tx.from === address ? "-" : "+"}{tx.amount}
                            </td>
                            <td style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-muted)" }}>
                              #{tx.blockIndex ?? "pending"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {exported && (
            <div style={{ marginTop: 16 }}>
              <div className="section-title">EXPORTED KEYS</div>
              <div className="code-block">{JSON.stringify(exported, null, 2)}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function WalletCard({ wallet, onExport }) {
  return (
    <div style={{ background: "var(--bg-deep)", border: "1px solid var(--border-subtle)", borderRadius: 3, padding: 16, display: "flex", flexDirection: "column", gap: 10 }}>
      {wallet.label && (
        <div style={{ fontFamily: "var(--font-display)", fontSize: 14, color: "var(--text-primary)", letterSpacing: "0.08em" }}>
          {wallet.label}
        </div>
      )}
      <div>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--text-muted)", marginBottom: 4, letterSpacing: "0.1em" }}>ADDRESS</div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span className="address" style={{ fontSize: 10 }}>{wallet.address}</span>
          <CopyButton text={wallet.address} />
        </div>
      </div>
      <div style={{ display: "flex", gap: 20 }}>
        <div>
          <div style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--text-muted)", letterSpacing: "0.1em" }}>BALANCE</div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 18, color: "var(--neon-green)", fontWeight: 700 }}>
            {wallet.balance ?? wallet.confirmedBalance ?? 0} <span style={{ fontSize: 10, color: "var(--text-secondary)" }}>RSC</span>
          </div>
        </div>
        {wallet.availableBalance !== undefined && (
          <div>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--text-muted)", letterSpacing: "0.1em" }}>AVAILABLE</div>
            <div style={{ fontFamily: "var(--font-display)", fontSize: 18, color: "var(--neon-cyan)", fontWeight: 700 }}>
              {wallet.availableBalance} <span style={{ fontSize: 10, color: "var(--text-secondary)" }}>RSC</span>
            </div>
          </div>
        )}
      </div>
      {onExport && (
        <button className="btn btn-outline" style={{ alignSelf: "flex-start", padding: "6px 14px", fontSize: 9 }} onClick={onExport}>
          ⬡ EXPORT KEYS
        </button>
      )}
    </div>
  );
}

// ── HD Wallet ──
function HDWalletPanel({ toast }) {
  const [seed, setSeed] = useState("");
  const [hdWallet, setHdWallet] = useState(null);
  const [loading, setLoading] = useState(false);
  const [deriveLoading, setDeriveLoading] = useState(false);
  const [derivePath, setDerivePath] = useState("m/0/0");
  const [deriveLabel, setDeriveLabel] = useState("");
  const [derived, setDerived] = useState(null);

  const handleCreate = async () => {
    setLoading(true);
    try {
      const data = await createHdWallet(seed.trim() || undefined);
      setHdWallet(data);
      toast("HD Wallet created!", "success");
    } catch (e) { toast(e.message, "error"); }
    finally { setLoading(false); }
  };

  const handleDerive = async () => {
    if (!hdWallet?.seedHex) { toast("Create an HD wallet first", "error"); return; }
    setDeriveLoading(true);
    try {
      const data = await deriveHdChild(hdWallet.seedHex, derivePath.trim(), deriveLabel.trim() || undefined);
      setDerived(data);
      toast(`Child derived at ${derivePath}`, "success");
    } catch (e) { toast(e.message, "error"); }
    finally { setDeriveLoading(false); }
  };

  return (
    <div className="grid-2" style={{ alignItems: "start" }}>
      <div className="panel fade-in">
        <div className="panel-header"><span className="dot gold" />HD Wallet — Create</div>
        <div className="panel-body">
          <div className="form-group">
            <label className="form-label">Seed Hex (leave blank to auto-generate)</label>
            <input className="form-input" placeholder="optional hex seed" value={seed} onChange={e => setSeed(e.target.value)} />
          </div>
          <button className="btn btn-gold w-full" onClick={handleCreate} disabled={loading}>
            {loading ? "GENERATING…" : "⬡ CREATE HD WALLET"}
          </button>

          {hdWallet && (
            <div style={{ marginTop: 20 }}>
              <div className="section-title">HD WALLET</div>
              <div style={{ background: "var(--bg-deep)", border: "1px solid var(--border-subtle)", borderRadius: 3, padding: 16 }}>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--text-muted)", marginBottom: 4 }}>SEED HEX</div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span className="address" style={{ fontSize: 9, wordBreak: "break-all" }}>{hdWallet.seedHex}</span>
                  <CopyButton text={hdWallet.seedHex} />
                </div>
                {hdWallet.address && (
                  <>
                    <div style={{ fontFamily: "var(--font-mono)", fontSize: 9, color: "var(--text-muted)", marginTop: 12, marginBottom: 4 }}>ROOT ADDRESS</div>
                    <span className="address" style={{ fontSize: 10 }}>{hdWallet.address}</span>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="panel fade-in-delay-1">
        <div className="panel-header"><span className="dot gold" />HD Wallet — Derive Child</div>
        <div className="panel-body">
          <div className="form-group">
            <label className="form-label">Derivation Path (BIP-style)</label>
            <input className="form-input" placeholder="m/0/0" value={derivePath} onChange={e => setDerivePath(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Child Label (optional)</label>
            <input className="form-input" placeholder="e.g. receive-1" value={deriveLabel} onChange={e => setDeriveLabel(e.target.value)} />
          </div>
          <button className="btn btn-outline w-full" onClick={handleDerive} disabled={deriveLoading}>
            {deriveLoading ? "DERIVING…" : "⇣ DERIVE CHILD WALLET"}
          </button>

          {derived && (
            <div style={{ marginTop: 20 }}>
              <div className="section-title">DERIVED CHILD</div>
              <WalletCard wallet={derived} />
              <div style={{ marginTop: 8, fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-muted)" }}>
                Path: <span style={{ color: "var(--neon-gold)" }}>{derived.path || derivePath}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── MultiSig ──
function MultiSigPanel({ toast }) {
  const [addresses, setAddresses] = useState(["", "", ""]);
  const [required, setRequired] = useState(2);
  const [loading, setLoading] = useState(false);
  const [wallet, setWallet] = useState(null);

  const updateAddr = (i, v) => {
    const next = [...addresses];
    next[i] = v;
    setAddresses(next);
  };

  const addSigner = () => setAddresses([...addresses, ""]);
  const removeSigner = (i) => setAddresses(addresses.filter((_, idx) => idx !== i));

  const handleCreate = async () => {
    const filled = addresses.filter(a => a.trim());
    if (filled.length < 2) { toast("Need at least 2 signer addresses", "error"); return; }
    if (required > filled.length) { toast("Required signatures > number of signers", "error"); return; }
    setLoading(true);
    try {
      const data = await createMultiSigWallet(filled, Number(required));
      setWallet(data);
      toast(`${required}-of-${filled.length} MultiSig created!`, "success");
    } catch (e) { toast(e.message, "error"); }
    finally { setLoading(false); }
  };

  return (
    <div className="grid-2" style={{ alignItems: "start" }}>
      <div className="panel fade-in">
        <div className="panel-header"><span className="dot cyan" />Create MultiSig Wallet</div>
        <div className="panel-body">
          <div className="section-title">SIGNER ADDRESSES</div>
          {addresses.map((addr, i) => (
            <div key={i} className="form-group" style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <input
                className="form-input"
                placeholder={`Signer ${i + 1} address (RSC...)`}
                value={addr}
                onChange={e => updateAddr(i, e.target.value)}
                style={{ flex: 1 }}
              />
              {addresses.length > 2 && (
                <button className="btn btn-red" style={{ padding: "10px 12px", flexShrink: 0 }} onClick={() => removeSigner(i)}>✕</button>
              )}
            </div>
          ))}
          <button className="btn btn-outline" style={{ marginBottom: 16, fontSize: 9 }} onClick={addSigner}>+ ADD SIGNER</button>

          <div className="form-group">
            <label className="form-label">Required Signatures (M of {addresses.filter(a => a.trim()).length})</label>
            <input
              className="form-input"
              type="number"
              min={1}
              max={addresses.length}
              value={required}
              onChange={e => setRequired(Number(e.target.value))}
            />
          </div>

          <button className="btn btn-primary w-full" onClick={handleCreate} disabled={loading}>
            {loading ? "CREATING…" : `⊛ CREATE ${required}-of-${addresses.filter(a=>a.trim()).length} MULTISIG`}
          </button>
        </div>
      </div>

      <div className="panel fade-in-delay-1">
        <div className="panel-header"><span className="dot cyan" />MultiSig Result</div>
        <div className="panel-body">
          {!wallet ? (
            <div className="empty-state">
              <span style={{ fontSize: 36 }}>⊛</span>
              <span>Configure and create a MultiSig wallet to see it here</span>
            </div>
          ) : (
            <>
              <div>
                <div className="stat-label">MULTISIG ADDRESS</div>
                <div style={{ display: "flex", alignItems: "flex-start", gap: 8, marginTop: 6 }}>
                  <span className="address" style={{ fontSize: 10, wordBreak: "break-all" }}>{wallet.address}</span>
                  <CopyButton text={wallet.address} />
                </div>
              </div>
              <hr className="sep" />
              <div style={{ display: "flex", gap: 24 }}>
                <div>
                  <div className="stat-label">REQUIRED</div>
                  <div className="stat-value cyan" style={{ fontSize: 20 }}>{wallet.required}</div>
                </div>
                <div>
                  <div className="stat-label">TOTAL SIGNERS</div>
                  <div className="stat-value" style={{ fontSize: 20 }}>{wallet.signers?.length || wallet.totalSigners}</div>
                </div>
                <div>
                  <div className="stat-label">BALANCE</div>
                  <div className="stat-value" style={{ fontSize: 20 }}>{wallet.balance ?? 0} RSC</div>
                </div>
              </div>
              {wallet.signers && (
                <div style={{ marginTop: 16 }}>
                  <div className="section-title">SIGNERS</div>
                  {wallet.signers.map((s, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                      <span style={{ fontFamily: "var(--font-display)", fontSize: 10, color: "var(--neon-gold)", minWidth: 20 }}>#{i+1}</span>
                      <span className="address" style={{ fontSize: 10 }}>{s}</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Balance Lookup ──
function WalletLookup({ toast }) {
  const [address, setAddress] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleLookup = async () => {
    if (!address.trim()) { toast("Enter an address", "error"); return; }
    setLoading(true);
    try {
      const bal = await getBalance(address.trim());
      setData(bal);
    } catch (e) { toast(e.message, "error"); }
    finally { setLoading(false); }
  };

  return (
    <div style={{ maxWidth: 600 }}>
      <div className="panel fade-in">
        <div className="panel-header"><span className="dot" />Balance Lookup</div>
        <div className="panel-body">
          <div className="form-group">
            <label className="form-label">Wallet Address</label>
            <input className="form-input" placeholder="RSC..." value={address} onChange={e => setAddress(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleLookup()} />
          </div>
          <button className="btn btn-primary" onClick={handleLookup} disabled={loading}>
            {loading ? "FETCHING…" : "◈ CHECK BALANCE"}
          </button>

          {data && (
            <div style={{ marginTop: 24, display: "flex", gap: 24 }}>
              <div className="stat-card" style={{ flex: 1 }}>
                <div className="stat-label">Confirmed Balance</div>
                <div className="stat-value">{data.balance ?? 0}</div>
                <div className="stat-sub">RSC</div>
              </div>
              <div className="stat-card" style={{ flex: 1 }}>
                <div className="stat-label">Pending Spend</div>
                <div className="stat-value red">{data.pendingSpend ?? 0}</div>
                <div className="stat-sub">RSC</div>
              </div>
              <div className="stat-card" style={{ flex: 1 }}>
                <div className="stat-label">Available</div>
                <div className="stat-value cyan">{data.availableBalance ?? 0}</div>
                <div className="stat-sub">RSC</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}