import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { checkIsEnrolled, checkHasVoted } from '@/lib/algorand';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import { WalletConnect } from '@/components/WalletConnect';
import { Button } from '@/components/ui/button';

interface EligibilityCheckProps {
    pollId: number;
    walletAddress: string;
    onAllPassed: () => void;
}

type StepStatus = 'pending' | 'loading' | 'success' | 'error';

interface CheckStep {
    id: string;
    label: string;
    status: StepStatus;
    errorMessage?: string;
}

export function EligibilityCheck({ pollId, walletAddress, onAllPassed }: EligibilityCheckProps) {
    const { isEmailVerified, isConnected } = useAuth();
    const [steps, setSteps] = useState<CheckStep[]>([
        { id: 'email', label: 'Email Verified', status: 'pending' },
        { id: 'enrolled', label: 'Enrolled On-Chain', status: 'pending' },
        { id: 'not_voted', label: 'No Prior Vote Found', status: 'pending' },
    ]);
    const [hasStarted, setHasStarted] = useState(false);

    useEffect(() => {
        if (isConnected && walletAddress && !hasStarted) {
            runChecks();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isConnected, walletAddress]);

    const updateStep = (index: number, updates: Partial<CheckStep>) => {
        setSteps(current => current.map((s, i) => i === index ? { ...s, ...updates } : s));
    };

    const runChecks = async () => {
        setHasStarted(true);

        // 1. Check Email
        updateStep(0, { status: 'loading' });
        await new Promise(r => setTimeout(r, 600)); // Small UX delay

        if (!isEmailVerified) {
            updateStep(0, { status: 'error', errorMessage: 'Your email is not verified. Please complete onboarding.' });
            return;
        }
        updateStep(0, { status: 'success' });

        // 2. Check Enrollment
        updateStep(1, { status: 'loading' });
        try {
            const isEnrolled = await checkIsEnrolled(walletAddress);
            if (!isEnrolled) {
                updateStep(1, { status: 'error', errorMessage: 'You are not enrolled on the blockchain yet.' });
                return;
            }
            updateStep(1, { status: 'success' });
        } catch (error) {
            updateStep(1, { status: 'error', errorMessage: 'Failed to verify enrollment status.' });
            return;
        }

        // 3. Check Voting Status
        updateStep(2, { status: 'loading' });
        try {
            const hasVoted = await checkHasVoted(pollId, walletAddress);
            if (hasVoted) {
                updateStep(2, { status: 'error', errorMessage: 'You have already voted in this poll.' });
                return;
            }
            updateStep(2, { status: 'success' });
        } catch (error) {
            updateStep(2, { status: 'error', errorMessage: 'Failed to check voting history.' });
            return;
        }

        // All passed
        onAllPassed();
    };

    const renderIcon = (status: StepStatus) => {
        switch (status) {
            case 'loading': return <Loader2 className="h-5 w-5 animate-spin text-primary" />;
            case 'success': return <CheckCircle2 className="h-5 w-5 text-green-500" />;
            case 'error': return <XCircle className="h-5 w-5 text-destructive" />;
            default: return <div className="h-5 w-5 rounded-full border-2 border-muted" />;
        }
    };

    if (!isConnected || !walletAddress) {
        return (
            <Card>
                <CardContent className="flex flex-col items-center justify-center py-8 space-y-4">
                    <AlertCircle className="h-10 w-10 text-muted-foreground" />
                    <p className="text-muted-foreground font-medium">Connect your wallet to check eligibility</p>
                    <WalletConnect />
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader className="pb-3">
                <CardTitle className="text-lg">Voting Eligibility Check</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {steps.map((step) => (
                    <div key={step.id} className="flex items-start gap-3">
                        <div className="mt-0.5">
                            {renderIcon(step.status)}
                        </div>
                        <div className="flex-1 space-y-1">
                            <p className={`text-sm font-medium ${step.status === 'pending' ? 'text-muted-foreground' : ''}`}>
                                {step.label}
                            </p>
                            {step.status === 'error' && step.errorMessage && (
                                <p className="text-xs text-destructive">{step.errorMessage}</p>
                            )}
                        </div>
                    </div>
                ))}

                {steps.some(s => s.status === 'error') && (
                    <Button variant="outline" size="sm" onClick={runChecks} className="w-full mt-2">
                        Retry Checks
                    </Button>
                )}
            </CardContent>
        </Card>
    );
}
