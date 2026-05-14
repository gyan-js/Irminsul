const BASE = 'https://irminsul-backend-production.up.railway.app/api';

async function req(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.message || json.error || 'Request failed');
  // Unwrap { success: true, data: ... } envelope if present
  return (json && typeof json === 'object' && 'data' in json) ? json.data : json;
}

export const api = {
  // Chain
  getStats: () => req('/chain/stats'),
  validateChain: () => req('/chain/validate'),
  getMempool: () => req('/chain/mempool'),
  getBlocks: () => req('/chain/blocks'),
  getBlock: (index) => req(`/chain/blocks/${index}`),
  getBalance: (address) => req(`/chain/addresses/${address}/balance`),
  getHistory: (address) => req(`/chain/addresses/${address}/history`),

  // Wallets
  createWallet: (label) => req('/wallets', { method: 'POST', body: JSON.stringify({ label }) }),
  importWallet: (payload) => req('/wallets/import', { method: 'POST', body: JSON.stringify(payload) }),
  getWallet: (address) => req(`/wallets/${address}`),
  exportWallet: (address) => req(`/wallets/${address}/export`),
  addContact: (address, name, contactAddress) =>
    req(`/wallets/${address}/contacts`, { method: 'POST', body: JSON.stringify({ name, contactAddress }) }),
  getWalletHistory: (address) => req(`/wallets/${address}/history`),
  createHdWallet: (seedHex) =>
    req('/wallets/hd', { method: 'POST', body: JSON.stringify(seedHex ? { seedHex } : {}) }),
  deriveHdChild: (seedHex, path, label) =>
    req(`/wallets/hd/${seedHex}/derive`, { method: 'POST', body: JSON.stringify({ path, label }) }),
  createMultiSig: (signerAddresses, required) =>
    req('/wallets/multisig', { method: 'POST', body: JSON.stringify({ signerAddresses, required }) }),
  getMultiSig: (address) => req(`/wallets/multisig/${address}`),

  // Transactions
  buildTx: (opts) => req('/transactions/build', { method: 'POST', body: JSON.stringify(opts) }),
  buildMultiSigTx: (opts) => req('/transactions/build-multisig', { method: 'POST', body: JSON.stringify(opts) }),
  submitTx: (tx) => req('/transactions/submit', { method: 'POST', body: JSON.stringify(tx) }),
  verifyTx: (tx) => req('/transactions/verify', { method: 'POST', body: JSON.stringify(tx) }),

  // Mining
  mine: (minerAddress) => req('/mining/mine', { method: 'POST', body: JSON.stringify({ minerAddress }) }),
};