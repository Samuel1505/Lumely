import {
  Account,
  Contract,
  Keypair,
  TransactionBuilder,
  nativeToScVal,
  scValToNative,
  rpc,
  BASE_FEE,
} from '@stellar/stellar-sdk'
import { NETWORK_PASSPHRASE } from './stellar'

export const CONTRACT_ID = 'CCAZEJTKHPPI7B27B3KKYM3LIXZZ2NVL2WFY3D6AOKB3YF6CM4GH5FA4'
export const REWARDS_CONTRACT_ID = 'CCYDKDDTNJB5IM4NFMAB3ABJAXVMB5A46D5SO2MLXHXCNRBR2BQXSQEZ'
export const SOROBAN_RPC_URL = 'https://soroban-testnet.stellar.org'

export const rpcServer = new rpc.Server(SOROBAN_RPC_URL)

const CONTRACT_ERROR_MESSAGES = {
  1: 'Contract is already initialized.',
  2: 'Contract has not been initialized yet.',
  3: 'Enter an amount greater than 0.',
  4: 'Payment not found.',
  5: 'This payment has already been refunded.',
}

// The native XLM Stellar Asset Contract's built-in token errors start at #8;
// #10 is "insufficient balance" (see the token interface spec).
const TOKEN_ERROR_MESSAGES = {
  10: 'Insufficient balance to complete this payment.',
}

export function describeContractError(err) {
  const message = err?.message || String(err)
  const match = message.match(/Error\(Contract, #(\d+)\)/)
  if (match) {
    const code = Number(match[1])
    return CONTRACT_ERROR_MESSAGES[code] || TOKEN_ERROR_MESSAGES[code] || `Contract error #${code}.`
  }
  if (/insufficient/i.test(message)) {
    return 'Insufficient balance to complete this payment.'
  }
  return message
}

// simulateTransaction only needs a syntactically valid source account, so a
// throwaway keypair avoids an extra round-trip to look up a real one.
function simulationAccount() {
  return new Account(Keypair.random().publicKey(), '0')
}

export async function readContract(method, args = [], contractId = CONTRACT_ID) {
  const contract = new Contract(contractId)
  const tx = new TransactionBuilder(simulationAccount(), {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(30)
    .build()

  const sim = await rpcServer.simulateTransaction(tx)
  if (rpc.Api.isSimulationError(sim)) {
    throw new Error(sim.error)
  }
  return scValToNative(sim.result.retval)
}

export async function invokeContract({
  sourcePublicKey,
  method,
  args,
  signTransaction,
  contractId = CONTRACT_ID,
}) {
  const contract = new Contract(contractId)
  const account = await rpcServer.getAccount(sourcePublicKey)
  const tx = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(60)
    .build()

  const prepared = await rpcServer.prepareTransaction(tx)

  // Throws (via the wallet kit's parseError) if the user rejects the
  // signing request or the wallet can't sign for another reason.
  const signed = await signTransaction(prepared.toXDR())

  const signedTx = TransactionBuilder.fromXDR(signed.signedTxXdr, NETWORK_PASSPHRASE)
  const sendResult = await rpcServer.sendTransaction(signedTx)

  if (sendResult.status === 'ERROR') {
    throw new Error(
      sendResult.errorResult ? sendResult.errorResult.toString() : 'Transaction submission failed.',
    )
  }

  const finalStatus = await rpcServer.pollTransaction(sendResult.hash)
  const returnValue = finalStatus.returnValue ? scValToNative(finalStatus.returnValue) : undefined
  return { hash: sendResult.hash, ...finalStatus, returnValue }
}

export function addressArg(address) {
  return nativeToScVal(address, { type: 'address' })
}

export function i128Arg(value) {
  return nativeToScVal(value, { type: 'i128' })
}

export function stringArg(value) {
  return nativeToScVal(value, { type: 'string' })
}

export function u64Arg(value) {
  return nativeToScVal(value, { type: 'u64' })
}

/** Converts an XLM decimal amount ("5.5") to stroops (7 decimal places) as a bigint. */
export function toStroops(amount) {
  const [whole, fraction = ''] = String(amount).split('.')
  const paddedFraction = (fraction + '0000000').slice(0, 7)
  return BigInt(whole || '0') * 10_000_000n + BigInt(paddedFraction || '0')
}

/** Converts a stroops bigint/string back to an XLM decimal string. */
export function fromStroops(stroops) {
  const value = BigInt(stroops)
  const whole = value / 10_000_000n
  const fraction = (value % 10_000_000n).toString().padStart(7, '0')
  return `${whole}.${fraction}`
}
