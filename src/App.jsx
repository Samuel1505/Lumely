import { useState } from 'react'
import { useWallet } from './hooks/useWallet'
import { useBalance } from './hooks/useBalance'
import { useContractPayment } from './hooks/useContractPayment'
import { usePaymentHistory } from './hooks/usePaymentHistory'
import { usePaymentEvents } from './hooks/usePaymentEvents'
import { useRewardsPoints } from './hooks/useRewardsPoints'
import { WalletConnect } from './components/WalletConnect'
import { BalanceDisplay } from './components/BalanceDisplay'
import { SendPaymentForm } from './components/SendPaymentForm'
import { TransactionStatus } from './components/TransactionStatus'
import { PaymentHistory } from './components/PaymentHistory'
import { ActivityFeed } from './components/ActivityFeed'
import { RewardsCard } from './components/RewardsCard'
import './app.css'

function App() {
  const wallet = useWallet()
  const balanceState = useBalance(wallet.publicKey)
  const payment = useContractPayment(wallet.publicKey, wallet.signTransaction)
  const history = usePaymentHistory(wallet.publicKey)
  const events = usePaymentEvents()
  const rewardsState = useRewardsPoints(wallet.publicKey)
  const [refundingId, setRefundingId] = useState(null)

  const handleSend = async ({ destination, amount, memo }) => {
    const response = await payment.send({ destination, amount, memo })
    if (response) {
      balanceState.refresh()
      history.refresh()
      rewardsState.refresh()
    }
  }

  const handleRefund = async (id) => {
    setRefundingId(id.toString())
    try {
      await payment.refund(id)
      balanceState.refresh()
      history.refresh()
    } catch (err) {
      payment.reset()
      window.alert(err instanceof Error ? err.message : 'Refund failed.')
    } finally {
      setRefundingId(null)
    }
  }

  return (
    <>
      <h1>Lumenly</h1>
      <WalletConnect wallet={wallet} />
      {wallet.publicKey && !wallet.wrongNetwork && (
        <>
          <BalanceDisplay balanceState={balanceState} />
          <RewardsCard rewardsState={rewardsState} />
          <SendPaymentForm
            ownPublicKey={wallet.publicKey}
            balance={balanceState.balance}
            pending={payment.pending}
            onSend={handleSend}
          />
          <TransactionStatus
            status={payment.status}
            result={payment.result}
            error={payment.error}
            onDismiss={payment.reset}
          />
          <PaymentHistory
            publicKey={wallet.publicKey}
            history={history}
            onRefund={handleRefund}
            refundingId={refundingId}
          />
        </>
      )}
      <ActivityFeed events={events} />
    </>
  )
}

export default App
