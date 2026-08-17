import { useWallet } from './hooks/useWallet'
import { useBalance } from './hooks/useBalance'
import { WalletConnect } from './components/WalletConnect'
import { BalanceDisplay } from './components/BalanceDisplay'
import { SendPaymentForm } from './components/SendPaymentForm'
import './app.css'

function App() {
  const wallet = useWallet()
  const balanceState = useBalance(wallet.publicKey)

  const handleSend = ({ destination, amount }) => {
    // Wired up to a real transaction in the next step.
    console.log('send', destination, amount)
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
            pending={false}
            onSend={handleSend}
          />
        </>
      )}
    </>
  )
}

export default App
