import { useState, useEffect } from "react";
import { getAllBlocks, getBlock, getBlockByHash, getHistory } from "../api";
import { useToast } from "../context/ToastContext";
import CopyButton from "../components/Copybutton";

function addrShort(addr) {
  if (!addr) return "—";
  return addr.length > 16 ? addr.slice(0, 8) + "…" + addr.slice(-6) : addr;
}

export default function ExplorerView() {
  const toast = useToast();
  const [tab, setTab] = useState("chain");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div className="fade-in">
        <div style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 900, color: "var(--text-primary)", letterSpacing: "0.08em" }}>
          CHAIN <span style={{ color: "var(--neon-cyan)" }}>EXPLORER</span>
        </div>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>
          BROWSE BLOCKS · SEARCH HASHES · TRACE ADDRESSES
        </div>
      </div>

      <div style={{ display: "flex", gap: 4, background: "var(--bg-panel)", padding: 4, borderRadius: 3, border: "1px solid var(--border-subtle)", width: "fit-content" }}>
        {[["chain", "◈ All Blocks"], ["search", "⌕ Search"], ["address", "⊡ Address History"]].map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} style={{
            background: tab === id ? "rgba(0,212,255,0.1)" : "transparent",
            border: tab === id ? "1px solid rgba(0,212,255,0.3)" : "1px solid transparent",
            borderRadius: 2, padding: "7px 18px",
            color: tab === id ? "var(--neon-cyan)" : "var(--text-muted)",
            fontFamily: "var(--font-display)", fontSize: 10, fontWeight: 700,
            letterSpacing: "0.1em", cursor: "pointer", transition: "all 0.2s",
          }}>{label}</button>
        ))}
      </div>

      {tab === "chain" && <ChainBrowser toast={toast} />}
      {tab === "search" && <BlockSearch toast={toast} />}
      {tab === "address" && <AddressExplorer toast={toast} />}
    </div>
  );
}

// ── Chain browser ──
function ChainBrowser({ toast }) {
  const [blocks, setBlocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    getAllBlocks().then(b => {
      setBlocks((b.blocks || b || []).reverse());
    }).catch(e => toast(e.message, "error")).finally(() => setLoading(false));
  }, []);

  return (
    <div className="fade-in" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {/* Chain visualization */}
      {blocks.length > 1 && <ChainVisual blocks={[...blocks].reverse().slice(-8)} onSelect={setSelected} selectedHash={selected?.hash} />}

      <div className="panel">
        <div className="panel-header"><span className="dot cyan" />All Blocks ({blocks.length})</div>
        {loading ? (
          <div style={{ display: "flex", justifyContent: "center", padding: 40 }}><div className="loading-ring" /></div>
        ) : blocks.length === 0 ? (
          <div className="empty-state">No blocks yet. Start mining!</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>INDEX</th>
                  <th>HASH</th>
                  <th>PREV HASH</th>
                  <th>MINER</th>
                  <th>TXns</th>
                  <th>NONCE</th>
                  <th>DIFFICULTY</th>
                  <th>TIME</th>
                </tr>
              </thead>
              <tbody>
                {blocks.map((b, i) => (
                  <tr key={b.hash || i} style={{ cursor: "pointer" }} onClick={() => setSelected(selected?.hash === b.hash ? null : b)}>
                    <td>
                      <span style={{ fontFamily: "var(--font-display)", color: "var(--neon-cyan)", fontSize: 13 }}>#{b.index}</span>
                    </td>
                    <td>
                      <span className="hash-display">
                        <span style={{ color: "var(--neon-green)" }}>{b.hash?.slice(0, b.difficulty || 2)}</span>
                        {b.hash?.slice(b.difficulty || 2, (b.difficulty || 2) + 10)}…
                      </span>
                    </td>
                    <td>
                      <span className="hash-display">{b.previousHash?.slice(0, 12)}…</span>
                    </td>
                    <td><span className="address-short" style={{ fontSize: 11 }}>{addrShort(b.miner)}</span></td>
                    <td><span className="badge badge-cyan">{b.transactions?.length ?? 0}</span></td>
                    <td><span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-muted)" }}>{b.nonce}</span></td>
                    <td><span className="badge badge-gold">{b.difficulty}</span></td>
                    <td><span style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-muted)" }}>{new Date(b.timestamp).toLocaleTimeString()}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Block detail */}
      {selected && <BlockDetail block={selected} />}
    </div>
  );
}

// ── Chain visual ──
function ChainVisual({ blocks, onSelect, selectedHash }) {
  const BLOCK_W = 110, BLOCK_H = 64, GAP = 32;
  const total = blocks.length;
  const svgW = total * (BLOCK_W + GAP) - GAP + 40;
  const svgH = BLOCK_H + 60;

  return (
    <div className="panel">
      <div className="panel-header"><span className="dot cyan" />Chain Graph (latest {total} blocks)</div>
      <div className="panel-body" style={{ overflowX: "auto" }}>
        <svg width={svgW} height={svgH} viewBox={`0 0 ${svgW} ${svgH}`} style={{ display: "block", minWidth: svgW }}>
          {blocks.map((b, i) => {
            const x = 20 + i * (BLOCK_W + GAP);
            const y = 20;
            const isSelected = b.hash === selectedHash;
            const isGenesis = b.index === 0;

            return (
              <g key={b.hash || i} style={{ cursor: "pointer" }} onClick={() => onSelect(b)}>
                {/* Connecting arrow (not for first) */}
                {i > 0 && (
                  <line
                    x1={x - GAP}
                    y1={y + BLOCK_H / 2}
                    x2={x}
                    y2={y + BLOCK_H / 2}
                    stroke="var(--border-dim)"
                    strokeWidth={1.5}
                    markerEnd="url(#arrow)"
                  />
                )}
                {/* Block rect */}
                <rect
                  x={x} y={y}
                  width={BLOCK_W} height={BLOCK_H}
                  rx={3}
                  fill={isSelected ? "rgba(0,212,255,0.15)" : isGenesis ? "rgba(240,180,41,0.08)" : "rgba(0,255,136,0.05)"}
                  stroke={isSelected ? "var(--neon-cyan)" : isGenesis ? "var(--neon-gold)" : "var(--border-dim)"}
                  strokeWidth={isSelected ? 1.5 : 1}
                  style={{ filter: isSelected ? "drop-shadow(0 0 8px rgba(0,212,255,0.4))" : "none" }}
                />
                {/* Block index */}
                <text x={x + BLOCK_W / 2} y={y + 18} textAnchor="middle" fill={isGenesis ? "var(--neon-gold)" : "var(--neon-cyan)"} fontSize={12} fontFamily="Orbitron" fontWeight="700">
                  #{b.index}
                </text>
                {/* Hash prefix */}
                <text x={x + BLOCK_W / 2} y={y + 34} textAnchor="middle" fill="var(--neon-green)" fontSize={9} fontFamily="Share Tech Mono">
                  {b.hash?.slice(0, b.difficulty || 2)}
                  <tspan fill="var(--text-muted)">{b.hash?.slice(b.difficulty || 2, 10)}…</tspan>
                </text>
                {/* Txn count */}
                <text x={x + BLOCK_W / 2} y={y + 52} textAnchor="middle" fill="var(--text-muted)" fontSize={9} fontFamily="Share Tech Mono">
                  {b.transactions?.length ?? 0} tx
                </text>
              </g>
            );
          })}
          <defs>
            <marker id="arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
              <path d="M0,0 L6,3 L0,6 Z" fill="var(--border-dim)" />
            </marker>
          </defs>
        </svg>
      </div>
    </div>
  );
}

// ── Block Detail ──
function BlockDetail({ block }) {
  return (
    <div className="panel fade-in">
      <div className="panel-header">
        <span className="dot cyan" />
        Block #{block.index} — Full Details
      </div>
      <div className="panel-body">
        <div className="grid-2" style={{ gap: 24 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {[
              ["Index", `#${block.index}`],
              ["Nonce", block.nonce],
              ["Difficulty", block.difficulty],
              ["Timestamp", new Date(block.timestamp).toLocaleString()],
            ].map(([label, val]) => (
              <div key={label}>
                <div className="stat-label">{label}</div>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 13, color: "var(--text-primary)", marginTop: 3 }}>{val}</div>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {[
              ["Hash", block.hash],
              ["Previous Hash", block.previousHash],
              ["Merkle Root", block.merkleRoot],
              ["Miner", block.miner],
            ].map(([label, val]) => (
              <div key={label}>
                <div className="stat-label" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  {label}
                  {val && <CopyButton text={val} />}
                </div>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: label === "Hash" ? "var(--neon-cyan)" : label === "Miner" ? "var(--neon-green)" : "var(--text-muted)", marginTop: 3, wordBreak: "break-all" }}>
                  {val || "—"}
                </div>
              </div>
            ))}
          </div>
        </div>

        {block.transactions?.length > 0 && (
          <div style={{ marginTop: 20 }}>
            <div className="section-title">TRANSACTIONS ({block.transactions.length})</div>
            <table className="data-table">
              <thead><tr><th>TYPE</th><th>FROM</th><th>TO</th><th style={{ textAlign: "right" }}>AMOUNT</th><th style={{ textAlign: "right" }}>FEE</th></tr></thead>
              <tbody>
                {block.transactions.map((tx, i) => (
                  <tr key={tx.id || i}>
                    <td>
                      <span className={`badge ${tx.from === null ? "badge-gold" : "badge-green"}`}>
                        {tx.from === null ? "COINBASE" : "TRANSFER"}
                      </span>
                    </td>
                    <td><span className="address-short" style={{ fontSize: 10 }}>{addrShort(tx.from) || "coinbase"}</span></td>
                    <td><span className="address-short" style={{ fontSize: 10 }}>{addrShort(tx.to)}</span></td>
                    <td style={{ textAlign: "right", color: "var(--neon-green)", fontFamily: "var(--font-display)", fontSize: 12 }}>{tx.amount}</td>
                    <td style={{ textAlign: "right", color: "var(--neon-gold)", fontSize: 11 }}>{tx.fee || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Block Search ──
function BlockSearch({ toast }) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState("index");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handle = async () => {
    if (!query.trim()) { toast("Enter a search query", "error"); return; }
    setLoading(true);
    try {
      const block = type === "index"
        ? await getBlock(Number(query.trim()))
        : await getBlockByHash(query.trim());
      setResult(block.block || block);
    } catch (e) { toast(e.message, "error"); setResult(null); }
    finally { setLoading(false); }
  };

  return (
    <div style={{ maxWidth: 700, display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="panel fade-in">
        <div className="panel-header"><span className="dot cyan" />Search Block</div>
        <div className="panel-body">
          <div style={{ display: "flex", gap: 12, marginBottom: 16 }}>
            {[["index", "By Index"], ["hash", "By Hash"]].map(([v, l]) => (
              <button key={v} onClick={() => setType(v)} style={{
                background: type === v ? "rgba(0,212,255,0.1)" : "transparent",
                border: type === v ? "1px solid rgba(0,212,255,0.3)" : "1px solid var(--border-subtle)",
                borderRadius: 2, padding: "6px 16px",
                color: type === v ? "var(--neon-cyan)" : "var(--text-muted)",
                fontFamily: "var(--font-display)", fontSize: 10, cursor: "pointer", transition: "all 0.2s"
              }}>{l}</button>
            ))}
          </div>
          <div className="form-group">
            <label className="form-label">{type === "index" ? "Block Index" : "Block Hash"}</label>
            <input
              className="form-input"
              placeholder={type === "index" ? "0, 1, 2..." : "0000abc..."}
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handle()}
            />
          </div>
          <button className="btn btn-outline w-full" onClick={handle} disabled={loading}>
            {loading ? "SEARCHING…" : "⌕ SEARCH"}
          </button>
        </div>
      </div>

      {result && <BlockDetail block={result} />}
    </div>
  );
}

// ── Address Explorer ──
function AddressExplorer({ toast }) {
  const [address, setAddress] = useState("");
  const [history, setHistory] = useState(null);
  const [loading, setLoading] = useState(false);

  const handle = async () => {
    if (!address.trim()) { toast("Enter an address", "error"); return; }
    setLoading(true);
    try {
      const data = await getHistory(address.trim());
      setHistory(data.transactions || data || []);
    } catch (e) { toast(e.message, "error"); }
    finally { setLoading(false); }
  };

  const totalReceived = history?.filter(tx => tx.to === address).reduce((s, tx) => s + tx.amount, 0) ?? 0;
  const totalSent = history?.filter(tx => tx.from === address).reduce((s, tx) => s + tx.amount, 0) ?? 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="panel fade-in">
        <div className="panel-header"><span className="dot cyan" />Address History</div>
        <div className="panel-body">
          <div className="form-group">
            <label className="form-label">Wallet Address</label>
            <input
              className="form-input"
              placeholder="RSC... or MSIG-..."
              value={address}
              onChange={e => setAddress(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handle()}
            />
          </div>
          <button className="btn btn-outline w-full" onClick={handle} disabled={loading}>
            {loading ? "TRACING…" : "⊡ TRACE ADDRESS"}
          </button>
        </div>
      </div>

      {history && (
        <>
          <div className="grid-3 fade-in">
            <div className="stat-card">
              <div className="stat-label">Total Transactions</div>
              <div className="stat-value cyan">{history.length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Total Received</div>
              <div className="stat-value">{totalReceived} RSC</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Total Sent</div>
              <div className="stat-value red">{totalSent} RSC</div>
            </div>
          </div>

          <div className="panel fade-in-delay-1">
            <div className="panel-header"><span className="dot" />Transaction History ({history.length})</div>
            {history.length === 0 ? (
              <div className="empty-state">No transactions found for this address</div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>TX ID</th>
                      <th>TYPE</th>
                      <th>FROM</th>
                      <th>TO</th>
                      <th style={{ textAlign: "right" }}>AMOUNT</th>
                      <th style={{ textAlign: "right" }}>FEE</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((tx, i) => {
                      const isSend = tx.from === address;
                      const isReceive = tx.to === address;
                      const isCoinbase = tx.from === null;
                      return (
                        <tr key={tx.id || i}>
                          <td><span className="hash-display">{tx.id?.slice(0, 12)}…</span></td>
                          <td>
                            <span className={`badge ${isCoinbase ? "badge-gold" : isSend ? "badge-red" : "badge-green"}`}>
                              {isCoinbase ? "COINBASE" : isSend ? "SENT" : "RCVD"}
                            </span>
                          </td>
                          <td><span className="address-short" style={{ fontSize: 10 }}>{addrShort(tx.from) || "coinbase"}</span></td>
                          <td><span className="address-short" style={{ fontSize: 10 }}>{addrShort(tx.to)}</span></td>
                          <td style={{ textAlign: "right", fontFamily: "var(--font-display)", fontSize: 12, color: isSend ? "var(--neon-red)" : "var(--neon-green)" }}>
                            {isSend ? "-" : "+"}{tx.amount}
                          </td>
                          <td style={{ textAlign: "right", fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--neon-gold)" }}>
                            {tx.fee || 0}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}