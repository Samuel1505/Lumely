function shortenKey(key) {
  return `${key.slice(0, 4)}...${key.slice(-4)}`
}

export function WalletConnect({ wallet }) {
  const { publicKey, wrongNetwork, error, connecting, connect, disconnect } = wallet

  if (publicKey) {
    return (
      <div className="wallet-connect">
        <div className="wallet-row">
          <span className="pubkey" title={publicKey}>
            {shortenKey(publicKey)}
          </span>
          <button type="button" className="button secondary" onClick={disconnect}>
            Disconnect
          </button>
        </div>
        {wrongNetwork && (
          <p className="error">
            Your wallet is set to the wrong network. Switch it to Testnet.
          </p>
        )}
      </div>
    )
  }

  return (
    <div className="wallet-connect">
      <button type="button" className="button" onClick={connect} disabled={connecting}>
        {connecting ? 'Connecting…' : 'Connect Wallet'}
      </button>
      {error && <p className="error">{error}</p>}
    </div>
  )
}
