import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SendPaymentForm } from './SendPaymentForm'

// Real, checksum-valid testnet-style Stellar public keys (unfunded, generated
// for this test only) — StrKey.isValidEd25519PublicKey needs a real checksum.
const OWN_KEY = 'GAGKLEA3AE6CGMM7H2BKG5V4V72LB6Y5CMIB3O3PRWZH4NICYEAQZQIT'
const VALID_DESTINATION = 'GA43II3RJRYZHNF7MERKGLSRJVWXLFZN7FMTWLLRIHODAAUPXUZ4F44S'

function fillAndSubmit(destination, amount) {
  return async () => {
    const user = userEvent.setup()
    if (destination) await user.type(screen.getByLabelText(/destination address/i), destination)
    if (amount) await user.type(screen.getByLabelText(/amount/i), amount)
    await user.click(screen.getByRole('button', { name: /send/i }))
  }
}

describe('SendPaymentForm', () => {
  it('rejects an invalid destination address', async () => {
    const onSend = vi.fn()
    render(<SendPaymentForm ownPublicKey={OWN_KEY} balance="100" pending={false} onSend={onSend} />)

    await fillAndSubmit('not-a-real-address', '10')()

    expect(screen.getByText(/enter a valid stellar public key/i)).toBeInTheDocument()
    expect(onSend).not.toHaveBeenCalled()
  })

  it('rejects sending a payment to your own address', async () => {
    const onSend = vi.fn()
    render(<SendPaymentForm ownPublicKey={OWN_KEY} balance="100" pending={false} onSend={onSend} />)

    await fillAndSubmit(OWN_KEY, '10')()

    expect(screen.getByText(/cannot send a payment to your own address/i)).toBeInTheDocument()
    expect(onSend).not.toHaveBeenCalled()
  })

  it('rejects a non-positive amount', async () => {
    const onSend = vi.fn()
    render(<SendPaymentForm ownPublicKey={OWN_KEY} balance="100" pending={false} onSend={onSend} />)

    await fillAndSubmit(VALID_DESTINATION, '0')()

    expect(screen.getByText(/enter an amount greater than 0/i)).toBeInTheDocument()
    expect(onSend).not.toHaveBeenCalled()
  })

  it('rejects an amount over the available balance', async () => {
    const onSend = vi.fn()
    render(<SendPaymentForm ownPublicKey={OWN_KEY} balance="5" pending={false} onSend={onSend} />)

    await fillAndSubmit(VALID_DESTINATION, '10')()

    expect(screen.getByText(/exceeds your available balance/i)).toBeInTheDocument()
    expect(onSend).not.toHaveBeenCalled()
  })

  it('calls onSend with trimmed values for a valid submission', async () => {
    const onSend = vi.fn()
    render(<SendPaymentForm ownPublicKey={OWN_KEY} balance="100" pending={false} onSend={onSend} />)

    await fillAndSubmit(`  ${VALID_DESTINATION}  `, '10')()

    expect(onSend).toHaveBeenCalledWith({
      destination: VALID_DESTINATION,
      amount: '10',
      memo: '',
    })
  })
})
