import { useState, useEffect, useRef } from "react";
import { mineBlock, getStats, getMempool } from "../api";
import { useToast } from "../context/ToastContext";

export default function MiningView() {
  const toast = useToast();
  const [address, setAddress] = useState("");
  const [mining, setMining] = useState(false);
  const [result, setResult] = useState(null);
  const [stats, setStats] = useState(null);
  const [mempool, setMempool] = useState([]);
  const [log, setLog] = useState([]);
  const logRef = useRef(null);
  const animRef = useRef(null);
  const hashCountRef = useRef(0);
  const [displayHash, setDisplayHash] = useState("");
  const [hashRate, setHashRate] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const startTimeRef = useRef(null);

  const addLog = (msg, type = "info") => {
    const ts = new Date().toLocaleTimeString("en-US", { hour12: false });
    setLog(prev => [...prev.slice(-80), { msg, type, ts }]);
  };

  useEffect(() => {
    const fetch = async () => {
      try {
        const [s, m] = await Promise.all([getStats(), getMempool()]);
        setStats(s);
        setMempool(m.transactions || m || []);
      } catch {}
    };
    fetch();
    const iv = setInterval(fetch, 8000);
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [log]);

  // Hash animation during mining
  useEffect(() => {
    if (!mining) {
      cancelAnimationFrame(animRef.current);
      return;
    }
    const HEX = "0123456789abcdef";
    let frame = 0;
    const animate = () => {
      frame++;
      hashCountRef.current++;
      const hash = Array.from({ length: 64 }, () => HEX[Math.floor(Math.random() * 16)]).join("");
      setDisplayHash(hash);
      if (frame % 30 === 0 && startTimeRef.current) {
        const elapsed = (Date.now() - startTimeRef.current) / 1000;
        setElapsed(Math.floor(elapsed));
        setHashRate(Math.floor(hashCountRef.current / elapsed));
      }
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animRef.current);
  }, [mining]);

  const handleMine = async () => {
    if (!address.trim()) { toast("Enter a miner address", "error"); return; }
    setMining(true);
    setResult(null);
    hashCountRef.current = 0;
    startTimeRef.current = Date.now();
    setElapsed(0);
    setHashRate(0);
    addLog("⛏ Initiating Proof-of-Work...", "info");
    addLog(`→ Miner: ${address.trim().slice(0, 16)}...`, "info");
    addLog(`→ Difficulty: ${stats?.difficulty ?? "?"} leading zeros required`, "info");
    addLog(`→ Mempool transactions: ${mempool.length}`, "info");
    addLog("→ Building block header...", "info");
    addLog("→ Computing Merkle root...", "info");
    addLog("→ Starting nonce search...", "info");

    try {
      const data = await mineBlock(address.trim());
      const dur = ((Date.now() - startTimeRef.current) / 1000).toFixed(2);
      setResult(data);
      addLog(`✓ Block #${data.block?.index} mined after ${dur}s!`, "success");
      addLog(`✓ Hash: ${data.block?.hash?.slice(0, 32)}...`, "success");
      addLog(`✓ Nonce: ${data.block?.nonce}`, "success");
      addLog(`✓ Transactions included: ${data.block?.transactions?.length}`, "success");
      addLog(`✓ Reward: ${data.updatedStats?.blockReward || "—"} RSC`, "success");
      setStats(data.updatedStats || stats);
      toast(`Block #${data.block?.index} mined!`, "success");
    } catch (e) {
      addLog(`✗ Mining failed: ${e.message}`, "error");
      toast(e.message, "error");
    } finally {
      setMining(false);
      setDisplayHash("");
    }
  };

  const difficulty = stats?.difficulty ?? 2;
  const zeros = "0".repeat(difficulty);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <div className="fade-in">
        <div style={{ fontFamily: "var(--font-display)", fontSize: 22, fontWeight: 900, color: "var(--text-primary)", letterSpacing: "0.08em" }}>
          PROOF-OF-WORK <span style={{ color: "var(--neon-gold)" }}>MINER</span>
        </div>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--text-muted)", marginTop: 4 }}>
          MINE BLOCKS · EARN RSC REWARDS · CONFIRM TRANSACTIONS
        </div>
      </div>

      {/* Stats row */}
      <div className="grid-4 fade-in-delay-1">
        <div className="stat-card">
          <div className="stat-label">Current Difficulty</div>
          <div className="stat-value gold">{difficulty}</div>
          <div className="stat-sub">leading zeros required</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Block Reward</div>
          <div className="stat-value">{stats?.blockReward ?? "—"}</div>
          <div className="stat-sub">RSC + fees</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending Txns</div>
          <div className="stat-value red">{mempool.length}</div>
          <div className="stat-sub">in mempool</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Next Halving</div>
          <div className="stat-value cyan">{stats?.nextHalvingBlock ?? "—"}</div>
          <div className="stat-sub">block number</div>
        </div>
      </div>

      <div className="grid-2 fade-in-delay-2" style={{ alignItems: "start" }}>
        {/* Mining console */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="panel">
            <div className="panel-header"><span className="dot gold" />Mining Control</div>
            <div className="panel-body">
              <div className="form-group">
                <label className="form-label">Miner Address (receives block reward)</label>
                <input
                  className="form-input"
                  placeholder="RSC..."
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  disabled={mining}
                />
              </div>

              {/* Difficulty visualization */}
              <div style={{ marginBottom: 16 }}>
                <div className="stat-label" style={{ marginBottom: 8 }}>REQUIRED HASH PREFIX</div>
                <div style={{
                  fontFamily: "var(--font-mono)", fontSize: 13,
                  background: "var(--bg-deep)", padding: "10px 14px",
                  borderRadius: 3, border: "1px solid var(--border-subtle)",
                  letterSpacing: "0.06em"
                }}>
                  <span style={{ color: "var(--neon-green)" }}>{zeros}</span>
                  <span style={{ color: "var(--text-muted)" }}>{"x".repeat(Math.max(0, 64 - difficulty))}</span>
                </div>
              </div>

              <button
                className={`btn ${mining ? "btn-red" : "btn-gold"} w-full`}
                onClick={handleMine}
                disabled={mining}
                style={{ padding: "14px", fontSize: 13, letterSpacing: "0.15em" }}
              >
                {mining ? (
                  <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ animation: "spin 0.5s linear infinite", display: "inline-block" }}>⛏</span>
                    MINING... ({elapsed}s)
                  </span>
                ) : "⛏ MINE BLOCK"}
              </button>
            </div>
          </div>

          {/* Live hash display */}
          {mining && (
            <div className="panel">
              <div className="panel-header"><span className="dot red" />Live Hash Search</div>
              <div className="panel-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "flex", gap: 20 }}>
                  <div>
                    <div className="stat-label">SIM HASH RATE</div>
                    <div style={{ fontFamily: "var(--font-display)", fontSize: 16, color: "var(--neon-gold)", fontWeight: 700 }}>{hashRate.toLocaleString()} <span style={{ fontSize: 10 }}>H/s</span></div>
                  </div>
                  <div>
                    <div className="stat-label">ELAPSED</div>
                    <div style={{ fontFamily: "var(--font-display)", fontSize: 16, color: "var(--neon-cyan)", fontWeight: 700 }}>{elapsed}s</div>
                  </div>
                </div>
                {/* Animated hash */}
                <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, wordBreak: "break-all", lineHeight: 1.8 }}>
                  <span style={{ color: "var(--neon-green)" }}>{displayHash.slice(0, difficulty)}</span>
                  <span style={{ color: "var(--text-muted)", opacity: 0.6 }}>{displayHash.slice(difficulty)}</span>
                </div>
                {/* Pulsing bar */}
                <div style={{ height: 2, background: "var(--border-subtle)", borderRadius: 2, overflow: "hidden" }}>
                  <div style={{
                    height: "100%",
                    background: "var(--neon-gold)",
                    boxShadow: "var(--glow-gold)",
                    animation: "mining-bar 1.2s ease-in-out infinite",
                    borderRadius: 2,
                  }} />
                </div>
                <style>{`
                  @keyframes mining-bar {
                    0% { width: 0%; margin-left: 0; }
                    50% { width: 100%; margin-left: 0; }
                    100% { width: 0%; margin-left: 100%; }
                  }
                `}</style>
              </div>
            </div>
          )}

          {/* Last mined block */}
          {result && (
            <div className="panel">
              <div className="panel-header"><span className="dot" />Block Mined</div>
              <div className="panel-body" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
                  <div className="stat-card" style={{ flex: 1, minWidth: 100 }}>
                    <div className="stat-label">Block #</div>
                    <div className="stat-value">#{result.block?.index}</div>
                  </div>
                  <div className="stat-card" style={{ flex: 1, minWidth: 100 }}>
                    <div className="stat-label">Nonce</div>
                    <div className="stat-value gold" style={{ fontSize: 16 }}>{result.block?.nonce}</div>
                  </div>
                  <div className="stat-card" style={{ flex: 1, minWidth: 100 }}>
                    <div className="stat-label">TXns</div>
                    <div className="stat-value cyan">{result.block?.transactions?.length}</div>
                  </div>
                </div>
                <div>
                  <div className="stat-label" style={{ marginBottom: 6 }}>BLOCK HASH</div>
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, wordBreak: "break-all" }}>
                    <span style={{ color: "var(--neon-green)" }}>{result.block?.hash?.slice(0, difficulty)}</span>
                    <span style={{ color: "var(--text-secondary)" }}>{result.block?.hash?.slice(difficulty)}</span>
                  </div>
                </div>
                <div>
                  <div className="stat-label" style={{ marginBottom: 6 }}>MERKLE ROOT</div>
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, color: "var(--text-muted)", wordBreak: "break-all" }}>
                    {result.block?.merkleRoot}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Mining log */}
        <div className="panel" style={{ height: "100%", minHeight: 400 }}>
          <div className="panel-header">
            <span className="dot red" />
            Mining Log
            <button
              className="copy-btn"
              style={{ marginLeft: "auto" }}
              onClick={() => setLog([])}
            >⎙ CLEAR</button>
          </div>
          <div
            ref={logRef}
            style={{ padding: 16, maxHeight: 520, overflowY: "auto", display: "flex", flexDirection: "column", gap: 3 }}
          >
            {log.length === 0 ? (
              <div className="empty-state">
                <span>Waiting for mining activity...</span>
              </div>
            ) : (
              log.map((entry, i) => (
                <div key={i} style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: 11,
                  color: entry.type === "success" ? "var(--neon-green)" : entry.type === "error" ? "var(--neon-red)" : "var(--text-secondary)",
                  display: "flex",
                  gap: 10,
                  lineHeight: 1.6,
                }}>
                  <span style={{ color: "var(--text-muted)", flexShrink: 0 }}>{entry.ts}</span>
                  <span>{entry.msg}</span>
                </div>
              ))
            )}
            {mining && (
              <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 4 }}>
                <div style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--neon-gold)", animation: "pulse-dot 0.8s ease-in-out infinite" }} />
                <span style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--neon-gold)" }}>searching for valid hash...</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}