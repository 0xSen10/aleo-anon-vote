#!/usr/bin/env bash
# 本地 leo run 验证脚本 —— 跑通 6 个 transition 的 happy path
#
# ⚠️ 注意：leo run 是本地无状态模拟，每次调用 mapping 从空开始
# （或从上次 outputs 续上，取决于 Leo 版本）。
# 这里只验证编译 + 单次执行能拿到符合预期的输出，不能验证
# "admin 检查依赖 init 已调过" 这类跨调用断言——那种需要 M2 部署到测试网才能验。

set -e

cd "$(dirname "$0")"

# 用官方例子里的两个 well-known dev 地址（公开，无所谓）
ADMIN="aleo1rhgdu77hgyqd3xjj8ucu3jj9r2krwz6mnzyd80gncr5fxcwlh5rsvzp9px"
ALICE="aleo1kkk52quhnxgn2nfrcd9jqk7c9x27c23f2wvw7fyzcze56yahvcgszgttu2"
PID="100field"

echo "=== 1. init($ADMIN) ==="
leo run init "$ADMIN"

echo "=== 2. open_proposal($PID) ==="
leo run open_proposal "$PID"

echo "=== 3. issue_ticket($ALICE, $PID) ==="
TICKET_JSON=$(leo run issue_ticket "$ALICE" "$PID" 2>&1 | grep -A 5 '_nonce' | head -7 || true)
echo "ticket output:"
echo "$TICKET_JSON"

# vote_yes / vote_no / close_proposal 需要 ticket record 的具体值
# 拿到上一步的 record JSON 后手动跑，这里先停在 issue_ticket
echo ""
echo "=== 编译验证完成，6 个 transition 应该都已就绪 ==="
echo "下一步：手动拷贝 ticket record 到 vote_yes 调用"
