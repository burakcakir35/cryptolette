# CryptoLette

**TXID-based, provably-fair crypto roulette prediction game.**

## Quick Start

```bash
pnpm install
pnpm build
pnpm dev
```

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:4000
- **Admin Panel:** http://localhost:3000/admin
- **Verify Page:** http://localhost:3000/verify

## Architecture

```
cryptolette/
├── packages/engine/   # Pure game engine (RNG, TXID, fairness, bets, jackpot)
├── apps/server/       # NestJS + Socket.IO real-time server (port 4000)
├── apps/web/          # Next.js frontend with cyberpunk UI (port 3000)
└── db/                # Reference SQL schemas
```

## Tech Stack

- **TypeScript** (strict) — all packages
- **pnpm** workspaces — monorepo
- **NestJS** + **Socket.IO** — real-time backend
- **Next.js** (App Router) + **React** — frontend
- **Provably Fair** — SHA-256 commit/reveal + multi-chain beacon

## Game Rules

- Each round: 15s betting → 3s locking → 6s result
- Players predict hexadecimal characters (0-9, A-F) of a TXID
- Multipliers: 1 char = 14x, 2 chars = 77x, 3 chars = 777x, 4 chars = 7,777x
- Anti-arbitrage: coupon-style betting, counter-bets blocked
- Jackpot funded by 4% of all bets (never from house)

## Admin

Default credentials:
- superadmin / superadmin123
- finance / finance123
- support / support123
- readonly / readonly123
