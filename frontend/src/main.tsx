import React from 'react'
import ReactDOM from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import './index.css'
import AleoWalletProvider from './WalletContext'
import App from './App'
import Home from './pages/Home'
import Results from './pages/Results'
import Vote from './pages/Vote'
import Admin from './pages/Admin'

const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <Home /> },
      { path: 'results/:pid', element: <Results /> },
      { path: 'vote/:pid', element: <Vote /> },
      { path: 'admin', element: <Admin /> },
    ],
  },
])

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AleoWalletProvider>
      <RouterProvider router={router} />
    </AleoWalletProvider>
  </React.StrictMode>,
)
