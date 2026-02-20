import * as algosdk from 'algosdk';
import type { PollData } from '@/types';

// Initialize Algorand Client (Testnet)
const algodToken = '';
const algodServer = 'https://testnet-api.algonode.cloud';
const algodPort = '';
const algodClient = new algosdk.Algodv2(algodToken, algodServer, algodPort);

/**
 * Checks if the student is enrolled on-chain (e.g. opted into the asset/app).
 * @param walletAddress The student's wallet address.
 * @returns Promise<boolean> - True if enrolled.
 */
export async function checkIsEnrolled(_walletAddress: string): Promise<boolean> {
    // TODO: Implement actual on-chain check
    // For now, mock a successful enrollment check
    await new Promise(resolve => setTimeout(resolve, 1000));
    return true;
}

/**
 * Checks if the student has already voted in the specific poll.
 * @param pollId The ID of the poll/election.
 * @param walletAddress The student's wallet address.
 * @returns Promise<boolean> - True if they HAVE voted.
 */
export async function checkHasVoted(_pollId: number, _walletAddress: string): Promise<boolean> {
    // TODO: Implement actual on-chain check
    // For now, mock that they haven't voted yet (so they are eligible)
    await new Promise(resolve => setTimeout(resolve, 1000));
    return false;
}

/**
 * Casts a vote using atomic transactions.
 * Currently uses 0-value payment transactions with notes as a placeholder.
 * 
 * @param signer The signer function from use-wallet handles.
 * @param senderAddress The address of the voter.
 * @param votes Array of { pollId, optionIndex }
 */
export async function castVotesAtomic(
    signer: (txns: Uint8Array[]) => Promise<Uint8Array[]>,
    senderAddress: string,
    votes: { pollId: string | number | bigint, optionIndex: string }[]
): Promise<string[]> {
    try {
        const suggestedParams = await algodClient.getTransactionParams().do();
        const txns: algosdk.Transaction[] = [];

        // Create a transaction for each vote
        for (const vote of votes) {
            // Construct vote data (JSON in note field)
            const notePayload = {
                app: "VeritasVote",
                pollId: Number(vote.pollId), // Ensure number for JSON
                selection: vote.optionIndex,
                timestamp: Date.now()
            };
            const note = new TextEncoder().encode(JSON.stringify(notePayload));

            // Create 0-value payment transaction to self (or election authority)
            // Using self for now to avoid needing a known receiver
            const txn = algosdk.makePaymentTxnWithSuggestedParamsFromObject({
                sender: senderAddress,
                receiver: senderAddress,
                amount: 0,
                note: note,
                suggestedParams,
            });

            txns.push(txn);
        }

        // Group the transactions
        if (txns.length > 1) {
            const groupID = algosdk.computeGroupID(txns);
            for (const txn of txns) txn.group = groupID;
        }

        // Encode the transactions into Uint8Array for the Pera Wallet signer
        const txnsToSign = txns.map(txn => txn.toByte());

        // Sign the transactions
        const signedTxns = await signer(txnsToSign);

        // Filter out nulls (cancelled/failed signatures)
        const validSignedTxns = signedTxns.filter((t): t is Uint8Array => t !== null && t !== undefined);

        if (validSignedTxns.length !== txns.length) {
            throw new Error("Failed to sign all transactions");
        }

        // Send the transactions
        const response = await algodClient.sendRawTransaction(validSignedTxns).do();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const txId = (response as any).txId;

        // Wait for confirmation
        await algosdk.waitForConfirmation(algodClient, txId, 4);

        // Return all TxIDs (in a group, they share the group ID, but each has a hash. 
        // We might want to return the group ID or list of TxIDs.
        // For simplicity, returning the ID of the first tx as the "Group Leader" ID, 
        // or we can calculate them. 
        // The `sendRawTransaction` returns the ID of the FIRST transaction in the group.
        // We can compute the others if needed, but for receipts, let's just use the first/main one 
        // or assumes success means all went through.

        // Let's return the txID of each transaction in order
        return txns.map(t => t.txID().toString());

    } catch (error) {
        console.error("Atomic Vote Failed:", error);
        throw error;
    }
}

/**
 * MOCK Algorand integration function.
 * Replace this with actual TEALScript / algosdk contract calls later.
 */
export async function getPollData(pollId: number | bigint): Promise<PollData> {
    // Simulate network latency
    // await new Promise(resolve => setTimeout(resolve, 600));

    // Generate some deterministic dynamic data based on pollId for UI visual testing
    const idStr = pollId.toString();
    const baseVotes = parseInt(idStr) * 10;

    // Add some randomness so the UI moves during the interval refresh
    const volatility = () => Math.floor(Math.random() * 5);

    return {
        question: `Poll #${pollId}`,
        option1: 'Candidate A',
        option2: 'Candidate B',
        option3: 'Candidate C',
        option4: 'Candidate D',
        votes1: baseVotes + 50 + volatility(),
        votes2: baseVotes + 35 + volatility(),
        votes3: baseVotes + 15 + volatility(),
        votes4: baseVotes + 5 + volatility(),
        startTime: BigInt(Date.now() - 1000000),
        endTime: BigInt(Date.now() + 1000000),
        requiredAsset: BigInt(0),
        creator: 'ADDRESS',
        // In a real app we'd map this correctly, mocking 'true' for now to allow Live View
        isActive: true
    };
}

/**
 * MOCK Smart Contract fetch for Enrollment Window boundaries.
 */
export async function getEnrollmentWindow(): Promise<{ startMs: number, endMs: number, contractAppId: number }> {
    await new Promise(resolve => setTimeout(resolve, 400));

    const now = Date.now();
    // Mocking it such that the window is currently OPEN for 3 more days
    return {
        startMs: now - (5 * 24 * 60 * 60 * 1000), // Opened 5 days ago
        endMs: now + (3 * 24 * 60 * 60 * 1000),   // Closes in 3 days
        contractAppId: 123456789
    };
}
