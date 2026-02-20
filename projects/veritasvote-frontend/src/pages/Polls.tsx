import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusCircle, SearchX } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { getActiveElections, getActiveOpinionPolls, getStudentByEmail } from '../lib/supabase';
import PollCard from '../components/PollCard';
import type { Election, OpinionPoll, Student } from '../types';

type TabType = 'all' | 'election' | 'club_decision' | 'opinion_poll';

export default function Polls() {
    const { user, loading: authLoading } = useAuth();
    const navigate = useNavigate();

    const [elections, setElections] = useState<Election[]>([]);
    const [opinionPolls, setOpinionPolls] = useState<OpinionPoll[]>([]);
    const [studentProfile, setStudentProfile] = useState<Student | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<TabType>('all');

    useEffect(() => {
        // If auth is loaded and user is not logged in, redirect
        if (!authLoading && !user) {
            navigate('/onboard');
        }
    }, [user, authLoading, navigate]);

    useEffect(() => {
        async function fetchPollsData() {
            // Don't fetch if not yet authenticated
            if (!user?.email) return;

            try {
                setLoading(true);
                setError(null);

                // Fetch data concurrently using Promise.all
                const [electionsData, opinionPollsData, profileData] = await Promise.all([
                    getActiveElections(),
                    getActiveOpinionPolls(),
                    getStudentByEmail(user.email)
                ]);

                setElections(electionsData);
                setOpinionPolls(opinionPollsData);
                setStudentProfile(profileData);
            } catch (err: any) {
                console.error('Error fetching polls data:', err);
                setError(err.message || 'Failed to fetch active polls. Please try again.');
            } finally {
                setLoading(false);
            }
        }

        if (!authLoading && user) {
            fetchPollsData();
        }
    }, [user, authLoading]);

    // Format all poll data into a standardized structure for the grid
    const allPollsItems = useMemo(() => {
        const electionItems = elections.map(e => ({
            id: e.id,
            title: e.title,
            description: e.description || undefined,
            category: e.category,
            status: e.status,
            votingEnd: e.voting_end || undefined,
            isElectionType: true
        }));

        const opinionItems = opinionPolls.map(p => ({
            id: p.id,
            title: p.title,
            description: p.description || undefined,
            category: 'opinion_poll' as const,
            status: p.status === 'active' ? 'voting' : ('closed' as any), // Standardize OpinionPoll status mapping
            votingEnd: undefined, // Opinion polls might not have strictly defined deadlines in the same way via Supabase API (adjust if needed)
            isElectionType: false
        }));

        return [...electionItems, ...opinionItems].sort((a, b) => {
            // Sort by 'voting' status first to bubble live ones up, or sorting logic of choice
            if (a.status === 'voting' && b.status !== 'voting') return -1;
            if (a.status !== 'voting' && b.status === 'voting') return 1;
            return 0;
        });
    }, [elections, opinionPolls]);

    // Filter logic
    const displayedItems = useMemo(() => {
        if (activeTab === 'all') return allPollsItems;
        return allPollsItems.filter(item => item.category === activeTab);
    }, [allPollsItems, activeTab]);

    // Check if user is fully enrolled or admin to create opinion polls
    const canCreatePoll = studentProfile?.enrollment_status === 'enrolled' || studentProfile?.role === 'admin';

    // Click handler for routing
    const handleCardClick = (id: string) => {
        // Both elections and opinion polls navigate to the same ballot page architecture
        navigate(`/election/${id}`);
    };

    if (authLoading) {
        return (
            <div className="flex justify-center items-center min-h-[50vh]">
                <p className="text-gray-500">Authenticating...</p>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[50vh]">
                <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                <p className="mt-4 text-gray-500 font-medium animate-pulse">Loading active polls...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="p-8 max-w-4xl mx-auto">
                <div className="bg-red-500/10 border border-red-500/50 text-red-500 p-6 rounded-lg">
                    <h2 className="font-bold text-xl mb-2 flex items-center">
                        <SearchX className="h-6 w-6 mr-2" />
                        Error Loading Data
                    </h2>
                    <p>{error}</p>
                    <button
                        onClick={() => window.location.reload()}
                        className="mt-4 px-4 py-2 bg-red-500/20 hover:bg-red-500/30 rounded transition-colors"
                    >
                        Try Again
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="p-6 md:p-8 max-w-7xl mx-auto min-h-screen">
            {/* Header Section */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Active Polls</h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1">Vote in ongoing campus elections and opinion polls.</p>
                </div>

                {canCreatePoll && (
                    <button
                        onClick={() => navigate('/create-opinion-poll')}
                        className="inline-flex items-center justify-center px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors shadow-sm focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900"
                    >
                        <PlusCircle className="w-5 h-5 mr-2" />
                        Create Opinion Poll
                    </button>
                )}
            </div>

            {/* Filter Tabs */}
            <div className="flex overflow-x-auto hide-scrollbar gap-2 mb-8 pb-2">
                {[
                    { id: 'all', label: 'All Polls' },
                    { id: 'election', label: 'Elections' },
                    { id: 'club_decision', label: 'Club Decisions' },
                    { id: 'opinion_poll', label: 'Opinion Polls' },
                ].map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id as TabType)}
                        className={`whitespace-nowrap px-4 py-2 rounded-full text-sm font-medium transition-all ${activeTab === tab.id
                            ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900 shadow-md'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700'
                            }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {/* Content Grid */}
            {displayedItems.length === 0 ? (
                /* Empty State */
                <div className="flex flex-col items-center justify-center py-20 px-4 text-center border-2 border-dashed border-gray-200 dark:border-gray-800 rounded-2xl bg-gray-50/50 dark:bg-gray-900/50">
                    <div className="p-4 bg-gray-100 dark:bg-gray-800 rounded-full mb-4">
                        <SearchX className="w-8 h-8 text-gray-400 dark:text-gray-500" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">No active polls right now</h3>
                    <p className="text-gray-500 dark:text-gray-400 max-w-md">
                        There are currently no {activeTab !== 'all' ? activeTab.replace('_', ' ') : ''} items available for voting. Check back later!
                    </p>
                    {activeTab !== 'all' && (
                        <button
                            onClick={() => setActiveTab('all')}
                            className="mt-6 text-blue-600 dark:text-blue-400 font-medium hover:underline"
                        >
                            View all categories
                        </button>
                    )}
                </div>
            ) : (
                /* Card Grid */
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {displayedItems.map((item) => (
                        <PollCard
                            key={item.id}
                            id={item.id}
                            title={item.title}
                            description={item.description}
                            category={item.category}
                            status={item.status as any}
                            votingEnd={item.votingEnd}
                            // Only mock position count if we had an endpoint that fetched it alongside elections
                            // In a real scenario we might need to join/fetch position counts. Leaving undefined for now unless it's strictly required
                            onClick={() => handleCardClick(item.id)}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
