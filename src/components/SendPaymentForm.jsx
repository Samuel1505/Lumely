import { useState } from 'react'
import { StrKey } from '@stellar/stellar-sdk'

const MAX_MEMO_LENGTH = 64

function validate(destination, amount, balance, ownPublicKey) {
  if (!StrKey.isValidEd25519PublicKey(destination)) {
    return 'Enter a valid Stellar public key (starts with G).'
  }
  if (destination === ownPublicKey) {
    return 'You cannot send a payment to your own address.'
  }
  const amountNum = Number(amount)
  if (!amount || Number.isNaN(amountNum) || amountNum <= 0) {
    return 'Enter an amount greater than 0.'
  }
  if (balance !== null && amountNum > Number(balance)) {
    return 'Amount exceeds your available balance.'
  }
  return null
}

export function SendPaymentForm({ ownPublicKey, balance, pending, onSend }) {
  const [destination, setDestination] = useState('')
  const [amount, setAmount] = useState('')
  const [memo, setMemo] = useState('')
  const [formError, setFormError] = useState(null)

  const handleSubmit = (event) => {
    event.preventDefault()
    const validationError = validate(destination.trim(), amount, balance, ownPublicKey)
    if (validationError) {
      setFormError(validationError)
      return
    }
    setFormError(null)
    onSend({ destination: destination.trim(), amount, memo: memo.trim() })
  }

  return (
    <form className="card send-form" onSubmit={handleSubmit}>
      <h2>Send Payment</h2>
      <label htmlFor="destination">Destination address</label>
      <input
        id="destination"
        type="text"
        placeholder="G..."
        value={destination}
        onChange={(e) => setDestination(e.target.value)}
        disabled={pending}
      />
      <label htmlFor="amount">Amount (XLM)</label>
      <input
        id="amount"
        type="number"
        step="0.0000001"
        min="0"
        placeholder="0.00"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        disabled={pending}
      />
      <label htmlFor="memo">Memo (optional)</label>
      <input
        id="memo"
        type="text"
        placeholder="What's this for?"
        maxLength={MAX_MEMO_LENGTH}
        value={memo}
        onChange={(e) => setMemo(e.target.value)}
        disabled={pending}
      />
      {formError && <p className="error">{formError}</p>}
      <button type="submit" className="button" disabled={pending}>
        {pending ? 'Sending…' : 'Send'}
      </button>
    </form>
  )
}
