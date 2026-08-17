import { explorerTxUrl } from '../lib/stellar'

function shorten(address) {
  if (!address) return ''
  return `${address.slice(0, 4)}...${address.slice(-4)}`
}

export function ActivityFeed({ events }) {
  return (
    <div className="card">
      <h2>Live Activity</h2>
      {events.length === 0 && <p className="hint">Watching the contract for on-chain activity…</p>}
      {events.length > 0 && (
        <ul className="activity-list">
          {events.map((event) => (
            <li key={event.key} className="activity-row">
              <span className={`badge badge-${event.kind === 'payment_event' ? 'sent' : 'refund'}`}>
                {event.kind === 'payment_event' ? 'Payment' : 'Refund'}
              </span>
              <span className="activity-parties">
                {shorten(event.from)} → {shorten(event.to)}
              </span>
              {event.amount && <span className="payment-amount">{event.amount} XLM</span>}
              <a href={explorerTxUrl(event.txHash)} target="_blank" rel="noreferrer">
                tx
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
