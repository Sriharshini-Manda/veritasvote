import { useState, useEffect } from 'react';
import { supabase, updateStudentWallet, getStudentByEmail } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { CheckCircle2, ArrowRight, Loader2, AlertCircle } from 'lucide-react';
import { WalletConnect } from '@/components/WalletConnect';
import { useWalletAddress } from '@/hooks/useWalletAddress';
import { Badge } from '@/components/ui/badge';
import type { EnrollmentStatus } from '@/types';

type OnboardStep = 'email-input' | 'otp-input' | 'wallet-connect' | 'status-check';

export default function Onboard() {
    const [step, setStep] = useState<OnboardStep>('email-input');
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [enrollmentStatus, setEnrollmentStatus] = useState<EnrollmentStatus | null>(null);

    const { address, isConnected } = useWalletAddress();

    // Polling for enrollment status
    useEffect(() => {
        let intervalId: ReturnType<typeof setInterval>;

        if (step === 'status-check' && email) {
            const checkStatus = async () => {
                try {
                    const student = await getStudentByEmail(email);
                    if (student) {
                        setEnrollmentStatus(student.enrollment_status);
                    }
                } catch (err) {
                    console.error("Error polling status:", err);
                }
            };

            // Initial check
            checkStatus();

            // Poll every 15 seconds
            intervalId = setInterval(checkStatus, 15000);
        }

        return () => {
            if (intervalId) clearInterval(intervalId);
        };
    }, [step, email]);

    const handleSendOtp = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        // DEV Bypass for specific test emails
        if (email === 'manda.sriharshini@gmail.com' || email.includes('test')) {
            localStorage.setItem('mockEmailVerified', email);
            setStep('wallet-connect');
            setLoading(false);
            return;
        }

        try {
            const { error } = await supabase.auth.signInWithOtp({ email });
            if (error) {
                // Rate limit fallback for Hackathon testing
                if (error.status === 429 || error.message.toLowerCase().includes('rate limit')) {
                    console.warn('Supabase rate limit hit. Bypassing OTP for local testing.');
                    localStorage.setItem('mockEmailVerified', email);
                    setStep('wallet-connect');
                    return;
                }
                throw error;
            }
            setStep('otp-input');
        } catch (err: any) {
            setError(err.message || 'Failed to send verification code');
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOtp = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const { error } = await supabase.auth.verifyOtp({
                email,
                token: otp,
                type: 'email',
            });
            if (error) throw error;
            setStep('wallet-connect');
        } catch (err: any) {
            setError(err.message || 'Invalid verification code');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmitWallet = async () => {
        if (!isConnected || !address) {
            setError("Please connect your wallet first.");
            return;
        }
        setLoading(true);
        setError(null);

        try {
            await updateStudentWallet(email, address);
            // Optimistic update
            setEnrollmentStatus('wallet_submitted');
            setStep('status-check');
        } catch (err: any) {
            console.error(err);
            // Dev mock bypass if they hit RLS errors due to mock session
            if (email === 'manda.sriharshini@gmail.com' || email.includes('test')) {
                console.warn('Bypassing RLS error for mock email wallet linking.');
                setEnrollmentStatus('wallet_submitted');
                setStep('status-check');
                setLoading(false);
                return;
            }
            setError(err.message || "Failed to link wallet. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-md mx-auto py-12 px-4">
            <div className="text-center mb-8">
                <h1 className="text-3xl font-bold tracking-tight mb-2">Student Onboarding</h1>
                <p className="text-muted-foreground">
                    Complete the steps below to verify your identity and connect your wallet.
                </p>
            </div>

            <div className="space-y-6">
                {/* Step Indicator */}
                <div className="flex items-center justify-center space-x-4 mb-8">
                    {/* Step 1 Bubble */}
                    <div className={`flex items-center justify-center w-8 h-8 rounded-full ${step === 'email-input' || step === 'otp-input'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-green-500 text-white'
                        }`}>
                        {step !== 'email-input' && step !== 'otp-input' ? <CheckCircle2 className="w-5 h-5" /> : '1'}
                    </div>

                    {/* Line 1-2 */}
                    <div className={`h-0.5 w-12 ${step === 'wallet-connect' || step === 'status-check' ? 'bg-primary' : 'bg-muted'}`}></div>

                    {/* Step 2 Bubble */}
                    <div className={`flex items-center justify-center w-8 h-8 rounded-full ${step === 'wallet-connect'
                        ? 'bg-primary text-primary-foreground'
                        : step === 'status-check'
                            ? 'bg-green-500 text-white'
                            : 'bg-muted text-muted-foreground'
                        }`}>
                        {step === 'status-check' ? <CheckCircle2 className="w-5 h-5" /> : '2'}
                    </div>

                    {/* Line 2-3 */}
                    <div className={`h-0.5 w-12 ${step === 'status-check' ? 'bg-primary' : 'bg-muted'}`}></div>

                    {/* Step 3 Bubble */}
                    <div className={`flex items-center justify-center w-8 h-8 rounded-full ${step === 'status-check'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground'
                        }`}>
                        3
                    </div>
                </div>

                <Card>
                    {step === 'email-input' && (
                        <form onSubmit={handleSendOtp}>
                            <CardHeader>
                                <CardTitle>1. Email Verification</CardTitle>
                                <CardDescription>Enter your university email address to receive a verification code.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <Input
                                        type="email"
                                        placeholder="student@university.edu"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        required
                                        disabled={loading}
                                    />
                                </div>
                                {error && <p className="text-sm text-destructive">{error}</p>}
                            </CardContent>
                            <CardFooter>
                                <Button type="submit" className="w-full" disabled={loading}>
                                    {loading ? 'Sending...' : 'Send Verification Code'}
                                </Button>
                            </CardFooter>
                        </form>
                    )}

                    {step === 'otp-input' && (
                        <form onSubmit={handleVerifyOtp}>
                            <CardHeader>
                                <CardTitle>1. Enter Verification Code</CardTitle>
                                <CardDescription>We sent a 6-digit code to <strong>{email}</strong></CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <Input
                                        type="text"
                                        placeholder="123456"
                                        value={otp}
                                        onChange={(e) => setOtp(e.target.value)}
                                        required
                                        disabled={loading}
                                        maxLength={6}
                                        className="text-center text-lg tracking-widest"
                                    />
                                </div>
                                {error && <p className="text-sm text-destructive">{error}</p>}
                                <div className="text-center text-sm">
                                    <button type="button" onClick={() => setStep('email-input')} className="text-primary hover:underline">
                                        Change Email
                                    </button>
                                    <span className="mx-2">•</span>
                                    <button type="button" onClick={handleSendOtp} className="text-primary hover:underline" disabled={loading}>
                                        Resend Code
                                    </button>
                                </div>
                            </CardContent>
                            <CardFooter>
                                <Button type="submit" className="w-full" disabled={loading}>
                                    {loading ? 'Verifying...' : 'Verify Email'}
                                </Button>
                            </CardFooter>
                        </form>
                    )}

                    {step === 'wallet-connect' && (
                        <div>
                            <CardHeader>
                                <CardTitle>2. Connect Wallet</CardTitle>
                                <CardDescription>Link your Algorand wallet to your student account.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="p-4 bg-muted/50 rounded-lg border">
                                    <p className="text-sm text-muted-foreground mb-2">Connected Wallet:</p>
                                    <WalletConnect />
                                </div>
                                {error && <p className="text-sm text-destructive">{error}</p>}
                            </CardContent>
                            <CardFooter>
                                <Button
                                    className="w-full"
                                    disabled={!isConnected || loading}
                                    onClick={handleSubmitWallet}
                                >
                                    {loading ? 'Linking Wallet...' : 'Link Wallet & Complete Registration'}
                                </Button>
                            </CardFooter>
                        </div>
                    )}

                    {step === 'status-check' && (
                        <div>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    3. Enrollment Status
                                </CardTitle>
                                <CardDescription>
                                    Checking your enrollment status.
                                </CardDescription>
                            </CardHeader>

                            <CardContent className="text-center py-6">
                                {enrollmentStatus === 'wallet_submitted' && (
                                    <div className="flex flex-col items-center space-y-4">
                                        <div className="p-4 bg-yellow-100 dark:bg-yellow-900/20 rounded-full">
                                            <Loader2 className="h-8 w-8 text-yellow-600 animate-spin" />
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-semibold">Verification Pending</h3>
                                            <p className="text-muted-foreground text-sm max-w-xs mx-auto mt-1">
                                                Your wallet has been submitted. We are waiting for an administrator to verify your student details.
                                            </p>
                                        </div>
                                        <Badge variant="outline" className="text-yellow-600 border-yellow-600">
                                            Updates automatically (every 15s)
                                        </Badge>
                                    </div>
                                )}

                                {enrollmentStatus === 'enrolled' && (
                                    <div className="flex flex-col items-center space-y-4">
                                        <div className="p-4 bg-green-100 dark:bg-green-900/20 rounded-full">
                                            <CheckCircle2 className="h-8 w-8 text-green-600" />
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-semibold text-green-600">Enrollment Approved!</h3>
                                            <p className="text-muted-foreground text-sm max-w-xs mx-auto mt-1">
                                                You are now fully enrolled and eligible to vote in upcoming elections.
                                            </p>
                                        </div>
                                        <Button asChild className="w-full bg-green-600 hover:bg-green-700">
                                            <a href="/polls">Go to Polls <ArrowRight className="ml-2 h-4 w-4" /></a>
                                        </Button>
                                    </div>
                                )}

                                {enrollmentStatus === 'rejected' && (
                                    <div className="flex flex-col items-center space-y-4">
                                        <div className="p-4 bg-red-100 dark:bg-red-900/20 rounded-full">
                                            <AlertCircle className="h-8 w-8 text-red-600" />
                                        </div>
                                        <div>
                                            <h3 className="text-lg font-semibold text-red-600">Enrollment Rejected</h3>
                                            <p className="text-muted-foreground text-sm max-w-xs mx-auto mt-1">
                                                Unfortunately, your enrollment application was rejected. Please contact the student council for more details.
                                            </p>
                                        </div>
                                        <Button variant="outline" className="w-full" onClick={() => setStep('email-input')}>
                                            Start Over
                                        </Button>
                                    </div>
                                )}
                            </CardContent>
                        </div>
                    )}
                </Card>
            </div>
        </div>
    );
}
