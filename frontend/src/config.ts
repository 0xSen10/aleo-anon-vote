// 提案元数据（方案 C：前端 hardcode，不上链）。
// pid 必须与链上使用的 field 值一致。

export interface ProposalMeta {
  pid: string
  title: string
  description: string
}

export const PROPOSALS: ProposalMeta[] = [
  {
    pid: '100field',
    title: '提案 #100：是否启用社区金库季度拨款',
    description: '示例提案——白名单成员可投 yes/no，链上只记总票数，不暴露谁投了什么。',
  },
  {
    pid: '200field',
    title: '提案 #200：是否上线隐私转账功能',
    description: '演示提案——admin 已为自己发券，连接 admin 钱包后可在此投票。',
  },
]

export function findProposal(pid: string): ProposalMeta | undefined {
  return PROPOSALS.find((p) => p.pid === pid)
}
