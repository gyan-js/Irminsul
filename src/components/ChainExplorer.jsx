import { useState, useEffect, useCallback } from 'react';
import { getBlocks,  validateChain, getHistory, getBalance } from '../utils/api';

function HashPill({ hash, color = 'var(--text-dim)' }) {
  const [copied, setCopied] = useState(false);
  if (!hash) return <span style={{ color: 'var(--text-muted)' }}>—</span>;
  return (
    <span
      style={{
        fontFamily: 'var(--mono)', fontSize: 11, color, cursor: 'pointer',
        wordBreak: 'break-all',
      }}
      title={hash}
      onClick={() => {
        navigator.clipboard.writeText(hash);
        setCopied(true);
        setTimeout(() => setCopied(false), 1200);
      }}
    >
      {copied ? <span style={{ color: 'var(--green)' }}>✓ copied</span> : (
        <>{hash.slice(0, 10)}<span style={{ opacity: 0.4 }}>…</span>{hash.slice(-6)}</>
      )}
    </span>
  );
}

function BlockRow({ block, onSelect, selected }) {
  const isSelected = selected?.index === block.index;
  return (
    <tr
      style={{ cursor: 'pointer', background: isSelected ? 'rgba(0,255,65,0.07)' : undefined }}
      onClick={() => onSelect(block)}
    >
      <td>
        <span style={{ fontFamily: 'var(--display)', fontWeight: 700, color: 'var(--green)', fontSize: 14 }}>
          #{block.index}
        </span>
      </td>
      <td><HashPill hash={block.hash} color="var(--cyan)" /></td>
      <td><HashPill hash={block.previousHash} /></td>
      <td>
        <span className="badge badge--green">{block.txCount ?? block.transactions?.length ?? 0}</span>
      </td>
      <td>
        <span style={{ fontFamily: 'var(--mono)', fontSize: 12, color: 'var(--gold)' }}>
          {block.nonce?.toLocaleString() ?? 0}
        </span>
      </td>
      <td>
        <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--text-dim)' }}>
          {'0'.repeat(block.difficulty ?? 2)}<span style={{ opacity: 0.3 }}>…</span>
        </span>
      </td>
      <td>
        <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--text-muted)' }}>
          {block.timestamp ? new Date(block.timestamp).toLocaleTimeString() : '—'}
        </span>
      </td>
    </tr>
  );
}

function BlockDetail({ block }) {
  if (!block) return (
    <div className="empty-state">
      <div className="empty-icon">⬡</div>
      <span>Click a block to inspect it</span>
    </div>
  );

  const txs = block.transactions || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Block header */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
        <div className="stat-card">
          <div className="stat-label">BLOCK INDEX</div>
          <div className="stat-value">#{block.index}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">NONCE</div>
          <div className="stat-value stat-value--gold">{(block.nonce ?? 0).toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">TRANSACTIONS</div>
          <div className="stat-value stat-value--cyan">{txs.length}</div>
        </div>
      </div>

      {/* Hashes */}
      {[
        { label: 'BLOCK HASH', value: block.hash, color: 'var(--cyan)' },
        { label: 'PREVIOUS HASH', value: block.previousHash, color: 'var(--text-dim)' },
        { label: 'MERKLE ROOT', value: block.merkleRoot, color: 'var(--green)' },
      ].map((h) => (
        <div key={h.label} style={{ border: '1px solid var(--panel-border)', padding: '10px 14px' }}>
          <div className="stat-label" style={{ marginBottom: 6 }}>{h.label}</div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: h.color, wordBreak: 'break-all' }}>
            {h.value || '—'}
          </div>
        </div>
      ))}

      {/* Miner & Difficulty */}
      <div style={{ display: 'flex', gap: 10 }}>
        <div style={{ flex: 1, border: '1px solid var(--panel-border)', padding: '10px 14px' }}>
          <div className="stat-label" style={{ marginBottom: 6 }}>MINER</div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--gold)', wordBreak: 'break-all' }}>
            {block.miner || 'GENESIS'}
          </div>
        </div>
        <div style={{ border: '1px solid var(--panel-border)', padding: '10px 14px' }}>
          <div className="stat-label" style={{ marginBottom: 6 }}>DIFFICULTY</div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--green)' }}>
            {'0'.repeat(block.difficulty ?? 2)}<span style={{ opacity: 0.3 }}>{'F'.repeat(8 - (block.difficulty ?? 2))}</span>
          </div>
        </div>
      </div>

      {/* Transactions */}
      <div>
        <div className="stat-label" style={{ marginBottom: 10 }}>TRANSACTIONS IN BLOCK</div>
        {txs.length === 0 ? (
          <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--text-muted)' }}>No transactions</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {txs.map((tx, i) => (
              <div key={tx.id || i} style={{
                border: '1px solid var(--panel-border)',
                padding: '10px 14px',
                background: 'rgba(0,255,65,0.02)',
                position: 'relative',
                overflow: 'hidden',
              }}>
                <div style={{
                  position: 'absolute', left: 0, top: 0, bottom: 0, width: 2,
                  background: !tx.from ? 'var(--gold)' : 'var(--cyan)',
                }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <span className={`badge ${!tx.from ? 'badge--gold' : 'badge--cyan'}`}>
                      {!tx.from ? 'COINBASE' : 'TRANSFER'}
                    </span>
                    <span style={{ fontFamily: 'var(--display)', fontSize: 14, fontWeight: 700, color: 'var(--gold)' }}>
                      {tx.amount} IRM
                    </span>
                    {tx.fee > 0 && (
                      <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--text-dim)' }}>+{tx.fee} fee</span>
                    )}
                  </div>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 9, color: 'var(--text-muted)' }}>
                    {tx.id?.slice(0, 12)}…
                  </span>
                </div>
                <div style={{ marginTop: 6, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--text-dim)' }}>
                    FROM: <span style={{ color: 'var(--text)' }}>{tx.from ? tx.from.slice(0, 16) + '…' : 'COINBASE'}</span>
                  </div>
                  <div style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--text-dim)' }}>
                    TO: <span style={{ color: 'var(--cyan)' }}>{tx.to ? tx.to.slice(0, 16) + '…' : '—'}</span>
                  </div>
                </div>
                {tx.data && (
                  <div style={{ marginTop: 4, fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--text-muted)' }}>
                    MEMO: {tx.data}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ChainExplorer({ notify }) {
  const [tab, setTab] = useState('blocks');
  const [blocks, setBlocks] = useState([]);
  const [selectedBlock, setSelectedBlock] = useState(null);
  const [loading, setLoading] = useState(false);
  const [validation, setValidation] = useState(null);

  // Address lookup
  const [lookupAddr, setLookupAddr] = useState('');
  const [addrBalance, setAddrBalance] = useState(null);
  const [addrHistory, setAddrHistory] = useState([]);
  const [looking, setLooking] = useState(false);

  const loadBlocks = useCallback(async () => {
    setLoading(true);
    try {
      const [b, v] = await Promise.all([getBlocks(), validateChain()]);
      const arr = Array.isArray(b) ? b : (b.blocks || []);
      setBlocks([...arr].reverse());
      setValidation(v);
    } catch (e) {
      notify('Failed to load chain: ' + e.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => { loadBlocks(); }, [loadBlocks]);

  const handleSelectBlock = async (block) => {
    try {
      const full = await getBlocks(block.index);
      setSelectedBlock(full.block || full);
    } catch {
      setSelectedBlock(block);
    }
  };

  const handleLookup = async () => {
    if (!lookupAddr.trim()) { notify('Enter an address', 'error'); return; }
    setLooking(true);
    setAddrBalance(null);
    setAddrHistory([]);
    try {
      const [bal, hist] = await Promise.all([
        getBalance(lookupAddr.trim()),
        getHistory(lookupAddr.trim()),
      ]);
      setAddrBalance(bal);
      setAddrHistory(Array.isArray(hist) ? hist : (hist.history || hist.transactions || []));
    } catch (e) {
      notify('Lookup failed: ' + e.message, 'error');
    } finally {
      setLooking(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Chain health bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '12px 18px', background: 'rgba(0,255,65,0.04)',
        border: '1px solid var(--panel-border)' }}>
        <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          <span style={{ fontFamily: 'var(--display)', fontSize: 11, letterSpacing: 2, color: 'var(--text-dim)' }}>
            CHAIN INTEGRITY
          </span>
          {validation && (
            <span className={`badge ${validation.valid ? 'badge--green' : 'badge--red'}`}>
              {validation.valid ? '✓ VALID' : `✗ ${validation.reason}`}
            </span>
          )}
          <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--text-dim)' }}>
            {blocks.length} blocks indexed
          </span>
        </div>
        <button className="btn btn--sm btn--green" onClick={loadBlocks} disabled={loading}>
          {loading ? '…' : '↺ REFRESH'}
        </button>
      </div>

      <div className="tabs">
        {[
          { id: 'blocks', label: 'BLOCK EXPLORER' },
          { id: 'address', label: 'ADDRESS LOOKUP' },
        ].map((t) => (
          <button key={t.id} className={`tab-btn ${tab === t.id ? 'tab-btn--active' : ''}`}
            onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {/* BLOCKS TAB */}
      {tab === 'blocks' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 420px', gap: 16 }}>
          {/* Block list */}
          <div className="panel">
            <div className="panel-header">
              <div className="panel-title">⬡ BLOCK LIST</div>
              <span className="badge badge--green">{blocks.length} blocks</span>
            </div>
            <div className="scroll-area" style={{ maxHeight: 560 }}>
              {loading ? (
                <div style={{ padding: 20 }} className="loading">
                  <div className="spinner" /><span>Loading chain…</span>
                </div>
              ) : blocks.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">⬡</div>
                  <span>No blocks found — mine some!</span>
                </div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>HASH</th>
                      <th>PREV HASH</th>
                      <th>TXS</th>
                      <th>NONCE</th>
                      <th>DIFF</th>
                      <th>TIME</th>
                    </tr>
                  </thead>
                  <tbody>
                    {blocks.map((b) => (
                      <BlockRow key={b.index} block={b} onSelect={handleSelectBlock} selected={selectedBlock} />
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Block detail */}
          <div className="panel">
            <div className="panel-header">
              <div className="panel-title">◎ BLOCK DETAIL</div>
              {selectedBlock && <span className="badge badge--cyan">#{selectedBlock.index}</span>}
            </div>
            <div className="scroll-area" style={{ maxHeight: 560 }}>
              <div className="panel-body">
                <BlockDetail block={selectedBlock} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ADDRESS LOOKUP TAB */}
      {tab === 'address' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', gap: 10 }}>
            <input
              className="input"
              value={lookupAddr}
              onChange={(e) => setLookupAddr(e.target.value)}
              placeholder="Enter IRM address or MSIG address..."
              style={{ flex: 1 }}
              onKeyDown={(e) => e.key === 'Enter' && handleLookup()}
            />
            <button className="btn btn--cyan" onClick={handleLookup} disabled={looking}>
              {looking ? '…' : '◎ LOOKUP'}
            </button>
          </div>

          {addrBalance && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
              {[
                { label: 'CONFIRMED BALANCE', value: addrBalance.balance ?? 0, cls: 'stat-value--gold' },
                { label: 'PENDING SPEND', value: addrBalance.pendingSpend ?? 0, cls: 'stat-value--cyan' },
                { label: 'AVAILABLE', value: addrBalance.available ?? 0, cls: '' },
              ].map((s) => (
                <div key={s.label} className="stat-card">
                  <div className="stat-label">{s.label}</div>
                  <div className={`stat-value ${s.cls}`}>{s.value}</div>
                  <div className="stat-sub">IRM</div>
                </div>
              ))}
            </div>
          )}

          {addrHistory.length > 0 && (
            <div className="panel">
              <div className="panel-header">
                <div className="panel-title">◎ TRANSACTION HISTORY</div>
                <span className="badge badge--cyan">{addrHistory.length} TXS</span>
              </div>
              <div className="scroll-area" style={{ maxHeight: 400 }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>BLOCK</th>
                      <th>TYPE</th>
                      <th>FROM</th>
                      <th>TO</th>
                      <th>AMOUNT</th>
                      <th>FEE</th>
                      <th>TIME</th>
                    </tr>
                  </thead>
                  <tbody>
                    {addrHistory.map((tx) => {
                      const isCoinbase = !tx.from;
                      const isIn = tx.to === lookupAddr.trim();
                      return (
                        <tr key={tx.id}>
                          <td><span className="badge badge--green">#{tx.block ?? '?'}</span></td>
                          <td>
                            <span className={`badge ${isCoinbase ? 'badge--gold' : isIn ? 'badge--green' : 'badge--cyan'}`}>
                              {isCoinbase ? 'COINBASE' : isIn ? 'IN' : 'OUT'}
                            </span>
                          </td>
                          <td>
                            <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--text-dim)' }}>
                              {tx.from ? tx.from.slice(0, 12) + '…' : 'COINBASE'}
                            </span>
                          </td>
                          <td>
                            <span style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--cyan)' }}>
                              {tx.to ? tx.to.slice(0, 12) + '…' : '—'}
                            </span>
                          </td>
                          <td>
                            <span style={{ color: isIn ? 'var(--green)' : 'var(--gold)', fontFamily: 'var(--display)', fontSize: 13, fontWeight: 700 }}>
                              {isIn ? '+' : '-'}{tx.amount}
                            </span>
                          </td>
                          <td style={{ color: 'var(--text-dim)', fontFamily: 'var(--mono)', fontSize: 11 }}>{tx.fee ?? 0}</td>
                          <td style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--text-muted)' }}>
                            {tx.timestamp ? new Date(tx.timestamp).toLocaleTimeString() : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {addrBalance && addrHistory.length === 0 && (
            <div className="empty-state">
              <div className="empty-icon">◎</div>
              <span>No transactions found for this address</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}