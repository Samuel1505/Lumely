import {
  invokeContract,
  readContract,
  addressArg,
  i128Arg,
  stringArg,
  u64Arg,
  toStroops,
  fromStroops,
} from './contract'

export async function sendTrackedPayment({ sourcePublicKey, from, to, amount, memo, signTransaction }) {
  return invokeContract({
    sourcePublicKey,
    method: 'send_payment',
    args: [addressArg(from), addressArg(to), i128Arg(toStroops(amount)), stringArg(memo || '')],
    signTransaction,
  })
}

export async function refundTrackedPayment({ sourcePublicKey, id, signTransaction }) {
  return invokeContract({
    sourcePublicKey,
    method: 'refund_payment',
    args: [u64Arg(id)],
    signTransaction,
  })
}

export async function getPayment(id) {
  const record = await readContract('get_payment', [u64Arg(id)])
  return normalizeRecord(record)
}

export async function listPaymentIdsFor(address) {
  const ids = await readContract('list_payments_for', [addressArg(address)])
  return ids
}

function normalizeRecord(record) {
  return {
    id: record.id,
    from: record.from,
    to: record.to,
    amount: fromStroops(record.amount),
    memo: record.memo,
    timestamp: Number(record.timestamp),
    status: Array.isArray(record.status) ? record.status[0] : record.status,
  }
}
