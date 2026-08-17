# payment-tracker contract

A Soroban contract that transfers native XLM between two accounts and keeps a
receipt of every payment, including its status (`Completed` / `Refunded`).

## Interface

- `initialize(token: Address)` — one-time setup, records the token contract
  payments are made in (the native XLM Stellar Asset Contract on this network).
- `send_payment(from: Address, to: Address, amount: i128, memo: String) -> u64`
  — transfers `amount` from `from` to `to` and stores a receipt. Requires
  `from`'s authorization. Returns the new payment's id.
- `refund_payment(id: u64)` — sends a completed payment back to its original
  sender and marks it `Refunded`. Requires the original recipient's
  authorization.
- `get_payment(id: u64) -> PaymentRecord`
- `list_payments_for(address: Address) -> Vec<u64>` — ids of payments where
  `address` was the sender or recipient, most recent first.
- `payment_count() -> u64`

Every `send_payment` and `refund_payment` call emits a `PaymentEvent` /
`RefundEvent` contract event that the frontend polls via `getEvents` for a
live activity feed.

## Testnet deployment

- Contract ID: `CBTFTYVCNW7NAVBIK23K6J6PIOOTKMWFIIW6QJA3JBLXDQQGAFQKS3OI`
- Network: Testnet
- Token: native XLM SAC — `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`
- Deploy tx: https://stellar.expert/explorer/testnet/tx/1e7ec16a6b49e80aec8a88adf5a4650345164aa0e89ae1d436acdf38f9767f26
- Initialize tx: https://stellar.expert/explorer/testnet/tx/d66583a7b1f0c1a0029e8b7d80e0b97aaa30d4c109f44b0c4e2ea3d2a74fbd91

## Building & testing

```
cd contracts
cargo test              # unit tests
stellar contract build  # produces target/wasm32v1-none/release/payment_tracker.wasm
```

## Redeploying

```
stellar keys generate deployer --network testnet --fund

stellar contract deploy \
  --wasm target/wasm32v1-none/release/payment_tracker.wasm \
  --source deployer --network testnet --alias payment-tracker

stellar contract invoke --id <CONTRACT_ID> --source deployer --network testnet \
  -- initialize --token CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC
```

Update `CONTRACT_ID` in `src/lib/contract.js` in the frontend after
redeploying.
