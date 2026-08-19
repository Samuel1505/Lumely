# Lumenly

[![CI](https://github.com/Samuel1505/Lumely/actions/workflows/ci.yml/badge.svg)](https://github.com/Samuel1505/Lumely/actions/workflows/ci.yml)

**Live demo:** [lumely-puce.vercel.app](https://lumely-puce.vercel.app/)

A Stellar payment dApp. Connect any of several wallets, check your testnet XLM
balance, and send payments through a deployed Soroban contract that keeps a
receipt for every payment (status, memo, refund), awards the sender loyalty
points through a second contract via an inter-contract call, and streams a
live activity feed from on-chain events.

## Architecture

```
React frontend (wallet connect, forms, live feed)
        │  Soroban RPC (simulate/sign/submit)
        ▼
payment-tracker contract  ──inter-contract call──▶  rewards contract
        │  token::Client.transfer                       (loyalty points
        ▼                                                per address)
  native XLM Stellar Asset Contract
```

`payment-tracker` is the only contract the frontend talks to directly for
payments; it calls `rewards.award_points` itself after recording a receipt,
so the frontend just reads the resulting points balance from `rewards.`
separately. See [`contracts/README.md`](contracts/README.md) for the full
interface and the auth mechanism that keeps `award_points` restricted to
`payment-tracker`.

## Stack

- React + Vite
- [`@creit.tech/stellar-wallets-kit`](https://stellarwalletskit.dev/) for multi-wallet connect (Freighter, xBull, Albedo, Rabet, LOBSTR, Hana) and signing
- [`@stellar/stellar-sdk`](https://www.npmjs.com/package/@stellar/stellar-sdk) for Horizon/Soroban RPC queries and transaction building
- Two [Soroban](https://developers.stellar.org/docs/build/smart-contracts) contracts (Rust, in `contracts/`) deployed to testnet: `payment-tracker` and `rewards`
- [Vitest](https://vitest.dev/) + [Testing Library](https://testing-library.com/) for frontend tests; `cargo test` for contract tests
- GitHub Actions CI (`.github/workflows/ci.yml`) running both suites on every push/PR

## Setup

1. Install dependencies:

   ```
   npm install
   ```

2. Install a Stellar wallet extension — [Freighter](https://www.freighter.app/), [xBull](https://xbull.app/), [Albedo](https://albedo.link/), [Rabet](https://rabet.io/), or [LOBSTR](https://lobstr.co/) all work — switch it to **Testnet**, and create/import an account.

3. Fund the account with testnet XLM via [Friendbot](https://friendbot.stellar.org?addr=YOUR_ADDRESS) or your wallet's built-in Friendbot button.

4. Run the dev server:

   ```
   npm run dev
   ```

5. Open the app (default `http://localhost:5173`) and click **Connect Wallet**.

The payment-tracker contract is already deployed and initialized on testnet
(see below), so no contract setup is needed to use the app. To rebuild or
redeploy it yourself, see [`contracts/README.md`](contracts/README.md).

## Usage

- **Connect Wallet** opens a wallet-selection modal; pick any supported wallet (wallets that aren't installed show an install link instead of failing silently).
- Your XLM balance loads automatically from Horizon; use **Refresh** to re-check it.
- Fill in a destination address, amount, and an optional memo, then **Send**. This calls the payment-tracker contract's `send_payment`, which transfers the XLM itself and stores a receipt — signed in your wallet and submitted via Soroban RPC.
- **Transaction status** is shown live: pending while the network confirms it, then success (with a Stellar Expert link) or a readable failure reason.
- **Your Payments** lists every payment you've sent or received, each with a status badge. If you received a payment that hasn't been refunded yet, you can send it back to the sender with **Refund**.
- **Rewards** shows the connected wallet's loyalty points balance (1 point per whole XLM sent), earned automatically through `payment-tracker`'s inter-contract call into the `rewards` contract — nothing on the frontend computes points itself.
- **Live Activity** streams every `send_payment`/`refund_payment` call on the contract, from anyone, by polling contract events — independent of which wallet is connected.

## Testing

```
npm test              # frontend: Vitest + Testing Library
cd contracts
cargo test             # both contracts' unit tests, including an inter-contract integration test
```

CI (`.github/workflows/ci.yml`) runs both suites, plus `cargo fmt --check`,
`npm run lint`, `npm run build`, and a WASM build of both contracts, on every
push and pull request to `main`.

## Error handling

Three error types are explicitly handled, matching the Level 2 brief:

- **Wallet not found** — the wallet-selection modal shows an "Install" link for any wallet that isn't detected, instead of letting the connect attempt fail confusingly.
- **Rejected** — if the user closes the wallet-selection modal or declines a signing request, the app shows nothing alarming for a plain close, and a readable error banner for an actual rejection.
- **Insufficient balance** — the contract's token transfer fails simulation with `Error(Contract, #10)`; `describeContractError` turns that into "Insufficient balance to complete this payment."

## Testnet deployment

- payment-tracker: [`CCAZEJTKHPPI7B27B3KKYM3LIXZZ2NVL2WFY3D6AOKB3YF6CM4GH5FA4`](https://stellar.expert/explorer/testnet/contract/CCAZEJTKHPPI7B27B3KKYM3LIXZZ2NVL2WFY3D6AOKB3YF6CM4GH5FA4)
- rewards: [`CCYDKDDTNJB5IM4NFMAB3ABJAXVMB5A46D5SO2MLXHXCNRBR2BQXSQEZ`](https://stellar.expert/explorer/testnet/contract/CCYDKDDTNJB5IM4NFMAB3ABJAXVMB5A46D5SO2MLXHXCNRBR2BQXSQEZ)
- Example `send_payment` call, including the resulting inter-contract rewards
  award: [view on Stellar Expert](https://stellar.expert/explorer/testnet/tx/d3faa5d180d34fc87c479daf8c53133bc4f669a6a6e57696bfece0ba8ffde04f)
- Redeploy workflow: [`contracts/deploy.sh`](contracts/deploy.sh) (see [`contracts/README.md`](contracts/README.md))

## Screenshots

**Wallet options available**

![Wallet-selection modal listing Freighter, xBull, Albedo, Rabet, and LOBSTR](screenshots/wallet-options.png)

**Wallet connected & balance displayed**

![Wallet connected with XLM balance shown](screenshots/wallet-connected.png)

**Send payment form filled out**

![Send payment form with destination and amount filled in](screenshots/send-form.png)

**Successful testnet transaction & result shown to the user**

![Successful payment with confirmation and Stellar Expert link](screenshots/transaction-success.png)

**Mobile — wallet connected, balance, rewards, and send form**

![Mobile viewport showing connected wallet, XLM balance, rewards points, and the start of the send payment form](screenshots/mobile-connected.png)

**Mobile — disconnected state and live activity feed**

![Mobile viewport showing the Connect Wallet button and the live activity feed](screenshots/mobile-disconnected.png)

**CI pipeline running, with the frontend test report**

![GitHub Actions run showing Contracts (Rust) and Frontend (React) both green, and a Vitest report summarizing 17/17 passing tests](screenshots/ci-pipeline.png)

## Level 3 submission checklist

- [x] Public GitHub repository
- [x] README with complete documentation
- [x] 10+ meaningful commits
- [x] Live demo link (Vercel, Netlify, or similar) — https://lumely-puce.vercel.app/
- [x] Contract deployment address (two contracts, above)
- [x] Transaction hash for contract interaction (above, shows the inter-contract call)
- [x] Screenshot: mobile responsive UI (above)
- [x] Screenshot: CI/CD pipeline running (above)
- [x] Test output: 3+ passing tests (12 contract tests, 17 frontend tests)
- [ ] Demo video link (1–2 minutes)
