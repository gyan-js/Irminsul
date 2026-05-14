import { useState, useEffect, useRef, useCallback } from 'react';
import { mineBlock, getStats, getWallet } from '../api';

const CHARS = '0123456789ABCDEF';
const randHex = (len = 64) => Array.from({ length: len }, () => CHARS[Math.floor(Math.random() * 16)]).join('');
const randNum = (max) => Math.floor(Math.random() * max);

export default function MiningTerminal({ notify }) {
  const [lines, setLines] = useState([]);
  const [mining, setMining] = useState(false);
  const [minerAddress, setMinerAddress] = useState('');
  const [stats, setStats] = useState(null);
  const [lastBlock, setLastBlock] = useState(null);
  const [hashRate, setHashRate] = useState(0);
  const [totalMined, setTotalMined] = useState(0);
  const termRef = useRef(null);
  const animRef = useRef(null);
  const nonceRef = useRef(0);

  const scrollToBottom = () => {
    if (termRef.current) {
      termRef.current.scrollTop = termRef.current.scrollHeight;
    }
  };

  const addLine = useCallback((text, type = '') => {
    setLines((prev) => [...prev.slice(-120), { text, type, id: Date.now() + Math.random() }]);
  }, []);

  useEffect(() => { scrollToBottom(); }, [lines]);

  useEffect(() => {
    getStats().then(setStats).catch(() => {});
  }, []);

  const startMiningAnimation = useCallback(() => {
    if (animRef.current) clearInterval(animRef.current);
    nonceRef.current = 0;
    let tick = 0;

    animRef.current = setInterval(() => {
      nonceRef.current += randNum(800) + 200;
      const hash = randHex(64);
      tick++;

      if (tick % 3 === 0) {
        addLine(`nonce: ${nonceRef.current.toLocaleString().padEnd(12)} hash: ${hash}`, 'terminal-line--dim');
      }
      if (tick % 7 === 0) {
        const leading = Math.floor(Math.random() * 2);
        const display = '0'.repeat(leading) + hash.slice(leading);
        addLine(`  ↳ checking: ${display}`, 'terminal-line--comment');
      }

      setHashRate(Math.floor(nonceRef.current / ((tick * 0.05) + 0.1)));
    }, 60);
  }, [addLine]);

  const stopAnimation = () => {
    if (animRef.current) {
      clearInterval(animRef.current);
      animRef.current = null;
    }
  };

  const handleMine = async () => {
    if (!minerAddress.trim()) {
      notify('Enter a miner wallet address', 'error');
      return;
    }

    setMining(true);
    addLine('');
    addLine('══════════════════════════════════════════════════════', 'terminal-line--dim');
    addLine(`INITIATING PROOF-OF-WORK MINING SEQUENCE`, 'terminal-line--cyan');
    addLine(`Miner: ${minerAddress}`, 'terminal-line--dim');
    addLine(`Difficulty: ${stats?.difficulty ?? '?'} leading zeros`, 'terminal-line--dim');
    addLine(`Target block: #${(stats?.height ?? 0) + 1}`, 'terminal-line--dim');
    addLine('──────────────────────────────────────────────────────', 'terminal-line--comment');
    addLine('Starting hash computation loop...');
    addLine('');

    startMiningAnimation();

    try {
      const result = await mineBlock(minerAddress);
      stopAnimation();

      const block = result.block || result;
      const chainStats = result.stats || stats;

      addLine('');
      addLine('██████████████████████████████████████████████████████', 'terminal-line--gold');
      addLine('  ✓  VALID HASH FOUND — BLOCK MINED!', 'terminal-line--gold');
      addLine('██████████████████████████████████████████████████████', 'terminal-line--gold');
      addLine('');
      addLine(`  Block Index   : #${block.index ?? '?'}`, 'terminal-line--cyan');
      addLine(`  Hash          : ${block.hash ?? '?'}`, 'terminal-line--cyan');
      addLine(`  Prev Hash     : ${block.previousHash?.slice(0, 32) ?? '?'}...`);
      addLine(`  Merkle Root   : ${block.merkleRoot?.slice(0, 32) ?? '?'}...`);
      addLine(`  Nonce         : ${(block.nonce ?? nonceRef.current).toLocaleString()}`, 'terminal-line--gold');
      addLine(`  Difficulty    : ${'0'.repeat(block.difficulty ?? 2)}... (${block.difficulty ?? 2} zeros)`, 'terminal-line--gold');
      addLine(`  Transactions  : ${block.txCount ?? block.transactions?.length ?? 0} (incl. coinbase)`, 'terminal-line--cyan');
      addLine(`  Timestamp     : ${block.timestamp ?? new Date().toISOString()}`);
      addLine('');
      addLine(`  New Chain Height : #${chainStats?.height ?? '?'}`, 'terminal-line--cyan');
      addLine(`  Next Reward      : ${chainStats?.blockRewardNow ?? '?'} IRM`, 'terminal-line--gold');
      addLine(`  Next Halving In  : ${chainStats?.nextHalvingIn ?? '?'} blocks`);
      addLine('');
      addLine('── BLOCK APPENDED TO CHAIN ──', 'terminal-line--dim');
      addLine('');

      setLastBlock(block);
      setStats(chainStats);
      setTotalMined((p) => p + 1);
      notify(`Block #${block.index ?? '?'} mined! Nonce: ${(block.nonce ?? nonceRef.current).toLocaleString()}`, 'success');
    } catch (e) {
      stopAnimation();
      addLine('');
      addLine(`  ✗ MINING FAILED: ${e.message}`, 'terminal-line--red');
      addLine('');
      notify('Mining failed: ' + e.message, 'error');
    } finally {
      setMining(false);
    }
  };

  const clearTerminal = () => {
    setLines([{ text: '> Terminal cleared. Ready.', type: 'terminal-line--dim', id: Date.now() }]);
  };

  // Animated scanning hash display
  const [scanHash, setScanHash] = useState(randHex());
  useEffect(() => {
    if (!mining) return;
    const t = setInterval(() => setScanHash(randHex()), 80);
    return () => clearInterval(t);
  }, [mining]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header controls */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 240px', gap: 16 }}>
        {/* Miner config */}
        <div className="panel fade-up">
          <div className="panel-header">
            <div className="panel-title"><span className="panel-title-icon">⬡</span>MINING CONTROL</div>
            {mining && (
              <div className="loading">
                <div className="spinner" />
                <span>HASHING...</span>
              </div>
            )}
          </div>
          <div className="panel-body">
            <div className="input-group" style={{ marginBottom: 0 }}>
              <label className="input-label">MINER ADDRESS (IRM...)</label>
              <div style={{ display: 'flex', gap: 10 }}>
                <input
                  className="input"
                  value={minerAddress}
                  onChange={(e) => setMinerAddress(e.target.value)}
                  placeholder="IRMxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                  disabled={mining}
                  style={{ flex: 1 }}
                />
                <button
                  className="btn btn--gold btn--lg"
                  onClick={handleMine}
                  disabled={mining || !minerAddress.trim()}
                  style={{ whiteSpace: 'nowrap' }}
                >
                  {mining ? '⬡ MINING…' : '⬡ MINE BLOCK'}
                </button>
                <button
                  className="btn btn--sm"
                  style={{ borderColor: 'var(--text-muted)', color: 'var(--text-dim)' }}
                  onClick={clearTerminal}
                  disabled={mining}
                >
                  CLR
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Stats column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="stat-card">
            <div className="stat-label">THIS SESSION</div>
            <div className="stat-value stat-value--gold">{totalMined}</div>
            <div className="stat-sub">blocks mined</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">CHAIN HEIGHT</div>
            <div className="stat-value">{stats?.height ?? '—'}</div>
            <div className="stat-sub">current tip</div>
          </div>
        </div>
      </div>

      {/* Scanning hash display */}
      {mining && (
        <div className="panel fade-up" style={{ padding: '14px 18px' }}>
          <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--text-dim)', letterSpacing: 2, marginBottom: 8 }}>
            LIVE HASH COMPUTATION
          </div>
          <div style={{
            fontFamily: 'var(--mono)', fontSize: 13,
            wordBreak: 'break-all', lineHeight: 1.6,
            color: 'var(--green)', textShadow: 'var(--glow)',
          }}>
            {scanHash.split('').map((c, i) => (
              <span key={i} style={{ color: i < (stats?.difficulty ?? 2) ? 'var(--gold)' : 'var(--green)' }}>{c}</span>
            ))}
          </div>
          <div style={{ marginTop: 8, display: 'flex', gap: 24 }}>
            <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--text-dim)' }}>
              NONCES TRIED: <span className="glow-cyan">{nonceRef.current.toLocaleString()}</span>
            </span>
          </div>
        </div>
      )}

      {/* Terminal */}
      <div className="panel fade-up fade-up--d2">
        <div className="panel-header">
          <div className="panel-title">
            <span style={{ color: 'var(--red)' }}>●</span>
            <span style={{ color: 'var(--gold)', marginLeft: 4 }}>●</span>
            <span style={{ color: 'var(--green)', marginLeft: 4 }}>●</span>
            <span style={{ marginLeft: 12 }}>IRMINSUL MINING TERMINAL</span>
          </div>
          <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--text-muted)' }}>
            irm@node:~$
          </span>
        </div>
        <div ref={termRef} className="terminal">
          {lines.length === 0 ? (
            <div className="terminal-line terminal-line--dim">
              {'> '}IRMINSUL Mining Node v1.0 — IRM Blockchain Simulation{'\n'}
              {'> '}Enter a wallet address above and press MINE BLOCK to begin.{'\n'}
              {'> '}
              <span className="terminal-cursor" />
            </div>
          ) : (
            <>
              {lines.map((l) => (
                <div key={l.id} className={`terminal-line ${l.type}`}>
                  {l.text}
                </div>
              ))}
              {!mining && <div className="terminal-line terminal-line--dim">{'> '}<span className="terminal-cursor" /></div>}
            </>
          )}
        </div>
      </div>

      {/* Last mined block detail */}
      {lastBlock && (
        <div className="panel fade-up">
          <div className="panel-header">
            <div className="panel-title"><span className="panel-title-icon">◈</span>LAST MINED BLOCK — #{lastBlock.index}</div>
            <span className="badge badge--gold">CONFIRMED</span>
          </div>
          <div className="panel-body">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
              {[
                { label: 'BLOCK HASH', value: lastBlock.hash, full: true },
                { label: 'MERKLE ROOT', value: lastBlock.merkleRoot, full: true },
                { label: 'NONCE', value: (lastBlock.nonce ?? 0).toLocaleString() },
                { label: 'DIFFICULTY', value: lastBlock.difficulty },
                { label: 'TRANSACTIONS', value: lastBlock.txCount ?? lastBlock.transactions?.length ?? 0 },
                { label: 'TIMESTAMP', value: lastBlock.timestamp },
              ].map((item) => (
                <div key={item.label} style={{ gridColumn: item.full ? 'span 3' : 'span 1' }}>
                  <div className="stat-label">{item.label}</div>
                  <div style={{
                    fontFamily: 'var(--mono)',
                    fontSize: item.full ? 11 : 14,
                    color: item.full ? 'var(--cyan)' : 'var(--green)',
                    wordBreak: 'break-all',
                    marginTop: 4,
                    textShadow: item.full ? 'var(--glow-cyan)' : 'var(--glow)',
                  }}>
                    {String(item.value ?? '—')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}