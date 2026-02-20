import { Link } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Lock, Activity, CheckCircle } from 'lucide-react';

export default function Landing() {
    return (
        <div className="flex flex-col min-h-screen bg-white dark:bg-gray-950 text-gray-900 dark:text-gray-100">
            {/* Hero Section */}
            <main className="flex-1">
                <section className="w-full py-12 md:py-24 lg:py-32 xl:py-48 flex justify-center overflow-hidden relative">
                    {/* Background glow effects */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-500/10 dark:bg-blue-600/10 rounded-full blur-3xl pointer-events-none"></div>

                    <div className="container px-4 md:px-6 relative z-10 text-center">
                        <div className="flex flex-col items-center space-y-8">
                            <div className="inline-flex items-center rounded-lg bg-blue-50 dark:bg-blue-900/30 px-3 py-1 text-sm font-medium text-blue-600 dark:text-blue-400">
                                <ShieldCheck className="w-4 h-4 mr-2" />
                                Algorand-Powered Campus Voting
                            </div>

                            <h1 className="text-5xl md:text-7xl font-extrabold tracking-tighter max-w-4xl bg-gradient-to-br from-gray-900 via-gray-800 to-gray-500 dark:from-white dark:via-gray-200 dark:to-gray-500 text-transparent bg-clip-text pb-2">
                                Decentralized Trust for the Modern Campus
                            </h1>

                            <p className="mx-auto max-w-[700px] text-gray-500 md:text-xl dark:text-gray-400 leading-relaxed">
                                VeritasVote guarantees election integrity through cryptographic proof. No admin manipulation. Zero trust required. 100% auditable on the Algorand blockchain.
                            </p>

                            <div className="flex flex-col sm:flex-row gap-4 mt-8">
                                <Link
                                    to="/onboard"
                                    className="inline-flex h-12 items-center justify-center rounded-xl bg-blue-600 px-8 text-sm font-semibold text-white shadow hover:bg-blue-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                                >
                                    Verify Identity & Connect Wallet
                                    <ArrowRight className="ml-2 h-4 w-4" />
                                </Link>
                                <Link
                                    to="/polls"
                                    className="inline-flex h-12 items-center justify-center rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 px-8 text-sm font-medium shadow-sm hover:bg-gray-50 dark:hover:bg-gray-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-300"
                                >
                                    View Live Polls
                                </Link>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Features Section */}
                <section className="w-full py-12 md:py-24 bg-gray-50 dark:bg-gray-900/50 flex justify-center border-t border-gray-100 dark:border-gray-900">
                    <div className="container px-4 md:px-6">
                        <div className="grid gap-12 lg:grid-cols-3 lg:gap-8">
                            <div className="flex flex-col items-center text-center space-y-4">
                                <div className="p-4 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
                                    <Lock className="w-8 h-8 text-blue-600 dark:text-blue-400" />
                                </div>
                                <h3 className="text-xl font-bold">Tamper-Proof by Design</h3>
                                <p className="text-gray-500 dark:text-gray-400">
                                    Once the enrollment window closes, the blockchain rejects any new voters. Admins cannot alter the voter list.
                                </p>
                            </div>

                            <div className="flex flex-col items-center text-center space-y-4">
                                <div className="p-4 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
                                    <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
                                </div>
                                <h3 className="text-xl font-bold">One Student, One Vote</h3>
                                <p className="text-gray-500 dark:text-gray-400">
                                    A multi-layer eligibility check ensures that each verified student can cast exactly one vote per position.
                                </p>
                            </div>

                            <div className="flex flex-col items-center text-center space-y-4">
                                <div className="p-4 bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800">
                                    <Activity className="w-8 h-8 text-purple-600 dark:text-purple-400" />
                                </div>
                                <h3 className="text-xl font-bold">Publicly Verifiable Logs</h3>
                                <p className="text-gray-500 dark:text-gray-400">
                                    Track every vote on the Algorand Testnet explorer. Vote receipts prove your participation without revealing your wallet address.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>
            </main>
        </div>
    );
}
