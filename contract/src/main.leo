// anon_vote.aleo
//
// 匿名投票合约：admin 给白名单地址发 ticket（record），voter 用 ticket
// 投 yes/no。链上只能看到总票数，看不到 ticket owner 是谁。
//
// 隐私模型：
// - 投票者身份隐藏（vote_yes / vote_no 把 ticket 作为 private 输入消费）
// - 单笔投票选择可被 tally diff 推断（但关联不到具体地址）
// - 白名单地址公开（issue_ticket 是公开调用）

program anon_vote.aleo {

    // ===== Record =====

    record VoteTicket {
        owner: address,
        pid: field,
    }

    // ===== Internal struct (用于复合哈希 key) =====

    struct VoterKey {
        pid: field,
        voter: address,
    }

    // ===== Public storage =====

    mapping admin_addr:        u8    => address;
    mapping initialized:       u8    => bool;
    mapping proposal_open:     field => bool;
    mapping registered:        field => bool;
    mapping voters_registered: field => u64;
    mapping votes_cast:        field => u64;
    mapping tally_yes:         field => u64;
    mapping tally_no:          field => u64;

    // ===== 1. init =====
    // 任何人都能调，但只能成功一次（先到先得设定 admin）。

    fn init(public new_admin: address) -> Final {
        return final {
            let already: bool = Mapping::get_or_use(initialized, 0u8, false);
            assert_eq(already, false);
            Mapping::set(initialized, 0u8, true);
            Mapping::set(admin_addr, 0u8, new_admin);
        };
    }

    // ===== 2. open_proposal (仅 admin) =====

    fn open_proposal(public pid: field) -> Final {
        let caller: address = self.caller;
        return final {
            let admin: address = Mapping::get(admin_addr, 0u8);
            assert_eq(caller, admin);
            let already_open: bool = Mapping::get_or_use(proposal_open, pid, false);
            assert_eq(already_open, false);
            Mapping::set(proposal_open,     pid, true);
            Mapping::set(voters_registered, pid, 0u64);
            Mapping::set(votes_cast,        pid, 0u64);
            Mapping::set(tally_yes,         pid, 0u64);
            Mapping::set(tally_no,          pid, 0u64);
        };
    }

    // ===== 3. close_proposal (仅 admin) =====

    fn close_proposal(public pid: field) -> Final {
        let caller: address = self.caller;
        return final {
            let admin: address = Mapping::get(admin_addr, 0u8);
            assert_eq(caller, admin);
            let is_open: bool = Mapping::get_or_use(proposal_open, pid, false);
            assert_eq(is_open, true);
            Mapping::set(proposal_open, pid, false);
        };
    }

    // ===== 4. issue_ticket (仅 admin, 提案开放, 未给该 voter 发过) =====

    fn issue_ticket(
        public voter: address,
        public pid:   field,
    ) -> (VoteTicket, Final) {
        let caller:  address = self.caller;
        let reg_key: field   = BHP256::hash_to_field(VoterKey { pid: pid, voter: voter });
        let ticket:  VoteTicket = VoteTicket { owner: voter, pid: pid };
        return (ticket, final {
            let admin: address = Mapping::get(admin_addr, 0u8);
            assert_eq(caller, admin);
            let is_open: bool = Mapping::get_or_use(proposal_open, pid, false);
            assert_eq(is_open, true);
            let already: bool = Mapping::get_or_use(registered, reg_key, false);
            assert_eq(already, false);
            Mapping::set(registered, reg_key, true);
            let cur: u64 = Mapping::get_or_use(voters_registered, pid, 0u64);
            Mapping::set(voters_registered, pid, cur + 1u64);
        });
    }

    // ===== 5a. vote_yes (消费 ticket → nullifier 防双投) =====

    fn vote_yes(ticket: VoteTicket) -> Final {
        let pid: field = ticket.pid;
        return final {
            let is_open: bool = Mapping::get_or_use(proposal_open, pid, false);
            assert_eq(is_open, true);
            let cur: u64 = Mapping::get_or_use(tally_yes, pid, 0u64);
            Mapping::set(tally_yes, pid, cur + 1u64);
            let cast: u64 = Mapping::get_or_use(votes_cast, pid, 0u64);
            Mapping::set(votes_cast, pid, cast + 1u64);
        };
    }

    // ===== 5b. vote_no =====

    fn vote_no(ticket: VoteTicket) -> Final {
        let pid: field = ticket.pid;
        return final {
            let is_open: bool = Mapping::get_or_use(proposal_open, pid, false);
            assert_eq(is_open, true);
            let cur: u64 = Mapping::get_or_use(tally_no, pid, 0u64);
            Mapping::set(tally_no, pid, cur + 1u64);
            let cast: u64 = Mapping::get_or_use(votes_cast, pid, 0u64);
            Mapping::set(votes_cast, pid, cast + 1u64);
        };
    }

    // ===== Constructor (prevent upgrades) =====

    @noupgrade
    constructor() {}
}
