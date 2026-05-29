import { Link } from 'react-router-dom'
import { PROPOSALS } from '../config'

export default function Home() {
  return (
    <div>
      <h1>提案列表</h1>
      <p className="muted">
        选择一个提案查看实时投票结果。投票需要管理员发放的投票券（M4 接入）。
      </p>
      <div className="card-list">
        {PROPOSALS.map((p) => (
          <div key={p.pid} className="card">
            <h3>{p.title}</h3>
            <p className="muted">{p.description}</p>
            <div className="card-actions">
              <Link to={`/vote/${p.pid}`} className="btn">
                去投票
              </Link>
              <Link to={`/results/${p.pid}`} className="btn ghost">
                查看结果
              </Link>
              <code className="pid">{p.pid}</code>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
