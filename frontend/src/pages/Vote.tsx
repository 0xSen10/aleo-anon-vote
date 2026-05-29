import { useState, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useWallet } from '@demox-labs/aleo-wallet-adapter-react'
import {
  Transaction,
  WalletAdapterNetwork,
} from '@demox-labs/aleo-wallet-adapter-base'
import { PROGRAM } from '../lib/aleo'
import { DEFAULT_FEE } from '../lib/tx'
import { findProposal } from '../config'

type Status = { kind: 'idle' | 'loading' | 'pending' | 'ok' | 'err'; msg?: string }

// requestRecordPlaintexts 返回的 record 形状随钱包版本略有差异，
// 这里只取我们需要的字段，宽松解析。
interface WalletRecord {
  spent?: boolean
  recordName?: string
  data?: Record<string, unknown>
  // 其余字段（id/owner/plaintext…）整体透传给交易
  [k: string]: unknown
}

export default function Vote() {
  const { pid } = useParams<{ pid: string }>()
  const meta = pid ? findProposal(pid) : undefined
  const { publicKey, requestTransaction, requestRecordPlaintexts, connected } =
    useWallet()
  const [ticket, setTicket] = useState<WalletRecord | null>(null)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const [debug, setDebug] = useState<string | null>(null)
  const [manualRecord, setManualRecord] = useState('')

  // 从钱包拉取本提案对应的未花费 VoteTicket
  const findTicket = useCallback(async () => {
    if (!requestRecordPlaintexts || !pid) {
      setStatus({ kind: 'err', msg: '请先连接钱包' })
      return
    }
    setStatus({ kind: 'loading', msg: '正在从钱包读取票券…' })
    try {
      const records = (await requestRecordPlaintexts(PROGRAM)) as WalletRecord[]
      // 诊断：把读到的 record 概要打出来
      const summary = records.map((r) => ({
        name: r.recordName,
        spent: r.spent,
        pid: r.data?.pid,
      }))
      setDebug(
        `连接地址：${publicKey}\n读到 ${records.length} 条 ${PROGRAM} record：\n` +
          JSON.stringify(summary, null, 2),
      )
      console.log('[anon_vote] records:', records)

      const match = records.find((r) => {
        if (r.spent) return false
        const recPid = String(r.data?.pid ?? '').replace('.private', '').trim()
        return recPid === pid
      })
      if (!match) {
        setStatus({
          kind: 'err',
          msg: '没找到该提案的未花费票券。看下方诊断：当前账户名下没有 pid=' + pid + ' 的票券。',
        })
        return
      }
      setTicket(match)
      setStatus({ kind: 'idle' })
    } catch (e) {
      setStatus({ kind: 'err', msg: (e as Error).message })
    }
  }, [requestRecordPlaintexts, pid])

  async function castVote(choice: 'vote_yes' | 'vote_no') {
    if (!publicKey || !requestTransaction || !ticket) return
    setStatus({
      kind: 'pending',
      msg: '提交投票中…钱包会弹窗生成 ZK 证明（首次约需下载参数，请耐心等待）',
    })
    try {
      // 手动粘贴时 ticket={plaintext}, 传字符串；钱包读取时传 record 对象
      const recordInput =
        typeof ticket.plaintext === 'string' && Object.keys(ticket).length === 1
          ? (ticket.plaintext as string)
          : ticket
      const tx = Transaction.createTransaction(
        publicKey,
        WalletAdapterNetwork.TestnetBeta,
        PROGRAM,
        choice,
        [recordInput], // 把票券 record 作为 private 输入消费
        DEFAULT_FEE,
        false,
      )
      const id = await requestTransaction(tx)
      setStatus({ kind: 'ok', msg: `投票已提交：${id}` })
      setTicket(null)
    } catch (e) {
      setStatus({ kind: 'err', msg: (e as Error).message })
    }
  }

  if (!pid) return <p>缺少提案 ID</p>

  return (
    <div>
      <Link to="/" className="back">
        ← 返回列表
      </Link>
      <h1>{meta?.title ?? `提案 ${pid}`}</h1>
      {meta && <p className="muted">{meta.description}</p>}

      {!connected && <p className="error">请先在右上角连接 Leo 钱包。</p>}

      {connected && !ticket && (
        <section className="card">
          <h3>第一步：获取票券</h3>
          <p className="muted small">
            投票需要管理员发放的 VoteTicket。优先从钱包自动读取；若钱包权限受限
            读不到，可手动粘贴票券明文（从 Leo Wallet 的 Records 复制）。
          </p>
          <button className="btn" onClick={findTicket}>
            自动读取我的票券
          </button>
          <details style={{ marginTop: 14 }}>
            <summary className="muted small" style={{ cursor: 'pointer' }}>
              读不到？手动粘贴票券明文 record
            </summary>
            <textarea
              value={manualRecord}
              onChange={(e) => setManualRecord(e.target.value)}
              placeholder="{ owner: aleo1….private, pid: 100field.private, _nonce: …group.public, _version: 1u8.public }"
              rows={4}
              style={{
                width: '100%',
                marginTop: 10,
                background: '#0d1117',
                border: '1px solid var(--border)',
                borderRadius: 8,
                padding: 10,
                color: 'var(--text)',
                fontSize: 12,
                fontFamily: 'monospace',
              }}
            />
            <button
              className="btn ghost"
              style={{ marginTop: 8 }}
              disabled={!manualRecord.trim()}
              onClick={() => {
                setTicket({ plaintext: manualRecord.trim() } as WalletRecord)
                setStatus({ kind: 'idle' })
              }}
            >
              使用这张票券
            </button>
          </details>
        </section>
      )}

      {connected && ticket && (
        <section className="card">
          <h3>第二步：投票</h3>
          <p className="muted small">
            已找到票券 ✓ 投票会消费它（每张票只能投一次）。链上只记录票数，
            不会暴露你的地址。
          </p>
          <div className="form-row">
            <button className="btn" onClick={() => castVote('vote_yes')}>
              投赞成 Yes
            </button>
            <button className="btn no-btn" onClick={() => castVote('vote_no')}>
              投反对 No
            </button>
          </div>
        </section>
      )}

      {status.kind !== 'idle' && status.kind !== 'loading' && (
        <div
          className={`tx-status ${
            status.kind === 'pending' ? 'pending' : status.kind
          }`}
        >
          {status.msg}
        </div>
      )}
      {status.kind === 'loading' && <p className="muted">{status.msg}</p>}

      {debug && (
        <pre
          style={{
            marginTop: 16,
            padding: 12,
            background: '#0d1117',
            border: '1px solid var(--border)',
            borderRadius: 8,
            fontSize: 12,
            color: 'var(--muted)',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-all',
          }}
        >
          {debug}
        </pre>
      )}

      <p style={{ marginTop: 24 }}>
        <Link to={`/results/${pid}`} className="nav-link">
          查看实时结果 →
        </Link>
      </p>
    </div>
  )
}
