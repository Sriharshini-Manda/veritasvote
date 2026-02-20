import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getElectionById, getPositionsByElection, getApprovedCandidates, saveVoteReceipt } from '@/lib/supabase';
import { getPollData, castVotesAtomic } from '@/lib/algorand';
import { EligibilityCheck } from '@/components/EligibilityCheck';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, AlertCircle, Vote, ExternalLink } from 'lucide-react';
import type { Election, Position, Candidate, PollData } from '@/types';
import { CandidateCard } from '@/components/CandidateCard';
import { toast } from 'sonner';
import { ConfettiOverlay } from '@/components/ConfettiOverlay';
import { useWalletAddress } from '@/hooks/useWalletAddress';
import { PeraWalletConnect } from '@perawallet/connect';

const peraWallet = new PeraWalletConnect();

export default function ElectionPage() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { address: activeAddress } = useWalletAddress();

    const [election, setElection] = useState<Election | null>(null);
    const [positions, setPositions] = useState<Position[]>([]);
    const [candidatesMap, setCandidatesMap] = useState<Record<string, Candidate[]>>({});
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [_pollsMap, setPollsMap] = useState<Record<string, PollData>>({});

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isEligible, setIsEligible] = useState(false);
    const [txIds, setTxIds] = useState<string[]>([]);

    // Voting State
    const [currentStep, setCurrentStep] = useState(0);
    // selections: Record<PositionID, CandidateID | "abstain">
    const [selections, setSelections] = useState<Record<string, string>>({});

    useEffect(() => {
        if (!id) return;

        const loadData = async () => {
            setLoading(true);
            try {
                // 1. Fetch Election Details
                const electionData = await getElectionById(id);
                if (!electionData) throw new Error("Election not found");
                setElection(electionData);

                // 2. Fetch Positions
                const positionsData = await getPositionsByElection(id);
                setPositions(positionsData);

                // 3. Fetch Candidates & Poll Data for each position
                const cMap: Record<string, Candidate[]> = {};
                const pMap: Record<string, PollData> = {};

                await Promise.all(positionsData.map(async (pos) => {
                    // Fetch Candidates
                    const candidates = await getApprovedCandidates(pos.id);
                    cMap[pos.id] = candidates;

                    // Fetch On-Chain Poll Data (if linked)
                    if (pos.on_chain_poll_id) {
                        try {
                            const pollData = await getPollData(Number(pos.on_chain_poll_id));
                            pMap[pos.id] = pollData;
                        } catch (err) {
                            console.error(`Failed to load poll data for position ${pos.id}`, err);
                        }
                    }
                }));

                setCandidatesMap(cMap);
                setPollsMap(pMap);
            } catch (err) {
                console.error(err);
                const errorMessage = err instanceof Error ? err.message : "Failed to load election data";
                setError(errorMessage);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [id]);

    const submitVote = async () => {
        if (!activeAddress) {
            toast.error("Wallet not connected!");
            return;
        }

        if (!window.confirm("Ready to submit your vote? This action cannot be undone.")) {
            return;
        }

        setSubmitting(true);
        try {
            await peraWallet.reconnectSession();

            const peraSigner = async (txnsToSignRaw: any[]) => {
                const txnsToSign = txnsToSignRaw.map(txn => ({ txn, signers: [activeAddress] }));
                const signedTxns = await peraWallet.signTransaction([txnsToSign]);
                return signedTxns;
            };

            // 1. Prepare Votes
            const votesToCast = positions.map(pos => {
                const pollId = pos.on_chain_poll_id || 999999;
                const selection = selections[pos.id];
                return { pollId, optionIndex: selection };
            });

            console.log("Submitting Votes:", votesToCast);

            // 2. Atomic Submission
            const submissionTxIds = await castVotesAtomic(peraSigner, activeAddress, votesToCast);
            console.log("Transaction IDs:", submissionTxIds);
            setTxIds(submissionTxIds);

            // 3. Save Receipts (Off-chain record)
            await Promise.all(votesToCast.map(async (vote, index) => {
                await saveVoteReceipt(Number(vote.pollId), submissionTxIds[index], 1);
            }));

            setSubmitted(true);
            toast.success("Vote Submitted Successfully!");

        } catch (err) {
            console.error("Submission Error:", err);
            const errorMessage = err instanceof Error ? err.message : "Unknown error";
            toast.error("Failed to submit vote: " + errorMessage);
        } finally {
            setSubmitting(false);
        }
    };

    const getCandidateName = (positionId: string, candidateId: string | "abstain") => {
        if (candidateId === "abstain") return "Abstain";
        const candidate = candidatesMap[positionId]?.find(c => c.id === candidateId);
        return candidate ? candidate.display_name : "Unknown Candidate";
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh]">
                <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
                <p className="text-muted-foreground">Loading election data...</p>
            </div>
        );
    }

    if (submitted) {
        return (
            <div className="container mx-auto py-12 px-4 max-w-3xl relative">
                <ConfettiOverlay duration={5000} />

                <Card className="border-primary/20 bg-card shadow-xl animate-in fade-in zoom-in-95 duration-500">
                    <CardContent className="pt-10 pb-10 space-y-8">

                        {/* Header */}
                        <div className="text-center space-y-4">
                            <h2 className="text-4xl font-extrabold tracking-tight bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
                                🎉 Your ballot has been submitted!
                            </h2>
                            <p className="text-muted-foreground text-lg max-w-lg mx-auto">
                                Thank you for participating in <strong>{election?.title}</strong>. Your vote is now recorded on the blockchain.
                            </p>
                        </div>

                        {/* Vote Summary Table */}
                        <div className="bg-muted/30 rounded-xl border p-6 space-y-4">
                            <h3 className="font-semibold text-lg flex items-center gap-2">
                                <Vote className="h-5 w-5 text-primary" /> Your Selections
                            </h3>
                            <div className="space-y-3">
                                {positions.map((pos) => (
                                    <div key={pos.id} className="flex justify-between items-center py-2 border-b last:border-0 border-border/50">
                                        <span className="text-sm font-medium text-muted-foreground w-1/3">{pos.title}</span>
                                        <span className="font-semibold text-right w-2/3 truncate pl-4">
                                            {getCandidateName(pos.id, selections[pos.id])}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Transaction IDs */}
                        <div className="bg-muted/30 rounded-xl border p-6 space-y-4">
                            <h3 className="font-semibold text-lg flex items-center gap-2">
                                <ExternalLink className="h-5 w-5 text-primary" /> Blockchain Receipts
                            </h3>
                            <div className="space-y-2">
                                {txIds.length > 0 ? (
                                    txIds.map((txId, idx) => (
                                        <div key={idx} className="flex items-center gap-2 text-sm">
                                            <span className="text-muted-foreground w-6">#{idx + 1}</span>
                                            <a
                                                href={`https://testnet.explorer.perawallet.app/tx/${txId}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="font-mono text-primary hover:underline truncate block w-full"
                                            >
                                                {txId}
                                            </a>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-sm text-muted-foreground italic">Transaction IDs not available.</p>
                                )}
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="flex flex-col sm:flex-row justify-center gap-4 pt-4">
                            <Button
                                onClick={() => navigate(`/election/${id}/results`)}
                                size="lg"
                                className="w-full sm:w-auto"
                            >
                                View Results
                            </Button>
                            <Button
                                onClick={() => navigate('/polls')}
                                variant="outline"
                                size="lg"
                                className="w-full sm:w-auto"
                            >
                                Back to Polls
                            </Button>
                        </div>

                    </CardContent>
                </Card>
            </div>
        );
    }

    if (error || !election) {
        return (
            <div className="container mx-auto py-12 px-4 max-w-2xl">
                <Card className="border-destructive/50 bg-destructive/10">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-destructive">
                            <AlertCircle className="h-5 w-5" /> Error Loading Election
                        </CardTitle>
                        <CardDescription>{error || "Election not found"}</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button onClick={() => window.location.reload()} variant="outline">Retry</Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="container mx-auto py-8 px-4 max-w-4xl space-y-8">
            {/* Election Header */}
            <div>
                <h1 className="text-3xl font-bold tracking-tight mb-2">{election.title}</h1>
                <p className="text-muted-foreground">{election.description}</p>
                {/* Debug info - remove later */}
                <div className="mt-2 text-xs text-muted-foreground">
                    Positions: {positions.length} | Candidates: {Object.values(candidatesMap).flat().length}
                </div>
            </div>

            {/* Eligibility Check / Ballot Gate */}
            {!isEligible ? (
                <div className="max-w-xl mx-auto">
                    <EligibilityCheck
                        pollId={123} // Placeholder
                        walletAddress={activeAddress || ''}
                        onAllPassed={() => setIsEligible(true)}
                    />
                </div>
            ) : (
                <div className="space-y-6">
                    {/* Progress Bar */}
                    <div className="w-full bg-secondary h-2 rounded-full overflow-hidden">
                        <div
                            className="bg-primary h-full transition-all duration-300 ease-in-out"
                            style={{ width: `${((currentStep) / positions.length) * 100}%` }}
                        />
                    </div>

                    {currentStep < positions.length ? (
                        // Voting Step
                        <Card className="border-primary/20 shadow-lg">
                            <CardHeader>
                                <div className="flex justify-between items-center mb-2">
                                    <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                                        Position {currentStep + 1} of {positions.length}
                                    </h2>
                                </div>
                                <div className="space-y-1">
                                    <CardTitle className="text-3xl">{positions[currentStep]?.title}</CardTitle>
                                    <CardDescription className="text-lg">
                                        Select one candidate or abstain.
                                    </CardDescription>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-8">
                                {/* Candidates Grid */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                                    {candidatesMap[positions[currentStep].id]?.map((candidate) => (
                                        <CandidateCard
                                            key={candidate.id}
                                            id={candidate.id}
                                            name={candidate.display_name}
                                            description={candidate.manifesto}
                                            isSelected={selections[positions[currentStep].id] === candidate.id}
                                            onSelect={() => setSelections(prev => ({ ...prev, [positions[currentStep].id]: candidate.id }))}
                                        />
                                    ))}

                                    {/* Abstain Option */}
                                    <CandidateCard
                                        id="abstain"
                                        name="Abstain"
                                        description="I choose not to vote for this position."
                                        isSelected={selections[positions[currentStep].id] === "abstain"}
                                        onSelect={() => setSelections(prev => ({ ...prev, [positions[currentStep].id]: "abstain" }))}
                                    />
                                </div>

                                {/* Navigation Buttons */}
                                <div className="flex justify-between pt-4 border-t">
                                    <Button
                                        variant="outline"
                                        size="lg"
                                        onClick={() => setCurrentStep(prev => Math.max(0, prev - 1))}
                                        disabled={currentStep === 0}
                                    >
                                        Back
                                    </Button>
                                    <Button
                                        size="lg"
                                        onClick={() => setCurrentStep(prev => prev + 1)}
                                        disabled={!selections[positions[currentStep].id]}
                                    >
                                        {currentStep === positions.length - 1 ? "Review Selections" : "Next"}
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    ) : (
                        // Review Step
                        <Card className="border-primary shadow-lg animate-in fade-in zoom-in-95 duration-300">
                            <CardHeader className="text-center pb-6">
                                <div className="mx-auto bg-primary/10 w-16 h-16 rounded-full flex items-center justify-center mb-4">
                                    <Vote className="h-8 w-8 text-primary" />
                                </div>
                                <CardTitle className="text-3xl">Review Your Ballot</CardTitle>
                                <CardDescription className="text-lg">
                                    Please confirm your selections before submitting.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-8">
                                <div className="space-y-4">
                                    {positions.map((pos, idx) => {
                                        const selectedId = selections[pos.id];
                                        const candidate = candidatesMap[pos.id]?.find(c => c.id === selectedId);
                                        const isAbstain = selectedId === "abstain";

                                        return (
                                            <div key={pos.id} className="flex justify-between items-center p-4 bg-muted/40 rounded-xl border group hover:border-primary/50 transition-colors">
                                                <div>
                                                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{pos.title}</span>
                                                    <p className={`font-medium text-xl ${isAbstain ? "text-muted-foreground italic" : "text-foreground"}`}>
                                                        {isAbstain ? "Abstain" : (candidate?.display_name || "No selection")}
                                                    </p>
                                                </div>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => setCurrentStep(idx)}
                                                    className="text-primary opacity-0 group-hover:opacity-100 transition-opacity"
                                                >
                                                    Change
                                                </Button>
                                            </div>
                                        );
                                    })}
                                </div>

                                <div className="flex gap-4 pt-6 mt-6 border-t">
                                    <Button
                                        variant="outline"
                                        className="w-full h-12 text-lg"
                                        onClick={() => setCurrentStep(positions.length - 1)}
                                    >
                                        Back
                                    </Button>
                                    <Button
                                        className="w-full h-12 text-lg"
                                        onClick={submitVote}
                                        disabled={submitting}
                                    >
                                        {submitting ? (
                                            <>
                                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                Submitting Vote...
                                            </>
                                        ) : (
                                            "Submit Ballot"
                                        )}
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    )}
                </div>
            )}
        </div>
    );
}
