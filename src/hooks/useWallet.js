import { useCallback, useEffect, useState } from 'react'
import {
  isConnected as freighterIsConnected,
  requestAccess,
  WatchWalletChanges,
} from '@stellar/freighter-api'
import { NETWORK_PASSPHRASE } from '../lib/stellar'

export function useWallet() {
  const [publicKey, setPublicKey] = useState(null)
  const [isInstalled, setIsInstalled] = useState(null) // null = unknown yet
  const [wrongNetwork, setWrongNetwork] = useState(false)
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

  // Watch for the user switching accounts, switching networks, or
  // disconnecting Freighter directly (not via our own Disconnect button).
  useEffect(() => {
    if (!publicKey) return undefined

    const watcher = new WatchWalletChanges(2000)
    watcher.watch(({ address, networkPassphrase, error: watchError }) => {
      if (watchError || !address) {
        setPublicKey(null)
        return
      }
      setPublicKey(address)
      setWrongNetwork(networkPassphrase !== NETWORK_PASSPHRASE)
    })

    return () => watcher.stop()
  }, [publicKey])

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
    setWrongNetwork(false)
    setError(null)
  }, [])

  return { publicKey, isInstalled, wrongNetwork, error, connecting, connect, disconnect }
}
