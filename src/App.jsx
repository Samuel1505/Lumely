import { useWallet } from './hooks/useWallet'
import { WalletConnect } from './components/WalletConnect'
import './app.css'

function App() {
  const wallet = useWallet()

  return (
    <>
      <h1>Simple Payment</h1>
      <WalletConnect wallet={wallet} />
    </>
  )
}

export default App
