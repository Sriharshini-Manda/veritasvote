import { useEffect, useState } from 'react';
import { Clock, Users, ChevronRight } from 'lucide-react';
import type { PollCategory, ElectionStatus } from '../types';

export interface PollCardProps {
    id: string;
    title: string;
    description?: string;
    category: PollCategory;
    status: ElectionStatus;
    votingEnd?: string;
    positionCount?: number;
    onClick: () => void;
}

export default function PollCard({
    title,
    description,
    category,
    status,
    votingEnd,
    positionCount,
    onClick,
}: PollCardProps) {
    const [timeLeft, setTimeLeft] = useState<string>('');

    // Calculate time remaining if voting is active
    useEffect(() => {
        let interval: ReturnType<typeof setInterval>;

        if (status === 'voting' && votingEnd) {
            const calculateTimeLeft = () => {
                const end = new Date(votingEnd).getTime();
                const now = new Date().getTime();
                const difference = end - now;

                if (difference <= 0) {
                    setTimeLeft('Ended');
                    return;
                }

                const days = Math.floor(difference / (1000 * 60 * 60 * 24));
                const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
                const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));

                if (days > 0) {
                    setTimeLeft(`${days}d ${hours}h left`);
                } else if (hours > 0) {
                    setTimeLeft(`${hours}h ${minutes}m left`);
                } else {
                    setTimeLeft(`${minutes}m left`);
                }
            };

            // Initial calculation
            calculateTimeLeft();

            // Update every minute (no need for seconds to avoid excessive renders)
            interval = setInterval(calculateTimeLeft, 60000);
        }

        return () => {
            if (interval) clearInterval(interval);
        };
    }, [status, votingEnd]);

    // Category Badge Logic
    const getCategoryBadge = () => {
        switch (category) {
            case 'election':
                return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">Election</span>;
            case 'club_decision':
                return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300">Club Decision</span>;
            case 'opinion_poll':
                return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300">Opinion Poll</span>;
            default:
                return <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300">{category}</span>;
        }
    };

    // Status Badge Logic
    const getStatusBadge = () => {
        // Map status types appropriately if handling string variants outside of pure ElectionStatus
        const statusText = status.replace('_', ' ');

        switch (status) {
            case 'voting':
            case 'reg_open':
                return (
                    <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border border-green-200 bg-green-50 text-green-700 dark:border-green-800/50 dark:bg-green-900/20 dark:text-green-400">
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                        </span>
                        Active
                    </span>
                );
            case 'upcoming':
                return (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium border border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800/50 dark:bg-blue-900/20 dark:text-blue-400">
                        Upcoming
                    </span>
                );
            case 'closed':
                return (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium border border-gray-200 bg-gray-50 text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400">
                        Closed
                    </span>
                );
            default:
                return (
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium border border-gray-200 bg-gray-50 text-gray-600 capitalize dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400">
                        {statusText}
                    </span>
                );
        }
    };

    return (
        <div
            onClick={onClick}
            className="group relative flex flex-col bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer hover:border-blue-500/50 dark:hover:border-blue-500/50"
        >
            <div className="p-5 flex-1 flex flex-col">
                {/* Header: Badges */}
                <div className="flex items-center justify-between mb-3">
                    {getCategoryBadge()}
                    {getStatusBadge()}
                </div>

                {/* Content: Title & Description */}
                <div className="mb-4 flex-1">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1.5 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors line-clamp-1">
                        {title}
                    </h3>
                    {description && (
                        <p className="text-sm text-gray-500 dark:text-gray-400 line-clamp-2">
                            {description}
                        </p>
                    )}
                </div>

                {/* Footer: Metadata & Call to Action */}
                <div className="flex items-center justify-between pt-4 border-t border-gray-100 dark:border-gray-800 mt-auto">
                    <div className="flex items-center gap-4">
                        {/* Position Count for Elections */}
                        {category === 'election' && positionCount !== undefined && (
                            <div className="flex items-center text-xs text-gray-500 dark:text-gray-400 font-medium">
                                <Users className="w-4 h-4 mr-1.5 opacity-70" />
                                {positionCount} {positionCount === 1 ? 'position' : 'positions'}
                            </div>
                        )}

                        {/* Voting Countdown */}
                        {status === 'voting' && timeLeft && (
                            <div className="flex items-center text-xs text-orange-600 dark:text-orange-400 font-medium">
                                <Clock className="w-4 h-4 mr-1.5 opacity-70" />
                                {timeLeft}
                            </div>
                        )}
                    </div>

                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-gray-50 dark:bg-gray-800 group-hover:bg-blue-50 dark:group-hover:bg-blue-900/30 transition-colors">
                        <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" />
                    </div>
                </div>
            </div>

            {/* Decorative hover effect line */}
            <div className="absolute bottom-0 left-0 h-1 bg-blue-500 w-0 group-hover:w-full transition-all duration-300 ease-out" />
        </div>
    );
}
