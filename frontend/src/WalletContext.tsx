import { useMemo, type ReactNode } from 'react'
import { WalletProvider } from '@demox-labs/aleo-wallet-adapter-react'
import { WalletModalProvider } from '@demox-labs/aleo-wallet-adapter-reactui'
import { LeoWalletAdapter } from '@demox-labs/aleo-wallet-adapter-leo'
import {
  DecryptPermission,
  WalletAdapterNetwork,
} from '@demox-labs/aleo-wallet-adapter-base'
import { PROGRAM } from './lib/aleo'
import '@demox-labs/aleo-wallet-adapter-reactui/styles.css'

export default function AleoWalletProvider({ children }: { children: ReactNode }) {
  const wallets = useMemo(
    () => [new LeoWalletAdapter({ appName: 'Aleo 匿名投票' })],
    [],
  )

  return (
    <WalletProvider
      wallets={wallets}
      decryptPermission={DecryptPermission.AutoDecrypt}
      programs={[PROGRAM]}
      network={WalletAdapterNetwork.TestnetBeta}
    >
      <WalletModalProvider>{children}</WalletModalProvider>
    </WalletProvider>
  )
}
