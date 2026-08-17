import { useCallback, useEffect, useState } from 'react'
import { getPayment, listPaymentIdsFor } from '../lib/paymentTracker'

export function usePaymentHistory(publicKey) {
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const refresh = useCallback(async () => {
    if (!publicKey) {
      setPayments([])
      return
    }
    setLoading(true)
    setError(null)
    try {
      const ids = await listPaymentIdsFor(publicKey)
      const records = await Promise.all(ids.map((id) => getPayment(id)))
      setPayments(records)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load payment history.')
    } finally {
      setLoading(false)
    }
  }, [publicKey])

  useEffect(() => {
    refresh()
  }, [refresh])

  return { payments, loading, error, refresh }
}
