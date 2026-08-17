# Soroban contracts

Two contracts, wired together by an inter-contract call:

- **`payment-tracker`** transfers native XLM between two accounts and keeps a
  receipt of every payment, including its status (`Completed` / `Refunded`).
  After a successful `send_payment`, it calls into `rewards.award_points` for
  the sender — a real cross-contract call, not a frontend-side calculation.
- **`rewards`** tracks loyalty points per address (1 point per whole XLM
  paid). `award_points` is restricted to whichever contract address was
  configured as `payment-tracker` at `initialize` time.

## `payment-tracker` interface

- `initialize(admin: Address, token: Address)` — one-time setup. `admin` can
  later call `set_rewards_contract`; `token` is the native XLM Stellar Asset
  Contract on this network.
- `set_rewards_contract(rewards: Address)` — admin-only. Wires up the rewards
  contract `send_payment` calls into. Payments work fine without ever calling
  this (rewards are simply skipped), so it's safe to leave unset.
- `send_payment(from: Address, to: Address, amount: i128, memo: String) -> u64`
  — transfers `amount` from `from` to `to`, stores a receipt, and (if a
  rewards contract is configured) awards the sender points. Requires `from`'s
  authorization. Returns the new payment's id.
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

## `rewards` interface

- `initialize(admin: Address, payment_tracker: Address)` — one-time setup.
  `payment_tracker` is the only address `award_points` will accept calls
  from.
- `award_points(user: Address, amount: i128) -> i128` — adds `amount /
  10_000_000` points (1 per whole XLM) to `user`'s balance and returns the
  new total. Restricted to the stored `payment_tracker` address: Soroban
  auto-authorizes a contract's own address when it's the *direct* caller
  further down the invocation stack, so this succeeds without a signature
  when `payment-tracker` calls it mid-`send_payment`, and fails for any
  other caller (see `award_points_without_the_caller_authorization_is_rejected`
  in `rewards/src/test.rs`).
- `get_points(user: Address) -> i128`
- `total_points_awarded() -> i128`

`payment-tracker` doesn't depend on the `rewards` crate directly in its
production build — it declares a local `RewardsClient` interface via
`soroban_sdk::contractclient` (the same pattern `soroban_sdk::token::Client`
uses). Two `#[contract]` implementations can't be linked into the same WASM
binary, so this keeps the cross-contract call typed without that collision.
`rewards` is still a **dev-dependency** of `payment-tracker`, used only in
`payment-tracker/src/test.rs` to register the real `rewards::Rewards`
contract in a test `Env` for the end-to-end inter-contract test.

## Testnet deployment

- payment-tracker: [`CCAZEJTKHPPI7B27B3KKYM3LIXZZ2NVL2WFY3D6AOKB3YF6CM4GH5FA4`](https://stellar.expert/explorer/testnet/contract/CCAZEJTKHPPI7B27B3KKYM3LIXZZ2NVL2WFY3D6AOKB3YF6CM4GH5FA4)
- rewards: [`CCYDKDDTNJB5IM4NFMAB3ABJAXVMB5A46D5SO2MLXHXCNRBR2BQXSQEZ`](https://stellar.expert/explorer/testnet/contract/CCYDKDDTNJB5IM4NFMAB3ABJAXVMB5A46D5SO2MLXHXCNRBR2BQXSQEZ)
- Network: Testnet
- Token: native XLM SAC — `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`
- Example `send_payment` call that triggers the inter-contract rewards award:
  [view on Stellar Expert](https://stellar.expert/explorer/testnet/tx/d3faa5d180d34fc87c479daf8c53133bc4f669a6a6e57696bfece0ba8ffde04f) —
  the transaction's event log shows the token transfer, then the rewards
  contract's `points_awarded_event`, then payment-tracker's own
  `PaymentEvent`, in that order.

## Building & testing

```
cd contracts
cargo test              # unit + inter-contract integration tests, both crates
cargo fmt --all -- --check
stellar contract build  # produces target/wasm32v1-none/release/{payment_tracker,rewards}.wasm
```

## Deploying

`deploy.sh` builds both contracts, deploys them, initializes each, and wires
`payment-tracker` to the `rewards` deployment it just created:

```
stellar keys generate deployer --network testnet --fund
./deploy.sh testnet deployer
```

It prints both contract IDs at the end — update `CONTRACT_ID` and
`REWARDS_CONTRACT_ID` in `src/lib/contract.js` in the frontend with them.
