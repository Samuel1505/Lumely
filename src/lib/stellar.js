import { Asset, Horizon, Networks, Operation, TransactionBuilder } from '@stellar/stellar-sdk'
import { signTransaction } from '@stellar/freighter-api'

export const NETWORK_PASSPHRASE = Networks.TESTNET
export const HORIZON_URL = 'https://horizon-testnet.stellar.org'

export const server = new Horizon.Server(HORIZON_URL)

export function explorerTxUrl(hash) {
  return `https://stellar.expert/explorer/testnet/tx/${hash}`
}

export async function sendPayment({ sourcePublicKey, destination, amount }) {
  const sourceAccount = await server.loadAccount(sourcePublicKey)
  const fee = await server.fetchBaseFee()

  const transaction = new TransactionBuilder(sourceAccount, {
    fee: fee.toString(),
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(
      Operation.payment({
        destination,
        asset: Asset.native(),
        amount,
      }),
    )
    .setTimeout(60)
    .build()

  const signed = await signTransaction(transaction.toXDR(), {
    networkPassphrase: NETWORK_PASSPHRASE,
    address: sourcePublicKey,
  })

  if (signed.error) {
    throw new Error(signed.error.message || 'Failed to sign transaction.')
  }

  const signedTransaction = TransactionBuilder.fromXDR(signed.signedTxXdr, NETWORK_PASSPHRASE)

  return server.submitTransaction(signedTransaction)
}

const OPERATION_ERROR_MESSAGES = {
  op_underfunded: 'Insufficient balance to complete this payment.',
  op_no_destination: 'Destination account does not exist.',
  op_no_trust: 'Destination has no trustline for this asset.',
  op_line_full: "Destination's balance limit for this asset has been reached.",
  op_not_authorized: 'This payment is not authorized.',
  op_malformed: 'Payment operation is malformed.',
}

const TRANSACTION_ERROR_MESSAGES = {
  tx_bad_seq: 'Transaction sequence number is invalid. Please try again.',
  tx_insufficient_balance: 'Insufficient balance to cover the transaction fee.',
  tx_insufficient_fee: 'Transaction fee is too low.',
  tx_bad_auth: 'Transaction is not properly signed.',
  tx_too_late: 'Transaction expired before it was submitted. Please try again.',
}

export function describeHorizonError(err) {
  const resultCodes = err?.response?.data?.extras?.result_codes
  if (resultCodes) {
    const opCode = resultCodes.operations?.[0]
    if (opCode && OPERATION_ERROR_MESSAGES[opCode]) {
      return OPERATION_ERROR_MESSAGES[opCode]
    }
    const txCode = resultCodes.transaction
    if (txCode && TRANSACTION_ERROR_MESSAGES[txCode]) {
      return TRANSACTION_ERROR_MESSAGES[txCode]
    }
    return `Transaction failed: ${[txCode, ...(resultCodes.operations || [])].filter(Boolean).join(', ')}`
  }
  return err?.message || 'Something went wrong while sending the payment.'
}
