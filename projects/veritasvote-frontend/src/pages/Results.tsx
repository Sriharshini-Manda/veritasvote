import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LabelList, Cell } from 'recharts';
import { Crown, Activity, ArrowLeft, Users } from 'lucide-react';
import { supabase, getElectionById, getPositionsByElection, getCandidatesByPosition } from '../lib/supabase';
import { getPollData } from '../lib/algorand';
import type { Election, Position, Candidate, PollData } from '../types';

type PositionWithData = Position & {
    candidates: Candidate[];
    pollData: PollData | null;
};

export default function Results() {
    const { id } = useParams<{ id: string }>();

    const [election, setElection] = useState<Election | null>(null);
    const [positions, setPositions] = useState<PositionWithData[]>([]);
    const [totalEnrolled, setTotalEnrolled] = useState<number>(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

    // 1. Initial Data Fetch (Election + Positions + Candidates + Enrolled Students)
    useEffect(() => {
        async function fetchInitialData() {
            if (!id) return;
            try {
                setLoading(true);

                // Fetch election & enrolled students count
                const [electionData, { count: enrolledCount, error: enrolledError }] = await Promise.all([
                    getElectionById(id),
                    supabase
                        .from('students')
                        .select('*', { count: 'exact', head: true })
                        .eq('enrollment_status', 'enrolled')
                ]);

                if (!electionData) throw new Error('Election not found');
                if (enrolledError) console.error("Error fetching enrolled count:", enrolledError);

                setElection(electionData);
                setTotalEnrolled(enrolledCount || 0);

                // Fetch positions
                const positionsData = await getPositionsByElection(id);

                // Fetch candidates for each position
                const expandedPositions: PositionWithData[] = await Promise.all(
                    positionsData.map(async (pos) => {
                        const candidates = await getCandidatesByPosition(pos.id);
                        return { ...pos, candidates, pollData: null };
                    })
                );

                setPositions(expandedPositions);
            } catch (err: any) {
                console.error('Error fetching results data:', err);
                setError(err.message || 'Failed to load results. Please try again.');
            } finally {
                setLoading(false);
            }
        }

        fetchInitialData();
    }, [id]);

    // 2. Poll Data Refresh Loop (On-chain data)
    useEffect(() => {
        async function fetchLivePollData() {
            if (positions.length === 0) return;

            try {
                const refreshedPositions = await Promise.all(
                    positions.map(async (pos) => {
                        // Skip if position hasn't been mapped to chain yet
                        if (pos.on_chain_poll_id === null || pos.on_chain_poll_id === undefined) {
                            return pos;
                        }

                        try {
                            const data = await getPollData(pos.on_chain_poll_id);
                            return { ...pos, pollData: data };
                        } catch (err) {
                            console.error(`Failed to fetch poll data for position ${pos.id}`, err);
                            return pos; // keep existing state if fetch fails temporarily
                        }
                    })
                );

                setPositions(refreshedPositions);
                setLastUpdated(new Date());
            } catch (err) {
                console.error("Interval refresh error:", err);
            }
        }

        // Initial fetch after positions are loaded
        if (positions.length > 0 && !positions[0]?.pollData) {
            fetchLivePollData();
        }

        // Only schedule interval if election is not closed (or we want to show live visual updates)
        const isClosed = election?.status === 'closed';
        let interval: ReturnType<typeof setInterval>;

        if (!isClosed) {
            interval = setInterval(fetchLivePollData, 10000);
        }

        return () => {
            if (interval) clearInterval(interval);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [election?.status, positions.length]); // Deliberately omitting 'positions' to avoid rapid re-triggering loop

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh]">
                <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                <p className="mt-4 text-gray-500 font-medium animate-pulse">Loading verified results...</p>
            </div>
        );
    }

    if (error || !election) {
        return (
            <div className="p-8 max-w-4xl mx-auto text-center">
                <div className="bg-red-50 text-red-600 p-6 rounded-xl border border-red-200">
                    <h2 className="font-bold text-xl mb-2">Error Loading Results</h2>
                    <p>{error || 'Election could not be found.'}</p>
                    <Link to="/polls" className="inline-block mt-4 text-blue-600 hover:underline">
                        Return to Polls
                    </Link>
                </div>
            </div>
        );
    }

    const isClosed = election.status === 'closed';

    return (
        <div className="p-4 md:p-8 max-w-5xl mx-auto min-h-screen pb-20">
            {/* Navigation and Top Header */}
            <div className="mb-8">
                <Link to="/polls" className="inline-flex items-center text-sm font-medium text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white transition-colors mb-4">
                    <ArrowLeft className="w-4 h-4 mr-1" />
                    Back to Polls
                </Link>

                <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
                    <div>
                        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-2">
                            {election.title}
                        </h1>
                        <p className="text-gray-500 dark:text-gray-400 max-w-2xl">
                            {isClosed
                                ? "Verified Final Results from the Algorand blockchain."
                                : "Live counting in progress. Results are cryptographically verified."}
                        </p>
                    </div>
                </div>
            </div>

            {/* Status Banner */}
            <div className={`flex items-center justify-between p-4 rounded-xl mb-10 border shadow-sm ${isClosed
                ? 'bg-gradient-to-r from-amber-50 to-orange-50 border-amber-200 dark:from-amber-900/20 dark:to-orange-900/20 dark:border-amber-700/30'
                : 'bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200 dark:from-blue-900/20 dark:to-indigo-900/20 dark:border-blue-700/30'
                }`}>
                <div className="flex items-center gap-3">
                    {isClosed ? (
                        <>
                            <div className="bg-amber-100 dark:bg-amber-900/50 p-2 rounded-full">
                                <Crown className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                            </div>
                            <div>
                                <h3 className="font-bold text-amber-900 dark:text-amber-100">Final Results</h3>
                                <p className="text-sm text-amber-700 dark:text-amber-300">Voting closed on {new Date(election.voting_end || '').toLocaleDateString()}</p>
                            </div>
                        </>
                    ) : (
                        <>
                            <div className="bg-blue-100 dark:bg-blue-900/50 p-2 rounded-full relative">
                                <Activity className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                                <span className="absolute top-0 right-0 w-3 h-3 bg-red-500 border-2 border-white dark:border-blue-900 rounded-full animate-ping"></span>
                                <span className="absolute top-0 right-0 w-3 h-3 bg-red-500 border-2 border-white dark:border-blue-900 rounded-full"></span>
                            </div>
                            <div>
                                <h3 className="font-bold text-blue-900 dark:text-blue-100">Live Counting</h3>
                                <p className="text-sm text-blue-700 dark:text-blue-300">
                                    Updates every 10 seconds <span className="hidden sm:inline">• Last update: {lastUpdated.toLocaleTimeString()}</span>
                                </p>
                            </div>
                        </>
                    )}
                </div>

                <div className="hidden sm:flex flex-col items-end">
                    <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1">Total Enrolled</span>
                    <span className="flex items-center font-bold text-gray-900 dark:text-white text-xl">
                        <Users className="w-5 h-5 mr-1.5 text-blue-500" />
                        {totalEnrolled}
                    </span>
                </div>
            </div>

            {/* Positions Loop */}
            <div className="space-y-12">
                {positions.map((pos) => {
                    // Safety check if no data mapped yet
                    if (!pos.pollData) {
                        return (
                            <div key={pos.id} className="bg-white dark:bg-gray-800 rounded-2xl p-6 md:p-8 border border-gray-200 dark:border-gray-700 shadow-sm animate-pulse">
                                <div className="h-6 w-1/3 bg-gray-200 dark:bg-gray-700 rounded mb-8"></div>
                                <div className="h-40 w-full bg-gray-100 dark:bg-gray-700/50 rounded-xl"></div>
                            </div>
                        );
                    }

                    // Format chart data combining contract data + candidate profiles
                    // By default TEALScript handles 4 options, usually Option 1..N matches candidate sequence
                    const rawVotes = [
                        Number(pos.pollData.votes1),
                        Number(pos.pollData.votes2),
                        Number(pos.pollData.votes3),
                        Number(pos.pollData.votes4)
                    ];

                    const totalVotesForPos = rawVotes.reduce((acc, curr) => acc + curr, 0);

                    const chartData = pos.candidates.map((cand, index) => {
                        const votes = rawVotes[index] || 0;
                        const percentage = totalVotesForPos > 0 ? ((votes / totalVotesForPos) * 100).toFixed(1) : "0";
                        return {
                            id: cand.id,
                            name: cand.display_name,
                            votes: votes,
                            percentage: percentage,
                            rawLabel: `${cand.display_name} (${votes} votes)` // used for Tooltip
                        };
                    });

                    // Sort by votes descending
                    chartData.sort((a, b) => b.votes - a.votes);

                    const maxVotes = chartData.length > 0 ? chartData[0].votes : 0;

                    // Turnout calculation
                    const turnoutPercentage = totalEnrolled > 0
                        ? ((totalVotesForPos / totalEnrolled) * 100).toFixed(1)
                        : "0";

                    return (
                        <div key={pos.id} className="bg-white dark:bg-gray-900 rounded-2xl p-6 md:p-8 border border-gray-200 dark:border-gray-800 shadow-sm">
                            <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
                                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                                    {pos.title}
                                </h2>

                                <div className="inline-flex items-center px-3 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-sm font-medium text-gray-700 dark:text-gray-300">
                                    <span className="w-2 h-2 rounded-full bg-blue-500 mr-2"></span>
                                    {totalVotesForPos} Total Votes Cast
                                </div>
                            </div>

                            {/* Recharts BarChart container */}
                            <div className="h-[300px] w-full mb-6">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart
                                        data={chartData}
                                        layout="vertical"
                                        margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                                    >
                                        <XAxis type="number" hide />
                                        <YAxis
                                            dataKey="name"
                                            type="category"
                                            axisLine={false}
                                            tickLine={false}
                                            width={150}
                                            tick={{ fill: '#6B7280', fontSize: 14, fontWeight: 500 }}
                                        />
                                        <Tooltip
                                            cursor={{ fill: 'transparent' }}
                                            content={({ active, payload }) => {
                                                if (active && payload && payload.length) {
                                                    const data = payload[0].payload;
                                                    return (
                                                        <div className="bg-gray-900 text-white px-4 py-3 rounded-lg shadow-xl border border-gray-700 whitespace-nowrap z-50">
                                                            <p className="font-bold text-base mb-1">{data.name}</p>
                                                            <div className="flex items-center gap-4 text-sm text-gray-300">
                                                                <span><strong className="text-white">{data.votes}</strong> votes</span>
                                                                <span className="w-1 h-1 rounded-full bg-gray-500"></span>
                                                                <span>{data.percentage}%</span>
                                                            </div>
                                                        </div>
                                                    );
                                                }
                                                return null;
                                            }}
                                        />
                                        <Bar
                                            dataKey="votes"
                                            radius={[0, 4, 4, 0]}
                                            barSize={32}
                                            animationDuration={1500}
                                        >
                                            {/* Labels floating at the end of the bar */}
                                            <LabelList
                                                dataKey="votes"
                                                position="right"
                                                content={(props: any) => {
                                                    const { x, y, width, height, value } = props;
                                                    // Make sure value isn't wildly off screen
                                                    return (
                                                        <text x={x + width + 10} y={y + height / 2 + 5} fill="#6B7280" fontSize="14" fontWeight="600">
                                                            {value}
                                                        </text>
                                                    );
                                                }}
                                            />
                                            {/* Dynamic cell coloring for winners */}
                                            {chartData.map((entry, index) => {
                                                const isWinner = isClosed && entry.votes === maxVotes && maxVotes > 0;
                                                return (
                                                    <Cell
                                                        key={`cell-${index}`}
                                                        fill={isWinner ? '#F59E0B' : '#3B82F6'}
                                                        className="transition-all duration-300"
                                                    />
                                                );
                                            })}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>

                            {/* Sub-chart Turnout footer */}
                            <div className="flex items-center justify-between pt-4 border-t border-gray-100 dark:border-gray-800">
                                <div className="text-sm text-gray-500 dark:text-gray-400">
                                    Turnout: <strong className="text-gray-900 dark:text-gray-100 font-semibold">{totalVotesForPos} of {totalEnrolled}</strong> enrolled students voted ({turnoutPercentage}%)
                                </div>

                                {isClosed && chartData.length > 0 && chartData[0].votes > 0 && (
                                    <div className="flex items-center animate-fade-in text-sm font-bold text-amber-600 dark:text-amber-500">
                                        <Crown className="w-4 h-4 mr-1.5" />
                                        Winner: {chartData[0].name}
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })}

                {positions.length === 0 && !loading && (
                    <div className="text-center py-12 bg-gray-50 dark:bg-gray-800/30 rounded-2xl border border-gray-200 dark:border-gray-700">
                        <p className="text-gray-500 dark:text-gray-400">No positions or polling data configured for this election yet.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
