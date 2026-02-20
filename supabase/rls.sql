-- ============================================================
-- VERITASVOTE — Row-Level Security Policies
-- ============================================================
-- IMPORTANT SECURITY NOTE:
--   This app uses a HYBRID security model:
--     • Smart contract (Algorand) enforces enrollment, voting eligibility,
--       duplicate-vote prevention, and time windows.
--     • Frontend checks `connectedWallet === VITE_ADMIN_WALLET` for admin UI.
--     • Supabase RLS provides basic data-access control but is intentionally
--       PERMISSIVE — the contract is the real security layer.
--
-- Run this AFTER schema.sql has created all tables.
-- ============================================================

-- 0. Enable RLS on every table
-- ============================================================
alter table students      enable row level security;
alter table elections     enable row level security;
alter table positions     enable row level security;
alter table candidates    enable row level security;
alter table opinion_polls enable row level security;
alter table vote_receipts enable row level security;


-- ============================================================
-- 1. STUDENTS
-- ============================================================
-- Users can read their own row (profile, enrollment status, etc.)
create policy "Users can read own student record"
  on students for select
  to authenticated
  using (id = auth.uid());

-- Admin (service_role) can read all rows (enrollment panel, dashboard)
-- The frontend passes the service_role key for admin-only server calls.
create policy "Service role can read all students"
  on students for select
  to service_role
  using (true);

-- Users can update their own row (wallet submission, club_name)
create policy "Users can update own student record"
  on students for update
  to authenticated
  using  (id = auth.uid())
  with check (id = auth.uid());

-- Service role can insert (triggered on auth signup) and update any row
-- (admin enrollment status changes, role changes, token_issued flag)
create policy "Service role full access on students"
  on students for all
  to service_role
  using (true)
  with check (true);


-- ============================================================
-- 2. ELECTIONS
-- ============================================================
-- All authenticated users can browse elections
create policy "Authenticated users can read elections"
  on elections for select
  to authenticated
  using (true);

-- Only admin can create / update elections.
-- Admin check is enforced on the frontend via wallet address;
-- here we allow service_role which is used by admin server calls.
create policy "Service role can manage elections"
  on elections for all
  to service_role
  using (true)
  with check (true);

-- Permissive insert for authenticated (admin wallet verified on frontend)
create policy "Authenticated users can insert elections"
  on elections for insert
  to authenticated
  with check (true);

-- Permissive update for authenticated (admin wallet verified on frontend)
create policy "Authenticated users can update elections"
  on elections for update
  to authenticated
  using (true)
  with check (true);


-- ============================================================
-- 3. POSITIONS
-- ============================================================
-- All authenticated users can read positions
create policy "Authenticated users can read positions"
  on positions for select
  to authenticated
  using (true);

-- Admin manages positions (service_role for server calls)
create policy "Service role can manage positions"
  on positions for all
  to service_role
  using (true)
  with check (true);

-- Permissive insert/update for authenticated (admin wallet verified on frontend)
create policy "Authenticated users can insert positions"
  on positions for insert
  to authenticated
  with check (true);

create policy "Authenticated users can update positions"
  on positions for update
  to authenticated
  using (true)
  with check (true);


-- ============================================================
-- 4. CANDIDATES
-- ============================================================
-- Anyone authenticated can read approved candidates (for ballot display).
-- Pending / rejected are also readable so the student can see their own status.
create policy "Authenticated users can read candidates"
  on candidates for select
  to authenticated
  using (true);

-- Enrolled students can submit their own candidacy
create policy "Students can insert own candidacy"
  on candidates for insert
  to authenticated
  with check (student_id = auth.uid());

-- Only admin can update candidate status (approve / reject).
-- Admin wallet check is on the frontend; service_role used for server calls.
create policy "Service role can update candidates"
  on candidates for update
  to service_role
  using (true)
  with check (true);

-- Permissive update for authenticated (admin wallet verified on frontend)
create policy "Authenticated users can update candidates"
  on candidates for update
  to authenticated
  using (true)
  with check (true);


-- ============================================================
-- 5. OPINION_POLLS
-- ============================================================
-- All authenticated users can read opinion polls
create policy "Authenticated users can read opinion polls"
  on opinion_polls for select
  to authenticated
  using (true);

-- Enrolled students can create opinion polls (eligibility checked on frontend:
-- must be enrolled on-chain + hold VVOTE)
create policy "Authenticated users can insert opinion polls"
  on opinion_polls for insert
  to authenticated
  with check (created_by = auth.uid());

-- Creator can close their own poll; admin can close any poll.
-- Both checks happen on the frontend; RLS is permissive here.
create policy "Creator or admin can update opinion polls"
  on opinion_polls for update
  to authenticated
  using (created_by = auth.uid());

create policy "Service role can update opinion polls"
  on opinion_polls for update
  to service_role
  using (true)
  with check (true);


-- ============================================================
-- 6. VOTE_RECEIPTS
-- ============================================================
-- Public read — anyone authenticated can view the audit log
create policy "Authenticated users can read vote receipts"
  on vote_receipts for select
  to authenticated
  using (true);

-- Inserts should only happen after a successful on-chain vote.
-- The service_role is used by the backend to insert receipts.
create policy "Service role can insert vote receipts"
  on vote_receipts for insert
  to service_role
  with check (true);

-- Permissive insert for authenticated — the real duplicate-vote prevention
-- is enforced by the smart contract, not the database.
create policy "Authenticated users can insert vote receipts"
  on vote_receipts for insert
  to authenticated
  with check (true);

-- No update or delete policies — vote receipts are IMMUTABLE.
-- RLS defaults to deny when no policy exists for these operations.


-- ============================================================
-- DONE — RLS enabled on all 6 tables with permissive policies.
-- Real security is enforced by the Algorand smart contract.
-- ============================================================
