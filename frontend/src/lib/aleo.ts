// 与 Aleo testnet 交互的只读封装。
// 读 mapping 直接走 explorer REST API（与 `leo query` 同一端点），
// 不需要重型 WASM SDK——投票交易才需要 SDK（见 M4）。

export const PROGRAM = 'anon_vote.aleo'
export const ENDPOINT = 'https://api.explorer.provable.com/v1'
export const NETWORK = 'testnet'

const base = `${ENDPOINT}/${NETWORK}`

/**
 * 读取一个 mapping 的值。未设置的 key 返回 null。
 * 端点：/testnet/program/{program}/mapping/{mapping}/{key}
 */
export async function getMapping(
  mapping: string,
  key: string,
): Promise<string | null> {
  const url = `${base}/program/${PROGRAM}/mapping/${mapping}/${key}`
  const res = await fetch(url)
  if (!res.ok) {
    // 404 = mapping/key 不存在 → 视为未设置
    if (res.status === 404) return null
    throw new Error(`查询 ${mapping}[${key}] 失败: HTTP ${res.status}`)
  }
  const text = (await res.json()) as string | null
  // API 对未设置的 key 可能返回字符串 "null"
  if (text == null || text === 'null') return null
  return text
}

/** 把 "100u64" / "100field" 这类带类型后缀的值解析成数字。 */
export function parseNumeric(v: string | null): number {
  if (v == null) return 0
  const m = v.match(/^(\d+)/)
  return m ? Number(m[1]) : 0
}

/** 把 "true"/"false" 解析成 bool。 */
export function parseBool(v: string | null): boolean {
  return v === 'true'
}

export interface ProposalState {
  pid: string
  open: boolean
  votersRegistered: number
  votesCast: number
  tallyYes: number
  tallyNo: number
}

/** 一次性拉取某个提案的完整公开状态。 */
export async function getProposalState(pid: string): Promise<ProposalState> {
  const [open, vr, vc, yes, no] = await Promise.all([
    getMapping('proposal_open', pid),
    getMapping('voters_registered', pid),
    getMapping('votes_cast', pid),
    getMapping('tally_yes', pid),
    getMapping('tally_no', pid),
  ])
  return {
    pid,
    open: parseBool(open),
    votersRegistered: parseNumeric(vr),
    votesCast: parseNumeric(vc),
    tallyYes: parseNumeric(yes),
    tallyNo: parseNumeric(no),
  }
}

/** 读取当前 admin 地址。 */
export async function getAdmin(): Promise<string | null> {
  return getMapping('admin_addr', '0u8')
}
