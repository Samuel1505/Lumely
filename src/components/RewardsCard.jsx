export function RewardsCard({ rewardsState }) {
  const { points, loading, error, refresh } = rewardsState

  return (
    <div className="card rewards">
      <h2>Rewards</h2>
      <p className="hint">Earn 1 point per whole XLM sent, via the rewards contract.</p>
      {error && <p className="error">{error}</p>}
      {!error && (
        <p className="balance-amount">
          {loading && points === null ? 'Loading…' : `${points ?? 0} pts`}
        </p>
      )}
      <button type="button" className="button secondary" onClick={refresh} disabled={loading}>
        {loading ? 'Refreshing…' : 'Refresh'}
      </button>
    </div>
  )
}
