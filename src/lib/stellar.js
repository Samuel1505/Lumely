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
