import { useEffect, useState } from 'react'
import { useWallet } from '@demox-labs/aleo-wallet-adapter-react'
import { getAdmin } from '../lib/aleo'
import { sendTx, type RequestTx } from '../lib/tx'
import { PROPOSALS } from '../config'

type Status = { kind: 'idle' | 'pending' | 'ok' | 'err'; msg?: string }

export default function Admin() {
  const { publicKey, requestTransaction, connected } = useWallet()
  const [admin, setAdmin] = useState<string | null>(null)
  const [pid, setPid] = useState(PROPOSALS[0]?.pid ?? '100field')
  const [voter, setVoter] = useState('')
  const [status, setStatus] = useState<Status>({ kind: 'idle' })

  useEffect(() => {
    getAdmin().then(setAdmin).catch(() => setAdmin(null))
  }, [])

  const isAdmin =
    connected && publicKey && admin && publicKey === admin

  async function run(fn: string, inputs: string[]) {
    if (!publicKey || !requestTransaction) {
      setStatus({ kind: 'err', msg: '请先连接钱包' })
      return
    }
    setStatus({ kind: 'pending', msg: `提交 ${fn} 中…（钱包会弹窗生成证明）` })
    try {
      const id = await sendTx(
        requestTransaction as RequestTx,
        publicKey,
        fn,
        inputs,
      )
      setStatus({ kind: 'ok', msg: `已提交：${id}` })
    } catch (e) {
      setStatus({ kind: 'err', msg: (e as Error).message })
    }
  }

  return (
    <div>
      <h1>管理员后台</h1>
      <p className="muted">
        当前链上 admin：<code>{admin ?? '加载中…'}</code>
      </p>

      {!connected && <p className="error">请先在右上角连接钱包。</p>}
      {connected && !isAdmin && (
        <p className="error">
          当前钱包不是 admin，操作会被链上 finalize 拒绝（仅用于演示按钮）。
        </p>
      )}

      <section className="card">
        <h3>开启提案</h3>
        <div className="form-row">
          <input
            value={pid}
            onChange={(e) => setPid(e.target.value)}
            placeholder="提案 pid，如 100field"
          />
          <button className="btn" onClick={() => run('open_proposal', [pid])}>
            open_proposal
          </button>
        </div>
      </section>

      <section className="card">
        <h3>发放投票券</h3>
        <div className="form-row">
          <input
            value={voter}
            onChange={(e) => setVoter(e.target.value)}
            placeholder="投票者地址 aleo1…"
          />
          <button
            className="btn"
            onClick={() => run('issue_ticket', [voter, pid])}
            disabled={!voter}
          >
            issue_ticket
          </button>
        </div>
        <p className="muted small">发券给上方 pid 对应的提案。</p>
      </section>

      <section className="card">
        <h3>关闭提案</h3>
        <div className="form-row">
          <button className="btn ghost" onClick={() => run('close_proposal', [pid])}>
            close_proposal
          </button>
        </div>
      </section>

      {status.kind !== 'idle' && (
        <div className={`tx-status ${status.kind}`}>{status.msg}</div>
      )}
    </div>
  )
}
