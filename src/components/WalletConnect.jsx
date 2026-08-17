function shortenKey(key) {
  return `${key.slice(0, 4)}...${key.slice(-4)}`
}

export function WalletConnect({ wallet }) {
  const { publicKey, isInstalled, wrongNetwork, error, connecting, connect, disconnect } = wallet

  if (isInstalled === false) {
    return (
      <div className="wallet-connect">
        <p className="hint">Freighter wallet extension is not installed.</p>
        <a
          className="button"
          href="https://www.freighter.app/"
          target="_blank"
          rel="noreferrer"
        >
          Install Freighter
        </a>
      </div>
    )
  }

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
            Freighter is set to the wrong network. Switch to Testnet in the Freighter extension
            settings.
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
