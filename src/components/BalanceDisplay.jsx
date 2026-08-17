export function BalanceDisplay({ balanceState }) {
  const { balance, loading, error, unfunded, refresh } = balanceState

  return (
    <div className="card balance">
      <h2>Balance</h2>
      {unfunded && (
        <p className="hint">
          Account not yet funded on testnet. Use{' '}
          <a href="https://friendbot.stellar.org" target="_blank" rel="noreferrer">
            Friendbot
          </a>{' '}
          to fund it.
        </p>
      )}
      {error && <p className="error">{error}</p>}
      {!unfunded && !error && (
        <p className="balance-amount">{loading && balance === null ? 'Loading…' : `${balance ?? '0.0000000'} XLM`}</p>
      )}
      <button type="button" className="button secondary" onClick={refresh} disabled={loading}>
        {loading ? 'Refreshing…' : 'Refresh'}
      </button>
    </div>
  )
}
