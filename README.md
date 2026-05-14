# ◈ Irminchain — Blockchain Simulation Frontend

> A full-featured, real-time blockchain simulation dashboard built with React. Mine blocks, manage wallets, send transactions, and explore the chain — all with a slick matrix-green terminal aesthetic.

---

## Overview

Irminchain is the frontend interface for a custom cryptocurrency blockchain simulation (IRM Network). It connects to a  backend API and provides a live dashboard for interacting with every layer of a working blockchain: wallets, transactions, mining, and block exploration.

This is not a toy UI — it implements real blockchain concepts including HD wallets, MultiSig wallets, mempool management, difficulty-adjusted mining, Merkle root display, chain validation, and cryptographic key export.

---

## Features

### ◈ Dashboard
- Live chain stats: block height, difficulty, mempool size, block reward
- Circulating supply progress bar (out of 100,000 IRM max supply)
- Block time mini-chart (SVG, last 20 blocks)
- Latest block detail panel
- One-click chain integrity validation

### ⬡ Block Explorer
- Search blocks by index, hash prefix, or wallet address
- Full block detail view: hash, previous hash, Merkle root, nonce, difficulty, miner, timestamp
- Address lookup: balance, pending spend, available balance, transaction history
- Scrollable reverse-chronological block list

### ◆ Wallet Manager
Four wallet creation modes:
- **Standard** — generate a new keypair with a custom label
- **Import** — import an existing wallet via public/private key
- **HD Wallet** — hierarchical deterministic wallet creation with seed phrase + child derivation (`m/0/0`)
- **MultiSig** — M-of-N multi-signature wallets, select signers and required threshold

Each wallet card shows balance, pending spend, available balance, and supports key export.

### ⇄ Transactions
- Build and sign transactions (from wallet, to address, amount, fee, optional memo)
- Submit signed transactions to the mempool
- Verify transaction signatures
- Live mempool view with expandable transaction details

### ⛏ Mining Console
- Matrix-style terminal output with color-coded mining logs
- Wallet selector for miner reward address
- Real-time stats: current difficulty, mempool TX count, block reward
- Chain visualizer showing the last 8 blocks
- Last mined block detail panel (hash, Merkle root, nonce, difficulty)

---

## Component Structure

```
src/
├── components/
│   ├── Dashboard.jsx       # Stats, supply bar, block time chart, latest block
│   ├── Explorer.jsx        # Block list, block detail, address lookup, search
│   ├── Wallets.jsx         # Wallet cards + create/import/HD/MultiSig forms
│   ├── Transactions.jsx    # Mempool view + transaction builder
│   ├── Mining.jsx          # Terminal UI, chain visualizer, mining control
│   ├── Navbar.jsx          # Top nav with live stats, clock, network status dot
│   ├── Sidebar.jsx         # Side navigation with active wallet + chain info
│   ├── Notifications.jsx   # Toast notification system (success / warn / error)
│   ├── MatrixRain.jsx      # Animated canvas background effect
│   ├── CopyButton.jsx      # Clipboard copy utility button
│   └── UI.jsx              # Shared component library (Card, Btn, Input, Badge, etc.)
├── utils/
│   └── api.js              # All backend API calls (fetch wrapper, endpoint map)
└── hooks/
    └── useApp.js           # Global app state (wallets, blocks, mempool, mining)
```

---

## API Integration

The frontend talks to a local backend at `http://localhost:3000/api`. All calls are handled through `utils/api.js`.

| Endpoint | Method | Description |
|---|---|---|
| `/chain/stats` | GET | Block height, difficulty, reward, supply |
| `/chain/blocks` | GET | Full blockchain |
| `/chain/blocks/:index` | GET | Single block by index |
| `/chain/mempool` | GET | Pending transactions |
| `/chain/validate` | GET | Chain integrity check |
| `/chain/addresses/:address/balance` | GET | Wallet balance info |
| `/chain/addresses/:address/history` | GET | Transaction history |
| `/wallets` | POST | Create standard wallet |
| `/wallets/import` | POST | Import via keypair |
| `/wallets/hd` | POST | Create HD wallet |
| `/wallets/hd/:seed/derive` | POST | Derive HD child wallet |
| `/wallets/multisig` | POST | Create MultiSig wallet |
| `/wallets/:address/export` | GET | Export public + private keys |
| `/transactions/build` | POST | Build & sign a transaction |
| `/transactions/submit` | POST | Submit to mempool |
| `/transactions/verify` | POST | Verify signature |
| `/mining/mine` | POST | Mine next block |

---

## UI Design System

All shared UI primitives live in `UI.jsx`:

- `Card` — dark glass container with optional glow
- `Btn` — variants: `primary`, `danger`, `ghost`, `cyan`
- `Input` / `Select` — styled form controls with focus glow
- `Badge` — color-coded labels (`emerald`, `cyan`, `yellow`, `red`, `purple`)
- `Spinner` — inline loading indicator
- `AddrDisplay` — truncated or full address display
- `SectionTitle` — icon + heading + horizontal rule

The visual theme is monospace-terminal throughout: deep blacks, emerald greens, occasional cyan and gold accents, with scanline effects and CRT glow on the mining terminal.

---

## Getting Started

### Prerequisites
- Node.js 18+
- The Irminchain backend running on `http://localhost:3000` or `the prod api link`

### Install & Run

```bash
npm install
npm run dev
```

The app will be available at `http://localhost:5173` (or whichever port Vite assigns).

### Backend
Make sure your backend API server is running before launching the frontend. The frontend will show an **OFFLINE** status in the navbar if it cannot reach the API.

---

## Key Concepts Simulated

- **Proof of Work** — difficulty-adjusted mining with nonce iteration
- **Block Reward Halving** — reward halves at configurable block intervals
- **Mempool** — unconfirmed transaction pool, cleared on each mined block
- **Merkle Tree** — Merkle root computed per block for transaction integrity
- **ECDSA Signing** — transactions are cryptographically signed by the sender wallet
- **HD Wallets** — hierarchical deterministic key derivation (BIP-32 style)
- **MultiSig** — M-of-N threshold signature wallets
- **Chain Validation** — full integrity check across all block hashes and links
- **Max Supply** — hard cap of 10,000,000 IRM (Bitcoin-inspired)

---

## Currency

**IRM** — Irminsul. Total supply capped at 10, 100,000. Distributed exclusively through block mining rewards.

---

*Built as a personal blockchain simulation project. Not a production cryptocurrency.*
