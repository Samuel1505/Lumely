#!/usr/bin/env bash
# Builds, deploys, and wires up the payment-tracker + rewards contracts:
#   1. build both to WASM
#   2. deploy payment-tracker, deploy rewards
#   3. initialize payment-tracker(admin, native-XLM-token)
#   4. initialize rewards(admin, payment-tracker-address)
#   5. payment-tracker.set_rewards_contract(rewards-address)
#
# Usage: ./deploy.sh [network] [source-key]
#   network:    a network alias configured in `stellar network add` (default: testnet)
#   source-key: a key alias configured in `stellar keys generate` (default: deployer)
set -euo pipefail
cd "$(dirname "$0")"

NETWORK="${1:-testnet}"
SOURCE="${2:-deployer}"

echo "==> Building contracts"
stellar contract build

ADMIN=$(stellar keys address "$SOURCE")
TOKEN=$(stellar contract id asset --asset native --network "$NETWORK")

echo "==> Deploying payment-tracker"
PAYMENT_TRACKER_ID=$(stellar contract deploy \
  --wasm target/wasm32v1-none/release/payment_tracker.wasm \
  --source "$SOURCE" --network "$NETWORK" --alias payment-tracker)

echo "==> Deploying rewards"
REWARDS_ID=$(stellar contract deploy \
  --wasm target/wasm32v1-none/release/rewards.wasm \
  --source "$SOURCE" --network "$NETWORK" --alias rewards)

echo "==> Initializing payment-tracker(admin=$ADMIN, token=$TOKEN)"
stellar contract invoke --id "$PAYMENT_TRACKER_ID" --source "$SOURCE" --network "$NETWORK" \
  -- initialize --admin "$ADMIN" --token "$TOKEN"

echo "==> Initializing rewards(admin=$ADMIN, payment_tracker=$PAYMENT_TRACKER_ID)"
stellar contract invoke --id "$REWARDS_ID" --source "$SOURCE" --network "$NETWORK" \
  -- initialize --admin "$ADMIN" --payment_tracker "$PAYMENT_TRACKER_ID"

echo "==> Wiring payment-tracker.set_rewards_contract($REWARDS_ID)"
stellar contract invoke --id "$PAYMENT_TRACKER_ID" --source "$SOURCE" --network "$NETWORK" \
  -- set_rewards_contract --rewards "$REWARDS_ID"

cat <<SUMMARY

Deployment complete on $NETWORK:
  payment-tracker: $PAYMENT_TRACKER_ID
  rewards:         $REWARDS_ID
  token:           $TOKEN

Update CONTRACT_ID and REWARDS_CONTRACT_ID in src/lib/contract.js.
SUMMARY
