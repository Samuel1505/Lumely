import { useWallet } from './hooks/useWallet'
import { useBalance } from './hooks/useBalance'
import { WalletConnect } from './components/WalletConnect'
import { BalanceDisplay } from './components/BalanceDisplay'
import './app.css'

function App() {
  const wallet = useWallet()
  const balanceState = useBalance(wallet.publicKey)

  return (
    <>
      <h1>Simple Payment</h1>
      <WalletConnect wallet={wallet} />
      {wallet.publicKey && <BalanceDisplay balanceState={balanceState} />}
    </>
  )
}

export default App
