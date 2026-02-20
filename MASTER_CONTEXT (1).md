# 🧠 VERITASVOTE — MASTER CONTEXT FILE
### Paste this at the start of EVERY new AI session before writing any code.
### This project was built from scratch — do NOT clone or reference any external template repository.

---

## WHAT WE ARE BUILDING

A **Campus Voting Platform** called **VeritasVote** — a hybrid Web2 + Web3 application where:
- Any student with a verified email and a submitted wallet can participate
- Each enrolled student votes exactly once per position (enforced on-chain)
- Vote counts are tamper-proof — stored in Algorand box storage, readable by anyone
- Admins CANNOT manipulate the voter list after the enrollment window closes
- The blockchain enforces this — not a UI restriction, not a database rule

**The anti-corruption core:** The enrollment window start and end timestamps are written permanently into the smart contract via `bootstrap()`. After the window closes, `enrollStudent()` is rejected by the Algorand network itself. No admin override. No bypass. Publicly verifiable on Testnet explorer.

**GitHub Repo:** https://github.com/kn1gh7cy6h3r/Veritasvote

---

## STRICT RULES FOR AI — READ BEFORE WRITING ANY CODE

1. **DO NOT clone or reference any external repository.** The project is built from scratch using AlgoKit scaffold only.
2. **DO NOT store vote counts in Supabase.** Vote counts live on-chain only. Read them via `getPoll()`.
3. **DO NOT store wallet addresses in vote_receipts.** Store txID only — never wallet address.
4. **DO NOT allow `enrollStudent()` outside the time window.** The contract enforces this — the UI must not pretend otherwise.
5. **DO NOT let a student apply for more than one position per election.** Unique constraint: `(student_id, election_id)` in candidates table.
6. **DO NOT skip the three-layer eligibility check** (email verified + enrolled on-chain + not already voted) before showing the Vote button.
7. **DO NOT change the tech stack.** Every technology listed below is locked.
8. **DO NOT implement delegation voting.** It is deferred to post-hackathon.
9. **DO NOT add a college email domain restriction.** Any valid email is accepted (hackathon scope).
10. **Build one layer at a time.** Never attempt two layers in one session.

---

## TECH STACK — LOCKED, DO NOT CHANGE

| Layer | Technology |
|---|---|
| Smart Contract | TEALScript (AlgoKit) |
| Contract Deploy | AlgoKit CLI |
| Network | Algorand Testnet |
| Frontend | React + Vite + TypeScript |
| Styling | TailwindCSS + shadcn/ui |
| Charts | Recharts |
| Wallet | @txnlab/use-wallet (Pera WalletConnect QR) |
| Chain SDK | @algorandfoundation/algokit-utils |
| Database | Supabase (PostgreSQL + Auth + Storage) |
| Auth | Supabase Email OTP |
| Hosting | Vercel |

**Wallet note:** Pera browser extension is discontinued. Wallet connection uses WalletConnect — clicking "Connect Wallet" shows a QR code the user scans with Pera Mobile. All transaction approvals happen on the user's phone.

---

## PROJECT FOLDER STRUCTURE

```
Veritasvote/
├── projects/
│   ├── veritasvote-contracts/
│   │   ├── contracts/
│   │   │   └── VeritasVote.algo.ts      ← MAIN CONTRACT FILE
│   │   ├── tests/
│   │   │   └── VeritasVote.test.ts
│   │   └── scripts/
│   │       ├── deploy.ts
│   │       └── createToken.ts
│   │
│   └── veritasvote-frontend/
│       └── src/
│           ├── components/
│           │   ├── WalletConnect.tsx
│           │   ├── StudentOnboarding.tsx
│           │   ├── PollCard.tsx
│           │   ├── CandidateCard.tsx
│           │   ├── EligibilityCheck.tsx
│           │   ├── ConfettiOverlay.tsx
│           │   ├── ElectionQRCode.tsx
│           │   └── admin/
│           │       ├── AdminDashboard.tsx
│           │       ├── ElectionManager.tsx
│           │       ├── CandidateReview.tsx
│           │       └── StudentEnrollment.tsx
│           ├── lib/
│           │   ├── supabase.ts          ← typed Supabase client + all DB helpers
│           │   └── algorand.ts          ← AlgoKit client + contract call helpers
│           ├── pages/
│           │   ├── Landing.tsx
│           │   ├── Onboard.tsx
│           │   ├── Polls.tsx
│           │   ├── Election.tsx          ← ballot page
│           │   ├── Results.tsx
│           │   ├── Audit.tsx
│           │   ├── EnrollmentTracker.tsx
│           │   └── Admin.tsx
│           └── App.tsx                  ← all routes defined here
├── .algokit.toml
└── README.md
```

---

## SMART CONTRACT — FULL SPECIFICATION

**File:** `VeritasVote.algo.ts`
**Class name:** `VeritasVote`
**Language:** TEALScript
**Framework:** AlgoKit

### Global State
```
enrollmentWindowStart : uint64   — set once at bootstrap, immutable forever after
enrollmentWindowEnd   : uint64   — set once at bootstrap, immutable forever after
pollCount             : uint64   — auto-incrementing poll ID
```

### Box Storage
```
enrolledVoters : Address          → boolean
polls          : uint64           → PollData
hasVoted       : bytes (8 + 32)   → boolean   (pollId as uint64 BE 8 bytes + wallet address 32 bytes)
```

### PollData Struct
```typescript
type PollData = {
  question      : string   // position title e.g. "President"
  option1       : string   // candidate name (last slot is always "Abstain")
  option2       : string
  option3       : string
  option4       : string   // "Abstain" if fewer than 4 real candidates
  votes1        : uint64
  votes2        : uint64
  votes3        : uint64
  votes4        : uint64
  startTime     : uint64
  endTime       : uint64
  requiredAsset : uint64   // VVOTE ASA ID
  creator       : Address
  isActive      : boolean
}
```

### Contract Methods

**`bootstrap(enrollStart: uint64, enrollEnd: uint64)`**
- Only callable by contract deployer
- Assert `enrollmentWindowStart == 0` — prevents calling twice
- Sets `enrollmentWindowStart` and `enrollmentWindowEnd` in global state
- These values are immutable after this call

**`enrollStudent(studentWallet: Address)`**
- Only callable by admin (contract creator)
- Assert `globals.latestTimestamp >= enrollmentWindowStart`
- Assert `globals.latestTimestamp <= enrollmentWindowEnd`
- Failure: transaction rejected with "Enrollment window is closed"
- Success: writes `enrolledVoters[studentWallet] = true`

**`createPoll(question, option1, option2, option3, option4, durationSeconds, requiredAssetId)`**
- Only callable by admin
- Stores new PollData into polls box at key = current `pollCount`
- Increments `pollCount`
- Returns the new poll's uint64 ID

**`castVote(pollId: uint64, optionIndex: uint64)`**
- Check 1: `enrolledVoters[sender]` must be true
- Check 2: `sender.assetBalance(poll.requiredAsset) >= 1`
- Check 3: `hasVoted[concat(itob(pollId), sender)]` must NOT exist
- Check 4: `poll.isActive == true` and `globals.latestTimestamp` within poll window
- Writes `hasVoted[concat(itob(pollId), sender)] = true`
- Increments appropriate votes counter based on optionIndex (1–4)

**`closePoll(pollId: uint64)`**
- Only callable by poll creator
- Sets `poll.isActive = false`

**`getPoll(pollId: uint64): PollData`** — @abi.readonly, zero fee
**`checkHasVoted(pollId: uint64, voter: Address): boolean`** — @abi.readonly, zero fee
**`checkIsEnrolled(wallet: Address): boolean`** — @abi.readonly, zero fee
**`getEnrollmentWindow(): {start: uint64, end: uint64}`** — @abi.readonly, zero fee

### Atomic Transaction Group Pattern (Critical)
```typescript
const group = algorand.newGroup()
positions.forEach((position) => {
  group.addAppCall({
    appId: BigInt(import.meta.env.VITE_APP_ID),
    method: 'castVote',
    args: [position.on_chain_poll_id, selections[position.id]]
  })
})
const result = await group.execute()
// result.transactions[i].txID → save each to vote_receipts
```
All castVote calls are in ONE atomic group. Either all succeed or all fail. Max 16 positions per election.

---

## VVOTE ASA (CAMPUS VOTE TOKEN)

- **Name:** VeritasVote
- **Symbol:** VVOTE
- **Total supply:** 10,000
- **Decimals:** 0
- **Manager + Clawback:** Admin wallet
- **Purpose:** Token gate — students must hold ≥ 1 VVOTE to cast any vote
- **Issued:** 1 VVOTE per student during enrollment (admin sends from admin wallet)

---

## SUPABASE DATABASE SCHEMA

### students
```sql
create table students (
  id                uuid primary key default gen_random_uuid(),
  email             text unique not null,
  wallet_address    text unique,
  role              text default 'verified_student', -- verified_student | council_member | admin
  token_issued      boolean default false,
  enrollment_status text default 'pending',           -- pending | wallet_submitted | enrolled | rejected
  club_name         text,
  created_at        timestamp default now()
);
```

### elections
```sql
create table elections (
  id                  uuid primary key default gen_random_uuid(),
  title               text not null,
  description         text,
  banner_url          text,
  category            text not null, -- election | club_decision | opinion_poll
  candidate_reg_start timestamp,
  candidate_reg_end   timestamp,
  voting_start        timestamp,
  voting_end          timestamp,
  status              text default 'upcoming', -- upcoming | reg_open | voting | closed
  club_name           text,
  allowed_voters      text default 'all',
  created_by          uuid references students(id),
  created_at          timestamp default now()
);
```

### positions
```sql
create table positions (
  id               uuid primary key default gen_random_uuid(),
  election_id      uuid references elections(id) on delete cascade,
  title            text not null,
  on_chain_poll_id bigint,
  created_at       timestamp default now()
);
```

### candidates
```sql
create table candidates (
  id            uuid primary key default gen_random_uuid(),
  election_id   uuid references elections(id) on delete cascade,
  position_id   uuid references positions(id) on delete cascade,
  student_id    uuid references students(id) on delete cascade,
  display_name  text not null,
  photo_url     text,
  manifesto     text,
  status        text default 'pending', -- pending | approved | rejected
  reject_reason text,
  submitted_at  timestamp default now(),
  unique (student_id, election_id)      -- one application per student per election
);
```

### opinion_polls
```sql
create table opinion_polls (
  id               uuid primary key default gen_random_uuid(),
  title            text not null,
  description      text,
  option1          text not null,
  option2          text not null,
  option3          text,
  option4          text,
  on_chain_poll_id bigint,
  status           text default 'active', -- active | closed
  created_by       uuid references students(id),
  created_at       timestamp default now()
);
```

### vote_receipts
```sql
create table vote_receipts (
  id           uuid primary key default gen_random_uuid(),
  poll_id      bigint not null,
  tx_id        text unique not null, -- Algorand txID ONLY — wallet address NEVER stored
  option_index int not null,
  voted_at     timestamp default now()
);
```

---

## PERMISSION SYSTEM

| Action | verified_student | council_member | admin |
|---|---|---|---|
| Submit wallet | ✓ | ✓ | ✓ |
| Register as candidate | ✓ | ✓ | ✓ |
| Create Opinion Poll | ✓ (enrolled + VVOTE) | ✓ | ✓ |
| Create Club Decision | ✗ | ✓ | ✓ |
| Create Election | ✗ | ✗ | ✓ |
| Approve / reject candidates | ✗ | ✗ | ✓ |
| Deploy election to chain | ✗ | ✗ | ✓ |
| Enroll students on-chain | ✗ | ✗ | ✓ (window only) |
| Close own poll | ✗ | own only | ✓ |
| View audit log / tracker | public | public | public |

**Enforcement:**
- Role → Supabase RLS
- Enrollment + voting → Smart contract
- Admin UI guard → `connectedWallet === import.meta.env.VITE_ADMIN_WALLET`

---

## THREE POLL CATEGORIES — DETAIL

### 1. Student Council Election
- Creator: Admin only
- Candidate options: pulled from approved candidates in DB for each position
- Structure: One on-chain poll per position, all grouped under one election record in Supabase
- Voters: All enrolled students with VVOTE
- Ballot: Multi-step (one position per screen), submitted as atomic group
- "Abstain" is auto-added as the last option on every position

### 2. Club Decision
- Creator: council_member or admin
- Options: Admin/creator enters free text options (2–4)
- Voters: Students where `students.club_name` matches `elections.club_name` — Supabase filter
- Ballot: Single question, standard vote UI
- Note: Club scoping is enforced by Supabase RLS only, not on-chain

### 3. Opinion Poll
- Creator: Any enrolled student who holds VVOTE (verified + enrolled + has token)
- Options: Creator enters free text options (2–4)
- Voters: All enrolled students with VVOTE
- Creator can close their own poll early via `closePoll()`

---

## COMPLETE USER FLOWS

### Student Onboarding
1. Visit VeritasVote → click Sign Up
2. Enter any valid email → Supabase sends OTP
3. Enter OTP → email verified
4. Click Connect Wallet → WalletConnect QR appears → scan with Pera Mobile
5. Click Submit Wallet → wallet saved to students table, status = "wallet_submitted"
6. Admin sees wallet in panel → clicks Enroll (during window only)
7. Smart contract enrolls wallet, admin sends 1 VVOTE from admin wallet
8. Student status → "enrolled", token_issued = true
9. Student sees: "Enrolled ✓ — Ready to Vote"

### Candidate Registration
1. Admin creates election, defines positions
2. Admin sets candidate_reg_start and candidate_reg_end
3. Enrolled student navigates to "Stand for Election"
4. Selects election → selects one position (only one allowed per election)
5. Enters display name, uploads photo, writes manifesto → submits
6. Admin sees application in Candidate Review panel
7. Admin approves → candidate appears in the pool for that position
8. Admin rejects → rejection email sent with admin's reason
9. When all positions are ready → Admin clicks "Deploy to Chain"
10. System calls createPoll() for each position with approved candidates as options
11. on_chain_poll_id saved to positions table → election status → "voting"

### Voting (Election)
1. Student connects wallet on Polls page
2. Clicks election → EligibilityCheck component runs three checks:
   - Email verified? (Supabase session)
   - Enrolled on-chain? (checkIsEnrolled)
   - Already voted? (checkHasVoted for first position)
3. All pass → ballot opens
4. Step through positions (one screen each), select one candidate per position
5. Review screen shows all selections
6. Click "Submit Ballot" → Pera Mobile notification appears
7. Student approves → atomic group executes
8. All txIDs saved to vote_receipts (no wallet address)
9. Confetti animation + success screen with clickable txID links to AlgoExplorer

### Anti-Corruption Demo
1. Enrollment window passes (enrollmentWindowEnd timestamp is in the past)
2. Admin attempts to call enrollStudent() → smart contract asserts fail
3. Error returned: "Enrollment window is closed"
4. Enrollment Tracker page shows the exact window dates read from the contract
5. Anyone can verify on Testnet explorer — the dates are on-chain and immutable

---

## PAGES AND ROUTES

| Route | Component | Access |
|---|---|---|
| `/` | Landing.tsx | Everyone |
| `/onboard` | Onboard.tsx | Unauthenticated |
| `/polls` | Polls.tsx | Logged-in students |
| `/election/:id` | Election.tsx (ballot) | Enrolled + VVOTE |
| `/election/:id/results` | Results.tsx | Everyone |
| `/election/:id/audit` | Audit.tsx | Everyone |
| `/enrollment-status` | EnrollmentTracker.tsx | Everyone |
| `/admin` | Admin.tsx | Admin wallet only |
| `/admin/elections` | ElectionManager.tsx | Admin wallet only |
| `/admin/elections/:id/candidates` | CandidateReview.tsx | Admin wallet only |
| `/admin/students` | StudentEnrollment.tsx | Admin wallet only |

---

## ENVIRONMENT VARIABLES

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
VITE_APP_ID=           # Algorand App ID — filled after contract deploy
VITE_ASA_ID=           # VVOTE ASA ID — filled after token creation
VITE_ADMIN_WALLET=     # Deployer/admin wallet address
VITE_NETWORK=testnet
```

---

## KEY PACKAGES

### Contracts (in veritasvote-contracts)
```bash
npm install @algorandfoundation/tealscript
```

### Frontend (in veritasvote-frontend)
```bash
npm install @algorandfoundation/algokit-utils
npm install @txnlab/use-wallet
npm install @supabase/supabase-js
npm install react-router-dom
npm install recharts
npm install qrcode.react
npm install react-confetti
npm install papaparse @types/papaparse
npx shadcn-ui@latest init
npx shadcn-ui@latest add button card badge input dialog table tabs progress toast
```

---

## BUILD LAYERS — ONE FEATURE PER SESSION

| Layer | What | Who |
|---|---|---|
| L1 | AlgoKit scaffold + TEALScript contract skeleton (class + state + struct, no logic) | Person 1 |
| L2 | `bootstrap()` method | Person 1 |
| L3 | `enrollStudent()` method + time window enforcement | Person 1 |
| L4 | `createPoll()` method | Person 1 |
| L5 | `castVote()` method (all 4 checks) | Person 1 |
| L6 | All read-only methods | Person 1 |
| L7 | `closePoll()` + full contract tests | Person 1 |
| L8 | Deploy script + VVOTE ASA creation script | Person 1 |
| L9 | Supabase schema SQL (all 6 tables + RLS) | Person 2 |
| L10 | React + Vite frontend shell + routes + layout + navbar + dark mode | Person 2 |
| L11 | `lib/supabase.ts` + `lib/algorand.ts` — typed clients and all helper functions | Person 2 |
| L12 | WalletConnect component (Pera QR, connect/disconnect state) | Person 2 |
| L13 | Landing page (`/`) | Person 2 |
| L14 | Student Onboarding (`/onboard`) — email OTP + wallet submit | Person 2 |
| L15 | Poll Discovery page (`/polls`) — all categories, filter tabs | Person 3 |
| L16 | EligibilityCheck component (3-layer check UI) | Person 3 |
| L17 | Ballot page (`/election/:id`) — multi-step + atomic group submission | Person 3 |
| L18 | Results Dashboard (`/election/:id/results`) — Recharts + auto-refresh | Person 3 |
| L19 | Audit Log (`/election/:id/audit`) — txID table + AlgoExplorer links | Person 3 |
| L20 | Enrollment Window Tracker (`/enrollment-status`) | Person 3 |
| L21 | ConfettiOverlay component + ElectionQRCode component | Person 3 |
| L22 | Admin Dashboard (`/admin`) + wallet guard | Person 4 |
| L23 | Election Manager (`/admin/elections`) — create election + add positions | Person 4 |
| L24 | Candidate Review (`/admin/elections/:id/candidates`) — approve/reject + email | Person 4 |
| L25 | Student Enrollment panel (`/admin/students`) — CSV upload + enroll button | Person 4 |
| L26 | Vercel deploy config + `.env.example` + README.md | All |

**Critical path:** L1–L8 must complete before L11 can be finalized (App ID and ASA ID needed for env vars).

---

## TEAM TASK SPLIT

| Person | Branch | Owns |
|---|---|---|
| Person 1 | `person1-contract` | Smart contract, deploy, App ID, ASA ID |
| Person 2 | `person2-foundation` | Supabase schema, lib files, wallet connect, onboarding, landing |
| Person 3 | `person3-voting-ui` | Poll list, ballot, results, audit, enrollment tracker |
| Person 4 | `person4-admin` | Admin dashboard, election manager, candidate review, enrollment panel |

---

## FEATURES NOT IN SCOPE FOR HACKATHON

- Delegation voting (deferred)
- Email domain restriction (any email accepted)
- On-chain club voter scoping (Supabase only)
- More than 4 candidates per position
- More than 16 positions per election

---

*Paste this entire file at the start of every new AI session, then say exactly which Layer you want to build. Do not ask the AI to build more than one layer at a time.*
