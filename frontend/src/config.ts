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
]

export function findProposal(pid: string): ProposalMeta | undefined {
  return PROPOSALS.find((p) => p.pid === pid)
}
