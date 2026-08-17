import { useCallback, useEffect, useState } from 'react'
import { describeContractError } from '../lib/contract'
import { refundTrackedPayment, sendTrackedPayment } from '../lib/paymentTracker'

export function useContractPayment(sourcePublicKey, signTransaction) {
  const [status, setStatus] = useState('idle') // idle | pending | success | error
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  // Clear feedback from a previous account when the wallet disconnects or switches.
  useEffect(() => {
    setStatus('idle')
    setResult(null)
    setError(null)
  }, [sourcePublicKey])

  const send = useCallback(
    async ({ destination, amount, memo }) => {
      setStatus('pending')
      setError(null)
      setResult(null)
      try {
        const response = await sendTrackedPayment({
          sourcePublicKey,
          from: sourcePublicKey,
          to: destination,
          amount,
          memo,
          signTransaction,
        })
        if (response.status !== 'SUCCESS') {
          throw new Error('Transaction failed on the network.')
        }
        setStatus('success')
        setResult(response)
        return response
      } catch (err) {
        setStatus('error')
        setError(describeContractError(err))
        return null
      }
    },
    [sourcePublicKey, signTransaction],
  )

  const refund = useCallback(
    async (id) => {
      try {
        const response = await refundTrackedPayment({ sourcePublicKey, id, signTransaction })
        if (response.status !== 'SUCCESS') {
          throw new Error('Refund failed on the network.')
        }
        return response
      } catch (err) {
        throw new Error(describeContractError(err))
      }
    },
    [sourcePublicKey, signTransaction],
  )

  const reset = useCallback(() => {
    setStatus('idle')
    setResult(null)
    setError(null)
  }, [])

  return { send, refund, status, pending: status === 'pending', result, error, reset }
}
