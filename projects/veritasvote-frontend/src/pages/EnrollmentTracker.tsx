import { useEffect, useState } from 'react';
import { Calendar, Clock, AlertTriangle, ExternalLink, ShieldCheck } from 'lucide-react';
import { getEnrollmentWindow } from '../lib/algorand';

export default function EnrollmentTracker() {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [startMs, setStartMs] = useState<number | null>(null);
    const [endMs, setEndMs] = useState<number | null>(null);
    const [appId, setAppId] = useState<number | null>(null);
    const [timeLeft, setTimeLeft] = useState<{ days: number, hours: number, minutes: number, seconds: number } | null>(null);
    const [status, setStatus] = useState<'Upcoming' | 'Open' | 'Closed' | 'Loading'>('Loading');

    useEffect(() => {
        async function fetchData() {
            try {
                setLoading(true);
                const data = await getEnrollmentWindow();
                setStartMs(data.startMs);
                setEndMs(data.endMs);
                setAppId(data.contractAppId);
            } catch (err: any) {
                console.error("Failed to fetch enrollment window:", err);
                setError(err.message || "Failed to load enrollment data from the blockchain.");
            } finally {
                setLoading(false);
            }
        }
        fetchData();
    }, []);

    useEffect(() => {
        if (!startMs || !endMs) return;

        const updateClock = () => {
            const now = Date.now();

            if (now < startMs) {
                setStatus('Upcoming');
                calculateTimeLeft(startMs - now);
            } else if (now >= startMs && now < endMs) {
                setStatus('Open');
                calculateTimeLeft(endMs - now);
            } else {
                setStatus('Closed');
                setTimeLeft(null);
            }
        };

        const calculateTimeLeft = (diff: number) => {
            const days = Math.floor(diff / (1000 * 60 * 60 * 24));
            const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((diff % (1000 * 60)) / 1000);
            setTimeLeft({ days, hours, minutes, seconds });
        };

        updateClock();
        const intervalId = setInterval(updateClock, 1000);

        return () => clearInterval(intervalId);
    }, [startMs, endMs]);

    const formatDate = (ms: number | null) => {
        if (!ms) return 'Unknown';
        return new Date(ms).toLocaleString(undefined, {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh]">
                <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                <p className="mt-4 text-gray-500 font-medium animate-pulse">Querying Smart Contract...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="p-8 max-w-2xl mx-auto text-center mt-20">
                <div className="bg-red-50 text-red-600 p-6 rounded-xl border border-red-200">
                    <AlertTriangle className="w-8 h-8 mx-auto mb-3" />
                    <h2 className="font-bold text-xl mb-2">Blockchain Read Error</h2>
                    <p>{error}</p>
                </div>
            </div>
        );
    }

    return (
        <div className="p-4 md:p-8 max-w-4xl mx-auto min-h-[80vh] flex flex-col justify-center">

            <div className="bg-white dark:bg-gray-900 rounded-3xl p-8 md:p-12 shadow-xl border border-gray-200 dark:border-gray-800 text-center relative overflow-hidden">

                {/* Status Indicator Background Glow */}
                <div className={`absolute -top-40 -left-40 w-96 h-96 rounded-full blur-3xl opacity-20 pointer-events-none ${status === 'Open' ? 'bg-green-500' : status === 'Closed' ? 'bg-red-500' : 'bg-blue-500'
                    }`}></div>

                {/* Header */}
                <ShieldCheck className="w-16 h-16 mx-auto mb-6 text-indigo-500 dark:text-indigo-400" />
                <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 dark:text-white mb-4 tracking-tight">
                    Enrollment Window
                </h1>

                {/* Status Badge */}
                <div className="flex justify-center mb-10">
                    <span className={`inline-flex items-center px-4 py-1.5 rounded-full text-sm font-bold tracking-widest uppercase border ${status === 'Open'
                        ? 'bg-green-100/50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-400 dark:border-green-800/50'
                        : status === 'Closed'
                            ? 'bg-red-100/50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800/50'
                            : 'bg-blue-100/50 text-blue-700 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800/50'
                        }`}>
                        {status === 'Open' && <span className="w-2 h-2 rounded-full bg-green-500 mr-2 animate-pulse"></span>}
                        {status}
                    </span>
                </div>

                {/* Mathematical Contract Dates */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-10 text-left">
                    <div className="bg-gray-50 dark:bg-gray-800/50 p-5 rounded-2xl border border-gray-100 dark:border-gray-800">
                        <div className="flex items-center text-gray-500 dark:text-gray-400 text-sm font-semibold uppercase tracking-wider mb-2">
                            <Calendar className="w-4 h-4 mr-2" /> Start Time
                        </div>
                        <div className="text-xl font-medium text-gray-900 dark:text-white">
                            {formatDate(startMs)}
                        </div>
                    </div>
                    <div className="bg-gray-50 dark:bg-gray-800/50 p-5 rounded-2xl border border-gray-100 dark:border-gray-800">
                        <div className="flex items-center text-gray-500 dark:text-gray-400 text-sm font-semibold uppercase tracking-wider mb-2">
                            <Calendar className="w-4 h-4 mr-2" /> End Time
                        </div>
                        <div className="text-xl font-medium text-gray-900 dark:text-white">
                            {formatDate(endMs)}
                        </div>
                    </div>
                </div>

                {/* Dynamic Content based on Status */}
                {status === 'Closed' ? (
                    <div className="bg-red-50/50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/30 rounded-2xl p-6 mb-10 text-center">
                        <p className="text-red-800 dark:text-red-300 font-medium">
                            Window closed on {formatDate(endMs)}.<br className="hidden sm:block" /> No new enrollments are possible. This cannot be changed.
                        </p>
                    </div>
                ) : (
                    <div className="mb-10">
                        <div className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-4 flex items-center justify-center">
                            <Clock className="w-4 h-4 mr-2" />
                            {status === 'Open' ? 'Time Remaining to Enroll' : 'Time Until Enrollment Opens'}
                        </div>

                        {timeLeft && (
                            <div className="flex justify-center gap-3 sm:gap-6">
                                {Object.entries(timeLeft).map(([unit, value]) => (
                                    <div key={unit} className="flex flex-col items-center">
                                        <div className="w-16 h-16 sm:w-20 sm:h-20 bg-white dark:bg-gray-800 border-2 border-indigo-100 dark:border-indigo-900/50 rounded-2xl flex items-center justify-center shadow-inner">
                                            <span className="text-2xl sm:text-3xl font-black text-indigo-600 dark:text-indigo-400 font-mono">
                                                {value.toString().padStart(2, '0')}
                                            </span>
                                        </div>
                                        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 mt-2 uppercase">
                                            {unit}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Immutable Explanatory Footer */}
                <div className="border-t border-gray-200 dark:border-gray-800 pt-8 flex flex-col items-center">
                    <p className="text-sm text-gray-500 dark:text-gray-400 max-w-xl mx-auto italic mb-6">
                        "These dates were written to the smart contract at deployment and are mathematically immutable. Not even the system admin can change them."
                    </p>

                    {appId && (
                        <a
                            href={`https://testnet.explorer.perawallet.app/application/${appId}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center px-6 py-3 bg-gray-900 hover:bg-gray-800 dark:bg-gray-800 dark:hover:bg-gray-700 text-white font-medium rounded-xl transition-colors shadow-sm"
                        >
                            Verify on Algorand Explorer
                            <ExternalLink className="w-4 h-4 ml-2" />
                        </a>
                    )}
                </div>
            </div>

        </div>
    );
}
