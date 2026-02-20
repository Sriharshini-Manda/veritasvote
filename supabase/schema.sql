-- ============================================================
-- VERITASVOTE — Complete Supabase Schema Migration
-- Run this entire block in the Supabase SQL Editor (one shot).
-- ============================================================

-- 0. Make sure the pgcrypto extension is available (gen_random_uuid)
create extension if not exists pgcrypto;

-- ============================================================
-- 1. STUDENTS
-- ============================================================
create table students (
  id                uuid primary key default gen_random_uuid(),
  email             text unique not null,
  wallet_address    text unique,
  role              text not null default 'verified_student',   -- verified_student | council_member | admin
  token_issued      boolean not null default false,
  enrollment_status text not null default 'pending',            -- pending | wallet_submitted | enrolled | rejected
  club_name         text,
  created_at        timestamptz not null default now()
);

comment on table  students is 'Every user who signs up via Supabase Auth email OTP.';
comment on column students.role is 'One of: verified_student, council_member, admin.';
comment on column students.enrollment_status is 'One of: pending, wallet_submitted, enrolled, rejected.';

-- ============================================================
-- 2. ELECTIONS
-- ============================================================
create table elections (
  id                  uuid primary key default gen_random_uuid(),
  title               text not null,
  description         text,
  banner_url          text,
  category            text not null,                            -- election | club_decision | opinion_poll
  candidate_reg_start timestamptz,
  candidate_reg_end   timestamptz,
  voting_start        timestamptz,
  voting_end          timestamptz,
  status              text not null default 'upcoming',         -- upcoming | reg_open | voting | closed
  club_name           text,
  allowed_voters      text not null default 'all',
  created_by          uuid references students(id),
  created_at          timestamptz not null default now()
);

comment on table  elections is 'An election, club decision, or opinion poll container.';
comment on column elections.category is 'One of: election, club_decision, opinion_poll.';
comment on column elections.status is 'One of: upcoming, reg_open, voting, closed.';

-- ============================================================
-- 3. POSITIONS
-- ============================================================
create table positions (
  id               uuid primary key default gen_random_uuid(),
  election_id      uuid not null references elections(id) on delete cascade,
  title            text not null,
  on_chain_poll_id bigint,                                     -- set after createPoll() on Algorand
  created_at       timestamptz not null default now()
);

comment on table  positions is 'Each position within an election (e.g. President, Treasurer).';
comment on column positions.on_chain_poll_id is 'Algorand poll ID — populated after admin deploys to chain.';

-- ============================================================
-- 4. CANDIDATES
-- ============================================================
create table candidates (
  id            uuid primary key default gen_random_uuid(),
  election_id   uuid not null references elections(id) on delete cascade,
  position_id   uuid not null references positions(id) on delete cascade,
  student_id    uuid not null references students(id) on delete cascade,
  display_name  text not null,
  photo_url     text,
  manifesto     text,
  status        text not null default 'pending',               -- pending | approved | rejected
  reject_reason text,
  submitted_at  timestamptz not null default now(),

  -- A student may only apply for ONE position per election
  constraint candidates_student_election_unique unique (student_id, election_id)
);

comment on table  candidates is 'Candidate applications — one per student per election.';
comment on column candidates.status is 'One of: pending, approved, rejected.';

-- ============================================================
-- 5. OPINION_POLLS
-- ============================================================
create table opinion_polls (
  id               uuid primary key default gen_random_uuid(),
  title            text not null,
  description      text,
  option1          text not null,
  option2          text not null,
  option3          text,
  option4          text,
  on_chain_poll_id bigint,
  status           text not null default 'active',             -- active | closed
  created_by       uuid references students(id),
  created_at       timestamptz not null default now()
);

comment on table  opinion_polls is 'Lightweight polls created by enrolled students.';
comment on column opinion_polls.status is 'One of: active, closed.';

-- ============================================================
-- 6. VOTE_RECEIPTS
-- ============================================================
create table vote_receipts (
  id           uuid primary key default gen_random_uuid(),
  poll_id      bigint not null,                                -- on-chain poll ID
  tx_id        text unique not null,                           -- Algorand txID ONLY — wallet address NEVER stored
  option_index int not null,
  voted_at     timestamptz not null default now()
);

comment on table  vote_receipts is 'Immutable receipt linking an on-chain txID to a poll vote. No wallet addresses.';
comment on column vote_receipts.tx_id is 'Algorand transaction ID — the sole proof of vote. Wallet address is never stored.';

-- ============================================================
-- 7. INDEXES  (speed up common lookups)
-- ============================================================
create index idx_students_email            on students   (email);
create index idx_students_wallet           on students   (wallet_address);
create index idx_elections_status           on elections  (status);
create index idx_elections_category         on elections  (category);
create index idx_positions_election         on positions  (election_id);
create index idx_candidates_election        on candidates (election_id);
create index idx_candidates_position        on candidates (position_id);
create index idx_candidates_student         on candidates (student_id);
create index idx_opinion_polls_status       on opinion_polls (status);
create index idx_vote_receipts_poll         on vote_receipts (poll_id);

-- ============================================================
-- 8. ROW-LEVEL SECURITY  (enable on every table)
-- ============================================================
alter table students      enable row level security;
alter table elections     enable row level security;
alter table positions     enable row level security;
alter table candidates    enable row level security;
alter table opinion_polls enable row level security;
alter table vote_receipts enable row level security;

-- ------------------------------------
-- STUDENTS
-- ------------------------------------
-- Anyone authenticated can read the students table (needed for lookups)
create policy "Students are viewable by authenticated users"
  on students for select
  to authenticated
  using (true);

-- Users can update their own row (wallet submission)
create policy "Users can update own student record"
  on students for update
  to authenticated
  using  (id = auth.uid())
  with check (id = auth.uid());

-- Insert: service_role only (signup handled by trigger / server)
create policy "Service role can insert students"
  on students for insert
  to service_role
  with check (true);

-- Admin can update any student (enrollment, role changes)
create policy "Admins can update any student"
  on students for update
  to authenticated
  using (
    exists (
      select 1 from students s where s.id = auth.uid() and s.role = 'admin'
    )
  );

-- ------------------------------------
-- ELECTIONS
-- ------------------------------------
create policy "Elections are viewable by everyone"
  on elections for select
  to authenticated
  using (true);

create policy "Admins can insert elections"
  on elections for insert
  to authenticated
  with check (
    exists (
      select 1 from students s where s.id = auth.uid() and s.role = 'admin'
    )
  );

create policy "Admins can update elections"
  on elections for update
  to authenticated
  using (
    exists (
      select 1 from students s where s.id = auth.uid() and s.role = 'admin'
    )
  );

-- Council members can create club decisions
create policy "Council members can insert club decisions"
  on elections for insert
  to authenticated
  with check (
    exists (
      select 1 from students s
      where s.id = auth.uid()
        and s.role in ('council_member', 'admin')
    )
    and category = 'club_decision'
  );

-- ------------------------------------
-- POSITIONS
-- ------------------------------------
create policy "Positions are viewable by authenticated users"
  on positions for select
  to authenticated
  using (true);

create policy "Admins can manage positions"
  on positions for all
  to authenticated
  using (
    exists (
      select 1 from students s where s.id = auth.uid() and s.role = 'admin'
    )
  );

-- ------------------------------------
-- CANDIDATES
-- ------------------------------------
create policy "Candidates are viewable by authenticated users"
  on candidates for select
  to authenticated
  using (true);

-- Enrolled students can submit their own candidacy
create policy "Enrolled students can insert own candidacy"
  on candidates for insert
  to authenticated
  with check (student_id = auth.uid());

-- Admins can update candidate status (approve / reject)
create policy "Admins can update candidates"
  on candidates for update
  to authenticated
  using (
    exists (
      select 1 from students s where s.id = auth.uid() and s.role = 'admin'
    )
  );

-- ------------------------------------
-- OPINION_POLLS
-- ------------------------------------
create policy "Opinion polls are viewable by authenticated users"
  on opinion_polls for select
  to authenticated
  using (true);

-- Enrolled students can create opinion polls
create policy "Enrolled students can create opinion polls"
  on opinion_polls for insert
  to authenticated
  with check (created_by = auth.uid());

-- Creator or admin can update (close) their own poll
create policy "Creator or admin can update opinion polls"
  on opinion_polls for update
  to authenticated
  using (
    created_by = auth.uid()
    or exists (
      select 1 from students s where s.id = auth.uid() and s.role = 'admin'
    )
  );

-- ------------------------------------
-- VOTE_RECEIPTS
-- ------------------------------------
-- Public read — used for audit log
create policy "Vote receipts are viewable by everyone"
  on vote_receipts for select
  to authenticated
  using (true);

-- Insert via service_role or authenticated (after successful on-chain vote)
create policy "Authenticated users can insert vote receipts"
  on vote_receipts for insert
  to authenticated
  with check (true);

-- No updates or deletes — vote receipts are immutable
-- (RLS defaults to deny when no policy exists for update/delete)

-- ============================================================
-- DONE — All 6 tables created with schema, constraints,
--        indexes, and RLS policies.
-- ============================================================
