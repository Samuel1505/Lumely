# Simple Payment dApp

A minimal Stellar payment dApp: connect a Freighter wallet, view your testnet XLM balance, and send a payment.

## Stack

- React + Vite
- [`@stellar/freighter-api`](https://www.npmjs.com/package/@stellar/freighter-api) for wallet connection and signing
- [`@stellar/stellar-sdk`](https://www.npmjs.com/package/@stellar/stellar-sdk) for Horizon queries and transaction building

## Setup

1. Install dependencies:

   ```
   npm install
   ```

2. Install the [Freighter browser extension](https://www.freighter.app/), switch it to **Testnet** in its network settings, and create/import an account.

3. Fund the account with testnet XLM via [Friendbot](https://friendbot.stellar.org?addr=YOUR_ADDRESS) or the Friendbot button in Freighter.

4. Run the dev server:

   ```
   npm run dev
   ```

## Usage

- **Connect Wallet** to link your Freighter account.
- Your XLM balance loads automatically; use **Refresh** to re-check it.
- Fill in a destination address and amount, then **Send**. The transaction is built client-side, signed in Freighter, and submitted to Horizon testnet.
- On success you'll get a link to the transaction on [Stellar Expert](https://stellar.expert/explorer/testnet); on failure you'll get a readable error message.
