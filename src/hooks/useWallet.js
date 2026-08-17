import { useCallback, useEffect, useState } from 'react'
import { StellarWalletsKit, KitEventType, parseError } from '../lib/walletKit'
import { NETWORK_PASSPHRASE } from '../lib/stellar'

export function useWallet() {
  const [publicKey, setPublicKey] = useState(null)
  const [wrongNetwork, setWrongNetwork] = useState(false)
  const [error, setError] = useState(null)
  const [connecting, setConnecting] = useState(false)

  useEffect(() => {
    const unsubscribe = StellarWalletsKit.on(KitEventType.STATE_UPDATED, (event) => {
      const { address, networkPassphrase } = event.payload
      setPublicKey(address || null)
      setWrongNetwork(Boolean(address) && networkPassphrase !== NETWORK_PASSPHRASE)
    })
    return unsubscribe
  }, [])

  const connect = useCallback(async () => {
    setError(null)
    setConnecting(true)
    try {
      await StellarWalletsKit.authModal()
    } catch (err) {
      const parsed = parseError(err)
      // The user closing the wallet-selection modal without picking anything
      // is not a real error worth surfacing.
      if (parsed.code !== -1) {
        setError(parsed.message || 'Failed to connect wallet.')
      }
    } finally {
      setConnecting(false)
    }
  }, [])

  const disconnect = useCallback(async () => {
    await StellarWalletsKit.disconnect()
    setError(null)
  }, [])

  const signTransaction = useCallback(
    (xdr) => StellarWalletsKit.signTransaction(xdr, { networkPassphrase: NETWORK_PASSPHRASE, address: publicKey }),
    [publicKey],
  )

  return { publicKey, wrongNetwork, error, connecting, connect, disconnect, signTransaction }
}
