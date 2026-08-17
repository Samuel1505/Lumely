function shorten(address) {
  return `${address.slice(0, 4)}...${address.slice(-4)}`
}

export function PaymentHistory({ publicKey, history, onRefund, refundingId }) {
  const { payments, loading, error, refresh } = history

  return (
    <div className="card">
      <h2>Your Payments</h2>
      {error && <p className="error">{error}</p>}
      {!error && payments.length === 0 && !loading && <p className="hint">No payments yet.</p>}
      {payments.length > 0 && (
        <ul className="payment-list">
          {payments.map((payment) => {
            const idKey = payment.id.toString()
            const direction = payment.from === publicKey ? 'sent' : 'received'
            const canRefund = direction === 'received' && payment.status === 'Completed'

            return (
              <li key={idKey} className="payment-row">
                <div className="payment-row-top">
                  <span className={`badge badge-${direction}`}>
                    {direction === 'sent' ? 'Sent' : 'Received'}
                  </span>
                  <span className="payment-amount">{payment.amount} XLM</span>
                  <span
                    className={`badge badge-status-${payment.status === 'Completed' ? 'completed' : 'refunded'}`}
                  >
                    {payment.status}
                  </span>
                </div>
                <p className="payment-meta">
                  {direction === 'sent' ? `to ${shorten(payment.to)}` : `from ${shorten(payment.from)}`}
                  {payment.memo ? ` — "${payment.memo}"` : ''}
                </p>
                {canRefund && (
                  <button
                    type="button"
                    className="button secondary"
                    disabled={refundingId === idKey}
                    onClick={() => onRefund(payment.id)}
                  >
                    {refundingId === idKey ? 'Refunding…' : 'Refund'}
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}
      <button type="button" className="button secondary" onClick={refresh} disabled={loading}>
        {loading ? 'Refreshing…' : 'Refresh'}
      </button>
    </div>
  )
}
