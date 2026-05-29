import { Link, Outlet } from 'react-router-dom'
import { WalletMultiButton } from '@demox-labs/aleo-wallet-adapter-reactui'

export default function App() {
  return (
    <div className="app">
      <header className="header">
        <Link to="/" className="logo">
          🗳️ Aleo 匿名投票
        </Link>
        <span className="badge">testnet</span>
        <Link to="/admin" className="nav-link">
          管理后台
        </Link>
        <div className="header-spacer" />
        <WalletMultiButton />
      </header>
      <main className="main">
        <Outlet />
      </main>
      <footer className="footer">
        合约 <code>anon_vote.aleo</code> · 链上只记总票数，投票者身份隐藏
      </footer>
    </div>
  )
}
