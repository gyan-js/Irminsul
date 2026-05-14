import { useState } from "react";
import { buildTransaction, submitTransaction, verifyTransaction, buildMultiSigTransaction } from "../api";
import { useToast } from "../hooks/useApp";
import CopyButton from "../components/Copybutton";

export default function TransactionsView() {
  const toast = useToast();
  const [tab, setTab] = useState("build");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div className="fade-in">
        <div style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 900, color: "var(--text-primary)", letterSpacing: "0.08em" }}>
          TRANSACTION <span style={{ color: "var(--neon-green)" }}>CONSOLE</span>
        </div>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>
          BUILD · SIGN · SUBMIT · VERIFY
        </div>
      </div>

      <div style={{ display: "flex", gap: 4, background: "var(--bg-panel)", padding: 4, borderRadius: 3, border: "1px solid var(--border-subtle)", width: "fit-content" }}>
        {[["build", "⇄ Build & Sign"], ["submit", "↑ Submit"], ["verify", "✓ Verify"], ["multisig", "⊛ MultiSig"]].map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} style={{
            background: tab === id ? "rgba(0,255,136,0.12)" : "transparent",
            border: tab === id ? "1px solid var(--border-dim)" : "1px solid transparent",
            borderRadius: 2, padding: "7px 18px",
            color: tab === id ? "var(--neon-green)" : "var(--text-muted)",
            fontFamily: "var(--font-display)", fontSize: 10, fontWeight: 700,
            letterSpacing: "0.1em", cursor: "pointer", transition: "all 0.2s",
          }}>{label}</button>
        ))}
      </div>

      {tab === "build" && <BuildTx toast={toast} />}
      {tab === "submit" && <SubmitTx toast={toast} />}
      {tab === "verify" && <VerifyTx toast={toast} />}
      {tab === "multisig" && <MultiSigTx toast={toast} />}
    </div>
  );
}

// ── Build & Sign ──
function BuildTx({ toast }) {
  const [form, setForm] = useState({ from: "", to: "", amount: "", fee: "0", data: "" });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const handle = async () => {
    if (!form.from || !form.to || !form.amount) { toast("Fill in From, To, and Amount", "error"); return; }
    setLoading(true);
    try {
      const tx = await buildTransaction(form.from.trim(), form.to.trim(), Number(form.amount), Number(form.fee), form.data || undefined);
      setResult(tx);
      toast("Transaction built and signed!", "success");
    } catch (e) { toast(e.message, "error"); }
    finally { setLoading(false); }
  };

  const handleSubmit = async () => {
    if (!result) return;
    try {
      await submitTransaction(result.transaction || result);
      toast("Transaction submitted to mempool!", "success");
    } catch (e) { toast(e.message, "error"); }
  };

  return (
    <div className="grid-2" style={{ alignItems: "start" }}>
      <div className="panel fade-in">
        <div className="panel-header"><span className="dot" />Build Transaction</div>
        <div className="panel-body">
          <div className="form-group">
            <label className="form-label">From Address (must exist in state)</label>
            <input className="form-input" placeholder="RSC..." value={form.from} onChange={set("from")} />
          </div>
          <div className="form-group">
            <label className="form-label">To Address</label>
            <input className="form-input" placeholder="RSC..." value={form.to} onChange={set("to")} />
          </div>
          <div className="grid-2" style={{ gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Amount (RSC)</label>
              <input className="form-input" type="number" min="0" step="0.01" placeholder="10" value={form.amount} onChange={set("amount")} />
            </div>
            <div className="form-group">
              <label className="form-label">Fee (RSC)</label>
              <input className="form-input" type="number" min="0" step="0.01" placeholder="0" value={form.fee} onChange={set("fee")} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Memo / Data (optional)</label>
            <input className="form-input" placeholder="optional metadata" value={form.data} onChange={set("data")} />
          </div>
          <button className="btn btn-primary w-full" onClick={handle} disabled={loading}>
            {loading ? "SIGNING…" : "⇄ BUILD & SIGN TRANSACTION"}
          </button>
        </div>
      </div>

      <div className="panel fade-in-delay-1">
        <div className="panel-header"><span className="dot cyan" />Signed Transaction Output</div>
        <div className="panel-body">
          {!result ? (
            <div className="empty-state">
              <span style={{ fontSize: 32 }}>⇄</span>
              <span>Build a transaction to see the signed output</span>
            </div>
          ) : (
            <>
              <TxCard tx={result.transaction || result} />
              <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
                <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleSubmit}>
                  ↑ SUBMIT TO MEMPOOL
                </button>
                <CopyButton text={JSON.stringify(result.transaction || result, null, 2)} label="JSON" />
              </div>
              <div style={{ marginTop: 16 }}>
                <div className="section-title">RAW JSON</div>
                <div className="code-block">{JSON.stringify(result.transaction || result, null, 2)}</div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Submit ──
function SubmitTx({ toast }) {
  const [json, setJson] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handle = async () => {
    let tx;
    try { tx = JSON.parse(json); } catch { toast("Invalid JSON", "error"); return; }
    setLoading(true);
    try {
      const res = await submitTransaction(tx);
      setResult(res);
      toast("Transaction submitted!", "success");
    } catch (e) { toast(e.message, "error"); }
    finally { setLoading(false); }
  };

  return (
    <div style={{ maxWidth: 700 }}>
      <div className="panel fade-in">
        <div className="panel-header"><span className="dot" />Submit Transaction to Mempool</div>
        <div className="panel-body">
          <div className="form-group">
            <label className="form-label">Signed Transaction JSON</label>
            <textarea
              className="form-textarea"
              style={{ minHeight: 160, fontFamily: "var(--font-mono)", fontSize: 11 }}
              placeholder={'{\n  "id": "...",\n  "from": "RSC...",\n  "to": "RSC...",\n  "amount": 10,\n  "signature": "..."\n}'}
              value={json}
              onChange={e => setJson(e.target.value)}
            />
          </div>
          <button className="btn btn-primary w-full" onClick={handle} disabled={loading}>
            {loading ? "SUBMITTING…" : "↑ SUBMIT TRANSACTION"}
          </button>
          {result && (
            <div style={{ marginTop: 16 }}>
              <div className="section-title">RESULT</div>
              <div className="code-block">{JSON.stringify(result, null, 2)}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Verify ──
function VerifyTx({ toast }) {
  const [json, setJson] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handle = async () => {
    let tx;
    try { tx = JSON.parse(json); } catch { toast("Invalid JSON", "error"); return; }
    setLoading(true);
    try {
      const res = await verifyTransaction(tx);
      setResult(res);
      toast(res.valid ? "Signature valid ✓" : "Signature INVALID ✗", res.valid ? "success" : "error");
    } catch (e) { toast(e.message, "error"); }
    finally { setLoading(false); }
  };

  return (
    <div style={{ maxWidth: 700 }}>
      <div className="panel fade-in">
        <div className="panel-header"><span className="dot gold" />Verify Transaction Signature</div>
        <div className="panel-body">
          <div className="form-group">
            <label className="form-label">Transaction JSON</label>
            <textarea
              className="form-textarea"
              style={{ minHeight: 160, fontFamily: "var(--font-mono)", fontSize: 11 }}
              placeholder="Paste signed transaction JSON…"
              value={json}
              onChange={e => setJson(e.target.value)}
            />
          </div>
          <button className="btn btn-gold w-full" onClick={handle} disabled={loading}>
            {loading ? "VERIFYING…" : "✓ VERIFY SIGNATURE"}
          </button>
          {result && (
            <div style={{ marginTop: 20, display: "flex", alignItems: "center", gap: 16 }}>
              <div style={{
                width: 64, height: 64, borderRadius: "50%",
                display: "flex", alignItems: "center", justifyContent: "center",
                background: result.valid ? "rgba(0,255,136,0.1)" : "rgba(255,51,102,0.1)",
                border: `2px solid ${result.valid ? "var(--neon-green)" : "var(--neon-red)"}`,
                fontSize: 28,
                boxShadow: result.valid ? "var(--glow-green)" : "0 0 20px rgba(255,51,102,0.4)",
              }}>
                {result.valid ? "✓" : "✗"}
              </div>
              <div>
                <div style={{ fontFamily: "var(--font-display)", fontSize: 16, color: result.valid ? "var(--neon-green)" : "var(--neon-red)", fontWeight: 700 }}>
                  {result.valid ? "SIGNATURE VALID" : "SIGNATURE INVALID"}
                </div>
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>
                  {result.message || ""}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── MultiSig Tx ──
function MultiSigTx({ toast }) {
  const [form, setForm] = useState({ from: "", to: "", amount: "", fee: "0" });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const handle = async () => {
    if (!form.from || !form.to || !form.amount) { toast("Fill in all fields", "error"); return; }
    setLoading(true);
    try {
      const tx = await buildMultiSigTransaction(form.from.trim(), form.to.trim(), Number(form.amount), Number(form.fee));
      setResult(tx);
      toast("MultiSig transaction built!", "success");
    } catch (e) { toast(e.message, "error"); }
    finally { setLoading(false); }
  };

  const handleSubmit = async () => {
    if (!result) return;
    try {
      await submitTransaction(result.transaction || result);
      toast("MultiSig transaction submitted!", "success");
    } catch (e) { toast(e.message, "error"); }
  };

  return (
    <div className="grid-2" style={{ alignItems: "start" }}>
      <div className="panel fade-in">
        <div className="panel-header"><span className="dot cyan" />Build MultiSig Transaction</div>
        <div className="panel-body">
          <div className="form-group">
            <label className="form-label">From (MultiSig Address: MSIG-...)</label>
            <input className="form-input" placeholder="MSIG-..." value={form.from} onChange={set("from")} />
          </div>
          <div className="form-group">
            <label className="form-label">To Address</label>
            <input className="form-input" placeholder="RSC..." value={form.to} onChange={set("to")} />
          </div>
          <div className="grid-2" style={{ gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Amount (RSC)</label>
              <input className="form-input" type="number" placeholder="10" value={form.amount} onChange={set("amount")} />
            </div>
            <div className="form-group">
              <label className="form-label">Fee (RSC)</label>
              <input className="form-input" type="number" placeholder="0" value={form.fee} onChange={set("fee")} />
            </div>
          </div>
          <button className="btn btn-primary w-full" onClick={handle} disabled={loading}>
            {loading ? "BUILDING…" : "⊛ BUILD MULTISIG TX"}
          </button>
        </div>
      </div>

      <div className="panel fade-in-delay-1">
        <div className="panel-header"><span className="dot cyan" />MultiSig Output</div>
        <div className="panel-body">
          {!result ? (
            <div className="empty-state"><span style={{ fontSize: 32 }}>⊛</span><span>Build a MultiSig transaction to see output</span></div>
          ) : (
            <>
              <TxCard tx={result.transaction || result} />
              <button className="btn btn-primary w-full mt-4" onClick={handleSubmit}>↑ SUBMIT TO MEMPOOL</button>
              <div style={{ marginTop: 16 }}>
                <div className="section-title">RAW JSON</div>
                <div className="code-block">{JSON.stringify(result.transaction || result, null, 2)}</div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Tx Card ──
function TxCard({ tx }) {
  if (!tx) return null;
  const short = (s) => s ? (s.length > 16 ? s.slice(0, 8) + "…" + s.slice(-6) : s) : "—";
  return (
    <div style={{ background: "var(--bg-deep)", border: "1px solid var(--border-subtle)", borderRadius: 3, padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div className="stat-label">TRANSACTION ID</div>
        <CopyButton text={tx.id || ""} />
      </div>
      <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--neon-cyan)", wordBreak: "break-all" }}>{tx.id}</div>
      <hr className="sep" />
      <div style={{ display: "flex", gap: 16 }}>
        <div style={{ flex: 1 }}>
          <div className="stat-label">FROM</div>
          <div className="address-short" style={{ fontSize: 11, marginTop: 4 }}>{tx.from ? short(tx.from) : <span style={{ color: "var(--neon-gold)" }}>COINBASE</span>}</div>
        </div>
        <div style={{ color: "var(--neon-green)", fontSize: 18, alignSelf: "center" }}>→</div>
        <div style={{ flex: 1 }}>
          <div className="stat-label">TO</div>
          <div className="address-short" style={{ fontSize: 11, marginTop: 4 }}>{short(tx.to)}</div>
        </div>
      </div>
      <div style={{ display: "flex", gap: 20 }}>
        <div>
          <div className="stat-label">AMOUNT</div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 20, color: "var(--neon-green)", fontWeight: 700 }}>{tx.amount} <span style={{ fontSize: 11, color: "var(--text-secondary)" }}>RSC</span></div>
        </div>
        <div>
          <div className="stat-label">FEE</div>
          <div style={{ fontFamily: "var(--font-display)", fontSize: 20, color: "var(--neon-gold)", fontWeight: 700 }}>{tx.fee || 0} <span style={{ fontSize: 11, color: "var(--text-secondary)" }}>RSC</span></div>
        </div>
        <div style={{ marginLeft: "auto" }}>
          <div className="stat-label">SIGNED</div>
          <span className={`badge ${tx.signature ? "badge-green" : "badge-red"}`}>{tx.signature ? "YES" : "NO"}</span>
        </div>
      </div>
    </div>
  );
}