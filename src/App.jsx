import { useWallet } from './hooks/useWallet'
import { useBalance } from './hooks/useBalance'
import { usePayment } from './hooks/usePayment'
import { WalletConnect } from './components/WalletConnect'
import { BalanceDisplay } from './components/BalanceDisplay'
import { SendPaymentForm } from './components/SendPaymentForm'
import './app.css'

function App() {
  const wallet = useWallet()
  const balanceState = useBalance(wallet.publicKey)
  const payment = usePayment(wallet.publicKey)

  const handleSend = async ({ destination, amount }) => {
    const response = await payment.send({ destination, amount })
    if (response) {
      balanceState.refresh()
    }
  }

  return (
    <>
      <h1>Simple Payment</h1>
      <WalletConnect wallet={wallet} />
      {wallet.publicKey && (
        <>
          <BalanceDisplay balanceState={balanceState} />
          <SendPaymentForm
            ownPublicKey={wallet.publicKey}
            balance={balanceState.balance}
            pending={payment.pending}
            onSend={handleSend}
          />
        </>
      )}
    </>
  )
}

export default App
