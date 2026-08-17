import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { PaymentHistory } from './PaymentHistory'

// Real, checksum-valid testnet-style Stellar public keys (unfunded, generated
// for this test only).
const ME = 'GBP34QLFE2TGMZ2UT2FQ2VNRELVEUWVIEGPLHSHSSF4IVTJSDBBK3A77'
const THEM = 'GDZW5BUFC3CLRQYZZMQ3TRMLYORHERMCQBZ2PNBYXQQVDJFT37BQKU6C'

function historyWith(payments) {
  return { payments, loading: false, error: null, refresh: vi.fn() }
}

describe('PaymentHistory', () => {
  it('shows a hint when there are no payments', () => {
    render(<PaymentHistory publicKey={ME} history={historyWith([])} onRefund={vi.fn()} refundingId={null} />)
    expect(screen.getByText(/no payments yet/i)).toBeInTheDocument()
  })

  it('labels a payment sent by the connected wallet as Sent, with no refund button', () => {
    const payments = [
      { id: 1n, from: ME, to: THEM, amount: '10', memo: '', status: 'Completed' },
    ]
    render(
      <PaymentHistory publicKey={ME} history={historyWith(payments)} onRefund={vi.fn()} refundingId={null} />,
    )
    expect(screen.getByText('Sent')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /refund/i })).not.toBeInTheDocument()
  })

  it('shows a Refund button for a completed payment received by the connected wallet', () => {
    const payments = [
      { id: 2n, from: THEM, to: ME, amount: '10', memo: '', status: 'Completed' },
    ]
    render(
      <PaymentHistory publicKey={ME} history={historyWith(payments)} onRefund={vi.fn()} refundingId={null} />,
    )
    expect(screen.getByText('Received')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /refund/i })).toBeInTheDocument()
  })

  it('hides the Refund button once a received payment has already been refunded', () => {
    const payments = [
      { id: 3n, from: THEM, to: ME, amount: '10', memo: '', status: 'Refunded' },
    ]
    render(
      <PaymentHistory publicKey={ME} history={historyWith(payments)} onRefund={vi.fn()} refundingId={null} />,
    )
    expect(screen.queryByRole('button', { name: /refund/i })).not.toBeInTheDocument()
  })
})
