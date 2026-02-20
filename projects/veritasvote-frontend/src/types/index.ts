// ==========================================
// STRING UNION TYPES
// ==========================================

export type UserRole = 'verified_student' | 'council_member' | 'admin';
export type EnrollmentStatus = 'pending' | 'wallet_submitted' | 'enrolled' | 'rejected';
export type ElectionStatus = 'upcoming' | 'reg_open' | 'voting' | 'closed';
export type PollCategory = 'election' | 'club_decision' | 'opinion_poll';
export type CandidateStatus = 'pending' | 'approved' | 'rejected';

// ==========================================
// DATABASE TABLE INTERFACES
// ==========================================

export interface Student {
  id: string; // uuid
  email: string;
  full_name: string;
  wallet_address: string | null;
  role: UserRole;
  token_issued: boolean;
  enrollment_status: EnrollmentStatus;
  club_name: string | null;
  created_at: string;
}

export interface Election {
  id: string; // uuid
  title: string;
  description: string | null;
  banner_url: string | null;
  category: PollCategory;
  candidate_reg_start: string | null;
  candidate_reg_end: string | null;
  voting_start: string | null;
  voting_end: string | null;
  status: ElectionStatus;
  club_name: string | null;
  allowed_voters: string;
  created_by: string; // uuid
  created_at: string;
}

export interface Position {
  id: string; // uuid
  election_id: string; // uuid
  title: string;
  on_chain_poll_id: number | bigint | null;
  created_at: string;
}

export interface Candidate {
  id: string; // uuid
  election_id: string; // uuid
  position_id: string; // uuid
  student_id: string; // uuid
  display_name: string;
  photo_url: string | null;
  manifesto: string | null;
  status: CandidateStatus;
  reject_reason: string | null;
  submitted_at: string;
}

export interface OpinionPoll {
  id: string; // uuid
  title: string;
  description: string | null;
  option1: string;
  option2: string;
  option3: string | null;
  option4: string | null;
  on_chain_poll_id: number | bigint | null;
  status: 'active' | 'closed';
  created_by: string; // uuid
  created_at: string;
}

export interface VoteReceipt {
  id: string; // uuid
  poll_id: number | bigint;
  tx_id: string;
  option_index: number;
  voted_at: string;
}

// ==========================================
// ON-CHAIN COMPONENT INTERFACES
// ==========================================

export interface PollData {
  question: string;
  option1: string;
  option2: string;
  option3: string;
  option4: string;
  votes1: number | bigint;
  votes2: number | bigint;
  votes3: number | bigint;
  votes4: number | bigint;
  startTime: number | bigint;
  endTime: number | bigint;
  requiredAsset: number | bigint;
  creator: string;
  isActive: boolean;
}

export interface EnrollmentWindow {
  start: number;
  end: number;
}

// ==========================================
// UI & LOGIC INTERFACES
// ==========================================

export interface EligibilityStatus {
  emailVerified: boolean;
  enrolledOnChain: boolean;
  hasNotVoted: boolean;
}
