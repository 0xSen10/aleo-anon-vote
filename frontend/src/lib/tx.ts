// 通过 Leo Wallet adapter 发交易的封装。
// 证明生成 + 广播由 Leo Wallet 插件负责（插件自带 proving 参数），
// 所以前端这条路不需要本地的 233MB inclusion key。

import {
  Transaction,
  WalletAdapterNetwork,
} from '@demox-labs/aleo-wallet-adapter-base'
import { PROGRAM } from './aleo'

// 默认手续费（microcredits）。各函数 finalize 体量不同，给足余量。
export const DEFAULT_FEE = 50_000 // 0.05 credit

export type RequestTx = (tx: unknown) => Promise<string>

/**
 * 构造并请求一笔交易，返回 tx id。
 * @param requestTransaction  来自 useWallet() 的方法
 * @param publicKey           已连接钱包地址
 * @param functionName        合约函数名
 * @param inputs              函数入参（字符串数组）
 * @param fee                 手续费（microcredits）
 */
export async function sendTx(
  requestTransaction: RequestTx,
  publicKey: string,
  functionName: string,
  inputs: string[],
  fee: number = DEFAULT_FEE,
): Promise<string> {
  const tx = Transaction.createTransaction(
    publicKey,
    WalletAdapterNetwork.TestnetBeta,
    PROGRAM,
    functionName,
    inputs,
    fee,
    false, // 公开手续费
  )
  return requestTransaction(tx)
}
