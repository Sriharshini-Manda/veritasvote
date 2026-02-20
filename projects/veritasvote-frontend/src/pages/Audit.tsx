import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Shield, ArrowLeft, ExternalLink, Activity, Info } from 'lucide-react';
import {
    getElectionById,
    getPositionsByElection,
    getVoteReceiptsByPoll,
    getCandidatesByPosition
} from '../lib/supabase';
import type { Election, Position, VoteReceipt, Candidate } from '../types';

type PositionWithAuditData = Position & {
    candidates: Candidate[];
    receipts: VoteReceipt[];
    totalVotes: number;
};

export default function Audit() {
    const { id } = useParams<{ id: string }>();

    const [election, setElection] = useState<Election | null>(null);
    const [positions, setPositions] = useState<PositionWithAuditData[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        async function fetchAuditData() {
            if (!id) return;
            try {
                setLoading(true);

                // Fetch election
                const electionData = await getElectionById(id);
                if (!electionData) throw new Error('Election not found');
                setElection(electionData);

                // Fetch positions
                const positionsData = await getPositionsByElection(id);

                // Fetch candidates and vote receipts for each position
                const expandedPositions: PositionWithAuditData[] = await Promise.all(
                    positionsData.map(async (pos) => {
                        const candidates = await getCandidatesByPosition(pos.id);

                        let receipts: VoteReceipt[] = [];
                        if (pos.on_chain_poll_id !== null && pos.on_chain_poll_id !== undefined) {
                            // Fetch receipts linked to this specific on-chain poll ID
                            receipts = await getVoteReceiptsByPoll(Number(pos.on_chain_poll_id));
                        }

                        // Parse string dates to Date objects so we can sort them newest first
                        const sortedReceipts = receipts.sort(
                            (a, b) => new Date(b.voted_at).getTime() - new Date(a.voted_at).getTime()
                        );

                        return {
                            ...pos,
                            candidates,
                            receipts: sortedReceipts,
                            totalVotes: sortedReceipts.length
                        };
                    })
                );

                setPositions(expandedPositions);
            } catch (err: any) {
                console.error('Error fetching audit data:', err);
                setError(err.message || 'Failed to load audit logs. Please try again.');
            } finally {
                setLoading(false);
            }
        }

        fetchAuditData();
    }, [id]);

    const truncateTxId = (txId: string) => {
        if (!txId || txId.length < 12) return txId;
        return `${txId.substring(0, 6)}...${txId.substring(txId.length - 6)}`;
    };

    // Helper: TEAL returns Option Index (0-3 usually mapping to candidates 1-4).
    const getOptionDisplayName = (position: PositionWithAuditData, index: number) => {
        if (index < position.candidates.length) {
            return position.candidates[index].display_name;
        }
        return `Option ${index + 1}`;
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh]">
                <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                <p className="mt-4 text-gray-500 font-medium animate-pulse">Retrieving immutable audit logs...</p>
            </div>
        );
    }

    if (error || !election) {
        return (
            <div className="p-8 max-w-4xl mx-auto text-center">
                <div className="bg-red-50 text-red-600 p-6 rounded-xl border border-red-200">
                    <h2 className="font-bold text-xl mb-2">Error Loading Audit Log</h2>
                    <p>{error || 'Election could not be found.'}</p>
                    <Link to="/polls" className="inline-block mt-4 text-indigo-600 hover:underline">
                        Return to Polls
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="p-4 md:p-8 max-w-6xl mx-auto min-h-screen pb-20">
            {/* Navigation and Top Header */}
            <div className="mb-8">
                <div className="flex items-center gap-4 mb-4">
                    <Link to="/polls" className="inline-flex items-center text-sm font-medium text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white transition-colors">
                        <ArrowLeft className="w-4 h-4 mr-1" />
                        Back to Polls
                    </Link>
                    <span className="text-gray-300 dark:text-gray-700">|</span>
                    <Link to={`/election/${election.id}`} className="inline-flex items-center text-sm font-medium text-indigo-500 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors">
                        <Activity className="w-4 h-4 mr-1" />
                        View Live Results
                    </Link>
                </div>

                <div>
                    <h1 className="text-3xl md:text-4xl font-bold text-gray-900 dark:text-white mb-2 flex items-center">
                        <Shield className="w-8 h-8 mr-3 text-indigo-500" />
                        Verification Audit Log
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 text-lg">
                        {election.title}
                    </p>
                </div>
            </div>

            {/* Privacy & Verifiability Guarantee Banner */}
            <div className="bg-indigo-50 border border-indigo-100 dark:bg-indigo-900/20 dark:border-indigo-800/50 rounded-xl p-4 md:p-5 mb-10 flex gap-4 items-start">
                <Info className="hidden sm:block w-6 h-6 text-indigo-500 mt-0.5 shrink-0" />
                <div>
                    <h3 className="font-semibold text-indigo-900 dark:text-indigo-200 mb-1">Zero-Knowledge Anonymity</h3>
                    <p className="text-sm text-indigo-700 dark:text-indigo-300 leading-relaxed">
                        <strong>Wallet addresses are never recorded.</strong> Only anonymized transaction IDs are stored in our records to preserve perfect operational privacy. Click any Transaction ID to independently verify the cryptographically sealed vote on the Algorand blockchain.
                    </p>
                </div>
            </div>

            {/* Positions Loop */}
            <div className="space-y-12">
                {positions.map((pos) => (
                    <div key={pos.id} className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
                        {/* Position Header */}
                        <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                                    {pos.title}
                                </h2>
                                {pos.on_chain_poll_id && (
                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 font-mono">
                                        On-Chain Poll ID: {pos.on_chain_poll_id.toString()}
                                    </p>
                                )}
                            </div>

                            <div className="inline-flex items-center px-3 py-1.5 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm font-semibold text-gray-700 dark:text-gray-300 shadow-sm">
                                {pos.totalVotes} Total Votes Cast
                            </div>
                        </div>

                        {/* Receipts Table */}
                        <div className="overflow-x-auto">
                            {pos.receipts.length > 0 ? (
                                <table className="w-full text-left text-sm whitespace-nowrap">
                                    <thead className="bg-white dark:bg-gray-900 text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-800">
                                        <tr>
                                            <th className="px-6 py-4 font-semibold w-16 text-center">#</th>
                                            <th className="px-6 py-4 font-semibold">Transaction ID</th>
                                            <th className="px-6 py-4 font-semibold">Option Voted</th>
                                            <th className="px-6 py-4 font-semibold text-right">Timestamp (UTC)</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                        {pos.receipts.map((receipt, index) => {
                                            // Format timestamp gracefully
                                            const date = new Date(receipt.voted_at);
                                            const formattedDate = date.toLocaleDateString();
                                            const formattedTime = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

                                            return (
                                                <tr key={receipt.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                                                    <td className="px-6 py-4 text-center text-gray-400 font-mono text-xs">
                                                        {pos.receipts.length - index}
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <a
                                                            href={`https://testnet.explorer.perawallet.app/tx/${receipt.tx_id}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="inline-flex items-center font-mono text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 hover:underline"
                                                        >
                                                            {truncateTxId(receipt.tx_id)}
                                                            <ExternalLink className="w-3 h-3 ml-1.5" />
                                                        </a>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200">
                                                            {getOptionDisplayName(pos, receipt.option_index)}
                                                        </span>
                                                    </td>
                                                    <td className="px-6 py-4 text-right text-gray-500 dark:text-gray-400">
                                                        {formattedDate} <span className="text-gray-400 dark:text-gray-500 mx-1">•</span> {formattedTime}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            ) : (
                                <div className="text-center py-16 px-4">
                                    <Shield className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
                                    <h3 className="text-lg font-medium text-gray-900 dark:text-gray-100">No votes recorded yet</h3>
                                    <p className="text-gray-500 dark:text-gray-400 mt-1 max-w-sm mx-auto">
                                        When students securely cast their votes, their anonymous blockchain transaction receipts will appear here.
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                ))}

                {positions.length === 0 && !loading && (
                    <div className="text-center py-12 bg-gray-50 dark:bg-gray-800/30 rounded-2xl border border-gray-200 dark:border-gray-700">
                        <p className="text-gray-500 dark:text-gray-400">No positions configured for this election.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
