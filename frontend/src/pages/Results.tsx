import { useEffect, useState, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { getProposalState, type ProposalState } from '../lib/aleo'
import { findProposal } from '../config'

export default function Results() {
  const { pid } = useParams<{ pid: string }>()
  const meta = pid ? findProposal(pid) : undefined
  const [state, setState] = useState<ProposalState | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!pid) return
    setError(null)
    try {
      const s = await getProposalState(pid)
      setState(s)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [pid])

  // 首次加载 + 每 15s 轮询链上状态
  useEffect(() => {
    refresh()
    const t = setInterval(refresh, 15000)
    return () => clearInterval(t)
  }, [refresh])

  if (!pid) return <p>缺少提案 ID</p>

  const total = state ? state.tallyYes + state.tallyNo : 0
  const yesPct = total ? Math.round((state!.tallyYes / total) * 100) : 0
  const noPct = total ? 100 - yesPct : 0

  return (
    <div>
      <Link to="/" className="back">
        ← 返回列表
      </Link>
      <h1>{meta?.title ?? `提案 ${pid}`}</h1>
      {meta && <p className="muted">{meta.description}</p>}

      {loading && <p>正在读取链上状态…</p>}
      {error && <p className="error">读取失败：{error}</p>}

      {state && (
        <div className="results">
          <div className="status-row">
            <span className={`status ${state.open ? 'open' : 'closed'}`}>
              {state.open ? '投票进行中' : '已关闭'}
            </span>
            <span className="muted">
              已发券 {state.votersRegistered} · 已投票 {state.votesCast}
            </span>
          </div>

          <div className="bar-group">
            <div className="bar-label">
              <span>赞成 Yes</span>
              <span>{state.tallyYes} 票（{yesPct}%）</span>
            </div>
            <div className="bar">
              <div className="bar-fill yes" style={{ width: `${yesPct}%` }} />
            </div>

            <div className="bar-label">
              <span>反对 No</span>
              <span>{state.tallyNo} 票（{noPct}%）</span>
            </div>
            <div className="bar">
              <div className="bar-fill no" style={{ width: `${noPct}%` }} />
            </div>
          </div>

          <button className="btn ghost" onClick={refresh}>
            刷新
          </button>
        </div>
      )}
    </div>
  )
}
