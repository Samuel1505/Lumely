import { useCallback, useEffect, useState } from 'react'
import { isConnected as freighterIsConnected, requestAccess } from '@stellar/freighter-api'

export function useWallet() {
  const [publicKey, setPublicKey] = useState(null)
  const [isInstalled, setIsInstalled] = useState(null) // null = unknown yet
  const [error, setError] = useState(null)
  const [connecting, setConnecting] = useState(false)

  useEffect(() => {
    let cancelled = false
    freighterIsConnected().then((res) => {
      if (cancelled) return
      setIsInstalled(!res.error && res.isConnected)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const connect = useCallback(async () => {
    setError(null)
    setConnecting(true)
    try {
      const access = await requestAccess()
      if (access.error) {
        setError(access.error.message || 'Failed to connect wallet.')
        return
      }
      setPublicKey(access.address)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to connect wallet.')
    } finally {
      setConnecting(false)
    }
  }, [])

  const disconnect = useCallback(() => {
    setPublicKey(null)
    setError(null)
  }, [])

  return { publicKey, isInstalled, error, connecting, connect, disconnect }
}
