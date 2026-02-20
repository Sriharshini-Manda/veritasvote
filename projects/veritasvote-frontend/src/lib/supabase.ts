import { createClient } from '@supabase/supabase-js';
import type {
    Student,
    Election,
    Position,
    Candidate,
    OpinionPoll,
    VoteReceipt,
    EnrollmentStatus,
    ElectionStatus,
} from '../types';

// 1. Initialize Supabase client
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// 2. Helper Functions

// ==========================================
// STUDENTS
// ==========================================

export async function getStudentByEmail(email: string): Promise<Student | null> {
    const { data, error } = await supabase
        .from('students')
        .select('*')
        .eq('email', email)
        .single();

    if (error && error.code !== 'PGRST116') { // PGRST116 is "Relation not found" or "Result not found" (0 rows)
        console.error('Error fetching student:', error);
        return null;
    }

    return data as Student | null;
}

export async function getStudentByWallet(walletAddress: string): Promise<Student | null> {
    const { data, error } = await supabase
        .from('students')
        .select('*')
        .eq('wallet_address', walletAddress)
        .single();

    if (error && error.code !== 'PGRST116') {
        console.error('Error fetching student by wallet:', error);
        return null;
    }

    return data as Student | null;
}

export async function upsertStudent(data: Partial<Student>): Promise<Student> {
    const { data: result, error } = await supabase
        .from('students')
        .upsert(data)
        .select()
        .single();

    if (error) {
        throw new Error(`Error upserting student: ${error.message}`);
    }

    return result as Student;
}

export async function updateStudentWallet(email: string, walletAddress: string): Promise<void> {
    const { error } = await supabase
        .from('students')
        .update({
            wallet_address: walletAddress,
            enrollment_status: 'wallet_submitted'
        })
        .eq('email', email);

    if (error) {
        throw new Error(`Error updating student wallet: ${error.message}`);
    }
}

export async function updateEnrollmentStatus(walletAddress: string, status: EnrollmentStatus): Promise<void> {
    const { error } = await supabase
        .from('students')
        .update({ enrollment_status: status })
        .eq('wallet_address', walletAddress);

    if (error) {
        throw new Error(`Error updating enrollment status: ${error.message}`);
    }
}

export async function getPendingEnrollments(): Promise<Student[]> {
    const { data, error } = await supabase
        .from('students')
        .select('*')
        .eq('enrollment_status', 'wallet_submitted');

    if (error) {
        console.error('Error fetching pending enrollments:', error);
        return [];
    }

    return data as Student[];
}


// ==========================================
// ELECTIONS
// ==========================================

export async function getActiveElections(): Promise<Election[]> {
    const { data, error } = await supabase
        .from('elections')
        .select('*')
        .eq('status', 'voting'); // Assuming 'active' roughly translates to 'voting' status for now, or maybe 'reg_open' too? 
    // Prompt says "getActiveElections". Usually means currently running.
    // Let's broaden to 'voting' or 'reg_open' if that's what "active" implies in common contexts, 
    // but strictly 'voting' is usually what is meant by "active election" for voters.
    // However, for a list of things happening now, it might be safer to filter in UI or fetch all non-closed.
    // Let's stick to status 'voting' for now as the most direct interpretation.

    if (error) {
        console.error('Error fetching active elections:', error);
        return [];
    }

    return data as Election[];
}

export async function getAllElections(): Promise<Election[]> {
    const { data, error } = await supabase
        .from('elections')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error fetching all elections:', error);
        return [];
    }

    return data as Election[];
}

export async function getElectionById(id: string): Promise<Election | null> {
    const { data, error } = await supabase
        .from('elections')
        .select('*')
        .eq('id', id)
        .single();

    if (error) {
        console.error('Error fetching election by id:', error);
        return null;
    }

    return data as Election;
}

export async function createElection(data: Partial<Election>): Promise<Election> {
    const { data: result, error } = await supabase
        .from('elections')
        .insert(data)
        .select()
        .single();

    if (error) {
        throw new Error(`Error creating election: ${error.message}`);
    }

    return result as Election;
}

export async function updateElectionStatus(id: string, status: ElectionStatus): Promise<void> {
    const { error } = await supabase
        .from('elections')
        .update({ status })
        .eq('id', id);

    if (error) {
        throw new Error(`Error updating election status: ${error.message}`);
    }
}


// ==========================================
// POSITIONS
// ==========================================

export async function getPositionsByElection(electionId: string): Promise<Position[]> {
    const { data, error } = await supabase
        .from('positions')
        .select('*')
        .eq('election_id', electionId);

    if (error) {
        console.error('Error fetching positions:', error);
        return [];
    }

    return data as Position[];
}

export async function createPosition(data: Partial<Position>): Promise<Position> {
    const { data: result, error } = await supabase
        .from('positions')
        .insert(data)
        .select()
        .single();

    if (error) {
        throw new Error(`Error creating position: ${error.message}`);
    }

    return result as Position;
}

export async function updatePositionPollId(positionId: string, pollId: number): Promise<void> {
    const { error } = await supabase
        .from('positions')
        .update({ on_chain_poll_id: pollId })
        .eq('id', positionId);

    if (error) {
        throw new Error(`Error updating position poll id: ${error.message}`);
    }
}


// ==========================================
// CANDIDATES
// ==========================================

export async function getCandidatesByPosition(positionId: string): Promise<Candidate[]> {
    const { data, error } = await supabase
        .from('candidates')
        .select('*')
        .eq('position_id', positionId);

    if (error) {
        console.error('Error fetching candidates:', error);
        return [];
    }

    return data as Candidate[];
}

export async function getApprovedCandidates(positionId: string): Promise<Candidate[]> {
    const { data, error } = await supabase
        .from('candidates')
        .select('*')
        .eq('position_id', positionId)
        .eq('status', 'approved');

    if (error) {
        console.error('Error fetching approved candidates:', error);
        return [];
    }

    return data as Candidate[];
}

export async function submitCandidacy(data: Partial<Candidate>): Promise<Candidate> {
    const { data: result, error } = await supabase
        .from('candidates')
        .insert(data)
        .select()
        .single();

    if (error) {
        throw new Error(`Error submitting candidacy: ${error.message}`);
    }

    return result as Candidate;
}

export async function updateCandidateStatus(id: string, status: 'approved' | 'rejected', reason?: string): Promise<void> {
    const updateData: any = { status };
    if (reason) {
        updateData.reject_reason = reason;
    }

    const { error } = await supabase
        .from('candidates')
        .update(updateData)
        .eq('id', id);

    if (error) {
        throw new Error(`Error updating candidate status: ${error.message}`);
    }
}

export async function hasStudentApplied(studentId: string, electionId: string): Promise<boolean> {
    const { data, error } = await supabase
        .from('candidates')
        .select('id')
        .eq('student_id', studentId)
        .eq('election_id', electionId)
        .single();

    if (error && error.code === 'PGRST116') {
        return false;
    }

    if (error) {
        console.error('Error checking student application:', error);
        return false;
    }

    return !!data;
}


// ==========================================
// OPINION POLLS
// ==========================================

export async function getActiveOpinionPolls(): Promise<OpinionPoll[]> {
    const { data, error } = await supabase
        .from('opinion_polls')
        .select('*')
        .eq('status', 'active');

    if (error) {
        console.error('Error fetching active opinion polls:', error);
        return [];
    }

    return data as OpinionPoll[];
}

export async function createOpinionPoll(data: Partial<OpinionPoll>): Promise<OpinionPoll> {
    const { data: result, error } = await supabase
        .from('opinion_polls')
        .insert(data)
        .select()
        .single();

    if (error) {
        throw new Error(`Error creating opinion poll: ${error.message}`);
    }

    return result as OpinionPoll;
}


// ==========================================
// VOTE RECEIPTS
// ==========================================

export async function saveVoteReceipt(pollId: number, txId: string, optionIndex: number): Promise<void> {
    const { error } = await supabase
        .from('vote_receipts')
        .insert({
            poll_id: pollId,
            tx_id: txId,
            option_index: optionIndex
        });

    if (error) {
        throw new Error(`Error saving vote receipt: ${error.message}`);
    }
}

export async function getVoteReceiptsByPoll(pollId: number): Promise<VoteReceipt[]> {
    const { data, error } = await supabase
        .from('vote_receipts')
        .select('*')
        .eq('poll_id', pollId);

    if (error) {
        console.error('Error fetching vote receipts:', error);
        return [];
    }

    return data as VoteReceipt[];
}


// ==========================================
// STORAGE
// ==========================================

export async function uploadCandidatePhoto(file: File, candidateId: string): Promise<string> {
    // Create a unique file path: candidate-photos/{candidateId}_{timestamp}_{filename}
    const fileExt = file.name.split('.').pop();
    const fileName = `${candidateId}_${Date.now()}.${fileExt}`;
    const filePath = `${fileName}`;

    const { error: uploadError } = await supabase.storage
        .from('candidate-photos')
        .upload(filePath, file);

    if (uploadError) {
        throw new Error(`Error uploading photo: ${uploadError.message}`);
    }

    const { data } = supabase.storage
        .from('candidate-photos')
        .getPublicUrl(filePath);

    return data.publicUrl;
}

// ==========================================
// ADMIN DASHBOARD
// ==========================================

export async function getDashboardStats() {
    const { count: studentCount, error: studentError } = await supabase
        .from('students')
        .select('*', { count: 'exact', head: true });

    const { count: electionCount, error: electionError } = await supabase
        .from('elections')
        .select('*', { count: 'exact', head: true });

    const { count: pendingEnrollmentCount, error: pendingError } = await supabase
        .from('students')
        .select('*', { count: 'exact', head: true })
        .eq('enrollment_status', 'wallet_submitted');

    if (studentError || electionError || pendingError) {
        console.error('Error fetching dashboard stats:', { studentError, electionError, pendingError });
        throw new Error('Failed to fetch dashboard stats');
    }

    return {
        totalStudents: studentCount || 0,
        totalElections: electionCount || 0,
        pendingEnrollments: pendingEnrollmentCount || 0,
    };
}
