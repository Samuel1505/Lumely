import { useCallback, useEffect, useState } from 'react'
import { sendPayment } from '../lib/stellar'

export function usePayment(sourcePublicKey) {
  const [pending, setPending] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  // Clear feedback from a previous account when the wallet disconnects or switches.
  useEffect(() => {
    setResult(null)
    setError(null)
  }, [sourcePublicKey])

  const send = useCallback(
    async ({ destination, amount }) => {
      setPending(true)
      setError(null)
      setResult(null)
      try {
        const response = await sendPayment({ sourcePublicKey, destination, amount })
        setResult(response)
        return response
      } catch (err) {
        setError(err)
        return null
      } finally {
        setPending(false)
      }
    },
    [sourcePublicKey],
  )

  const reset = useCallback(() => {
    setResult(null)
    setError(null)
  }, [])

  return { send, pending, result, error, reset }
}
