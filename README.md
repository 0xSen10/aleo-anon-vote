# Aleo 匿名投票 dApp (anon-vote)

> Aleo 101 Bootcamp · Task 3 —— 基于 Leo + React 的可交互隐私小应用

白名单成员对提案投 yes/no，**链上只能看到总票数，看不到谁投了什么**。投票者身份通过 Aleo 的 record 模型 + nullifier 天然隐藏。

---

## 隐私模型（诚实声明）

| 信息 | 是否公开 | 说明 |
|------|---------|------|
| 提案标题/描述 | 公开 | 前端 hardcode（方案 C） |
| 投票者身份 | **隐藏 ✅** | `vote_yes/vote_no` 把 ticket record 作为 private 输入消费，链上只留 nullifier |
| 单笔投票选择 | 可被 tally diff 推断 | 但**关联不到具体地址** |
| 白名单地址 | 公开 | `issue_ticket` 是公开调用，发券给谁会留在链上 |
| 总票数 | 公开 | 产品本身要展示的 |

> ⚠️ 这是"投票者匿名"，不是"投票全程保密"。完全隐藏选择需要 batch reveal / 同态 tally，超出 task3 范围。

---

## 链上部署（Aleo Testnet）

- **程序**：`anon_vote.aleo`
- **网络**：Aleo testnet（CLI `--network testnet`，即 Testnet Beta）
- **部署 tx**：`at1yrf4khlwregqhyd0wxyts2nd3g9pe6yq0gnkv93ea9xvhekv9srqkjst0a`
- **Leo 版本**：4.0.2

已在链上验证的调用：

| 调用 | 状态 | tx |
|------|------|-----|
| deploy | ✅ | `at1yrf4kh…vqjgpq` |
| init | ✅ | `at1v9qken…vruc7r` |
| open_proposal(100field) | ✅ | `at1gl309y…ytskh6` |
| issue_ticket | ✅ | 给 Alice / Bob / admin 发券 |
| **vote_yes** | ✅ | 经 Leo Wallet 提交，**链上 `tally_yes[100field] = 1`、`votes_cast = 1`** |

投票完整闭环已在浏览器经 Leo Wallet 跑通：连钱包 → `requestRecords` 读票券 → `vote_yes` 提交 → 链上计数 +1，投票者地址不上链。

---

## 合约接口（`contract/src/main.leo`）

```
record VoteTicket { owner, pid }          // 投票券（私有）

mapping admin_addr        u8    => address
mapping initialized       u8    => bool
mapping proposal_open     field => bool
mapping registered        field => bool   // 防同一 voter 重复发券
mapping voters_registered field => u64
mapping votes_cast        field => u64
mapping tally_yes         field => u64
mapping tally_no          field => u64
```

| 函数 | 调用者 | 作用 |
|------|--------|------|
| `init(new_admin)` | 任何人（仅一次） | 设定 admin，`initialized` 防重入 |
| `open_proposal(pid)` | admin | 开启提案 |
| `close_proposal(pid)` | admin | 关闭提案 |
| `issue_ticket(voter, pid)` | admin | 发券，`registered` 防重复 |
| `vote_yes(ticket)` | 持券人 | 投赞成，消费 ticket → nullifier 防双投 |
| `vote_no(ticket)` | 持券人 | 投反对 |

**隐私要点**：`vote_*` 的 `ticket` 是 private 输入，只有 `pid` 进 finalize 更新公开计数，ticket owner 不上链。

---

## 目录结构

```
aleo-anon-vote/
├── contract/            # Leo 合约
│   ├── src/main.leo
│   └── program.json
└── frontend/            # Vite + React + TS
    ├── src/
    │   ├── lib/aleo.ts  # 只读 mapping（纯 fetch，无需 WASM SDK）
    │   ├── lib/tx.ts    # 经 Leo Wallet 发交易
    │   ├── WalletContext.tsx
    │   ├── config.ts    # 提案元数据
    │   └── pages/{Home,Vote,Results,Admin}.tsx
    └── package.json
```

---

## 运行

### 合约

```bash
cd contract
leo build                       # 编译（Leo 4.0.2）
leo run init <admin_addr>       # 本地模拟
# 部署见 contract/.env 配置 PRIVATE_KEY / NETWORK / ENDPOINT
leo deploy --broadcast --network testnet
```

### 前端

```bash
cd frontend
npm install
npm run dev                     # http://localhost:5173
```

前端三个角色页：
- `/` 提案列表
- `/vote/:pid` 投票（连 Leo Wallet → 读券 → 投 yes/no）
- `/results/:pid` 实时结果（每 15s 轮询链上，柱状图）
- `/admin` 管理后台（open / issue_ticket / close）

---

## 技术栈

- **合约**：Leo 4.0.2，部署到 Aleo testnet
- **前端**：Vite + React 18 + TypeScript + react-router
- **钱包**：`@demox-labs/aleo-wallet-adapter`（Leo Wallet）
- **读链上状态**：直接 fetch Provable explorer REST API（`/testnet/program/<id>/mapping/<m>/<key>`），不需要重型 WASM SDK
- **发交易**：经 Leo Wallet 插件 `requestTransaction`，证明在插件侧生成

---

## Demo 截图

完整投票流程（连接 Leo Wallet → 读票券 → 投票 → 链上计数）：

| | |
|---|---|
| 首页提案列表（钱包已连接） | ![home](docs/screenshots/01-home-proposal-list.png) |
| 投票页·读取票券 | ![step1](docs/screenshots/02-vote-step1-get-ticket.png) |
| `requestRecords` 成功读到 VoteTicket | ![records](docs/screenshots/06-requestRecords-success.png) |
| 找到票券·投 Yes/No | ![step2](docs/screenshots/04-vote-step2-ticket-found.png) |
| 提交中·钱包生成 ZK 证明 | ![submitting](docs/screenshots/05-vote-submitting-zkproof.png) |
| 投票已提交 | ![submitted](docs/screenshots/07-vote-submitted.png) |

> 截图 `03-permission-not-granted-fallback.png` 记录了下方「已知问题 1」：`requestRecordPlaintexts` 权限受限时的报错，已改用 `requestRecords` 解决。

## 已知问题与处理

1. **前端自动读取 record**：`requestRecordPlaintexts` 受 Leo Wallet 权限模型限制会报 `Permission Not Granted`。
   **已解决**——改用 `requestRecords`（拿钱包索引的密文 record，权限更宽松，钱包内部解密签名），投票正常跑通。

2. **命令行投票需要 233MB inclusion proving key**，国内网络直连/代理均难稳定下载（服务器不支持断点续传）。
   因此 CLI 端到端的 `vote_*` 未走 CLI，改用前端 Leo Wallet 路径（插件自带 proving 参数），已成功上链。

---

## License

MIT
