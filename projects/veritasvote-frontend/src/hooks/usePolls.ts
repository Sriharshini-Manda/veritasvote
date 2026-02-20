import { useState, useEffect } from 'react';
import { getActiveElections, getActiveOpinionPolls } from '@/lib/supabase';
import type { Election, OpinionPoll } from '@/types';

export type PollItem =
    | ({ type: 'election' } & Election)
    | ({ type: 'opinion_poll' } & OpinionPoll);

export function usePolls() {
    const [data, setData] = useState<PollItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<Error | null>(null);

    useEffect(() => {
        async function fetchPolls() {
            try {
                setLoading(true);
                const [elections, opinionPolls] = await Promise.all([
                    getActiveElections(),
                    getActiveOpinionPolls()
                ]);

                const formattedElections: PollItem[] = elections.map(e => ({ ...e, type: 'election' }));
                const formattedOpinionPolls: PollItem[] = opinionPolls.map(p => ({ ...p, type: 'opinion_poll' }));

                // Combine and sort by newest first
                const combined = [...formattedElections, ...formattedOpinionPolls].sort((a, b) =>
                    new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
                );

                setData(combined);
            } catch (err) {
                console.error('Error in usePolls:', err);
                setError(err instanceof Error ? err : new Error('Failed to fetch polls'));
            } finally {
                setLoading(false);
            }
        }

        fetchPolls();
    }, []);

    return { data, loading, error };
}
