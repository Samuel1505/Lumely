import { explorerTxUrl } from '../lib/stellar'

export function TransactionStatus({ status, result, error, onDismiss }) {
  if (status === 'pending') {
    return (
      <div className="card tx-status tx-pending">
        <span className="status-dot" />
        <p>Transaction pending…</p>
      </div>
    )
  }

  if (status === 'success' && result) {
    return (
      <div className="card tx-status tx-success">
        <p className="success">Payment confirmed on-chain.</p>
        <a href={explorerTxUrl(result.hash)} target="_blank" rel="noreferrer">
          View transaction on Stellar Expert
        </a>
        <div>
          <button type="button" className="button secondary" onClick={onDismiss}>
            Dismiss
          </button>
        </div>
      </div>
    )
  }

  if (status === 'error' && error) {
    return (
      <div className="card tx-status tx-error">
        <p className="error">{error}</p>
        <button type="button" className="button secondary" onClick={onDismiss}>
          Dismiss
        </button>
      </div>
    )
  }

  return null
}
