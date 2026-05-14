import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { api } from '../utils/api';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [wallets, setWallets] = useState([]);
  const [stats, setStats] = useState(null);
  const [blocks, setBlocks] = useState([]);
  const [mempool, setMempool] = useState([]);
  const [activeWallet, setActiveWallet] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [miningLog, setMiningLog] = useState([]);

  const notify = useCallback((msg, type = 'success') => {
    const id = Date.now();
    setNotifications(n => [...n, { id, msg, type }]);
    setTimeout(() => setNotifications(n => n.filter(x => x.id !== id)), 4000);
  }, []);

  const log = useCallback((line) => {
    setMiningLog(prev => [...prev.slice(-200), { text: line, ts: Date.now() }]);
  }, []);

  const refreshStats = useCallback(async () => {
    try {
      const s = await api.getStats();
      setStats(s);
    } catch {}
  }, []);
  const refreshBlocks = useCallback(async () => {
    try {
      const b = await api.getBlocks();
      setBlocks(Array.isArray(b) ? b : []);
    } catch {}
  }, []);

  const refreshMempool = useCallback(async () => {
    try {
      const m = await api.getMempool();
      setMempool(Array.isArray(m) ? m : []);
    } catch {}
  }, []);

  const refreshWallet = useCallback(async (address) => {
    try {
      const w = await api.getWallet(address);
      setWallets(prev => prev.map(x => x.address === address ? { ...x, ...w } : x));
    } catch {}
  }, []);

  const addWallet = useCallback((w) => {
    setWallets(prev => [...prev, w]);
  }, []);

  const mine = useCallback(async (minerAddress) => {
    log('> Initializing mining sequence...');
    log(`> Miner address: ${minerAddress}`);
    log('> Selecting transactions from mempool...');
    try {
      const result = await api.mine(minerAddress);
      const block = result.block || result;
      log(`> Block #${block.index} candidate created`);
      log(`> Merkle root: ${block.merkleRoot}`);
      log(`> Running Proof-of-Work with difficulty ${block.difficulty}...`);
      log(`> Nonce found: ${block.nonce}`);
      log(`> Block hash: ${block.hash}`);
      log(`> ✓ Block mined successfully!`);
      log(`> Reward: ${block.transactions?.[0]?.amount ?? 0} RSC`);
      await refreshStats();
      await refreshBlocks();
      await refreshMempool();
      if (activeWallet) await refreshWallet(activeWallet.address);
      return result;
    } catch (e) {
      log(`> ✗ Mining failed: ${e.message}`);
      throw e;
    }
  }, [activeWallet, log, refreshStats, refreshBlocks, refreshMempool, refreshWallet]);

  useEffect(() => {
    refreshStats();
    refreshBlocks();
    refreshMempool();
    const interval = setInterval(() => {
      refreshStats();
      refreshMempool();
    }, 10000);
    return () => clearInterval(interval);
  }, [refreshStats, refreshBlocks, refreshMempool]);

  return (
    <AppContext.Provider value={{
      wallets, setWallets, addWallet, refreshWallet,
      stats, refreshStats,
      blocks, refreshBlocks,
      mempool, refreshMempool,
      activeWallet, setActiveWallet,
      notifications, notify,
      miningLog, log, mine,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);