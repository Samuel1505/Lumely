import { explorerTxUrl, describeHorizonError } from '../lib/stellar'

export function TransactionResult({ result, error, onDismiss }) {
  if (result) {
    return (
      <div className="card">
        <p className="success">Payment sent successfully.</p>
        <a href={explorerTxUrl(result.hash)} target="_blank" rel="noreferrer">
          View on Stellar Expert
        </a>
        <div>
          <button type="button" className="button secondary" onClick={onDismiss}>
            Dismiss
          </button>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="card">
        <p className="error">{describeHorizonError(error)}</p>
        <button type="button" className="button secondary" onClick={onDismiss}>
          Dismiss
        </button>
      </div>
    )
  }

  return null
}
