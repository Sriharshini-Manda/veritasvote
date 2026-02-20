import { useState, useEffect } from 'react';
import { getStudentByWallet } from '@/lib/supabase';
import type { Student } from '@/types';

export function useStudentData(walletAddress: string | null) {
    const [student, setStudent] = useState<Student | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<Error | null>(null);

    useEffect(() => {
        async function fetchStudent() {
            if (!walletAddress) {
                setStudent(null);
                return;
            }

            setLoading(true);
            setError(null);
            try {
                const data = await getStudentByWallet(walletAddress);
                setStudent(data);
            } catch (err) {
                console.error('Error fetching student data:', err);
                setError(err instanceof Error ? err : new Error('Failed to fetch student data'));
            } finally {
                setLoading(false);
            }
        }

        fetchStudent();
    }, [walletAddress]);

    return { student, loading, error };
}
