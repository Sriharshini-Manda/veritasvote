import React, { useEffect, useState } from 'react';
import Confetti from 'react-confetti';

function useWindowSizeInfo() {
    const [windowSize, setWindowSize] = useState({
        width: typeof window !== 'undefined' ? window.innerWidth : 0,
        height: typeof window !== 'undefined' ? window.innerHeight : 0,
    });

    useEffect(() => {
        function handleResize() {
            setWindowSize({
                width: window.innerWidth,
                height: window.innerHeight,
            });
        }
        window.addEventListener("resize", handleResize);
        handleResize(); // trigger once on mount to get current size if ssr didn't match
        return () => window.removeEventListener("resize", handleResize);
    }, []);
    return windowSize;
}

interface ConfettiOverlayProps {
    duration?: number; // duration in ms to fire confetti
}

export const ConfettiOverlay: React.FC<ConfettiOverlayProps> = ({ duration = 5000 }) => {
    const { width, height } = useWindowSizeInfo();
    const [recycle, setRecycle] = useState(true);

    useEffect(() => {
        if (duration > 0) {
            const timer = setTimeout(() => {
                setRecycle(false);
            }, duration);
            return () => clearTimeout(timer);
        }
    }, [duration]);

    return (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 50 }}>
            <Confetti
                width={width}
                height={height}
                recycle={recycle}
                numberOfPieces={200}
                gravity={0.2}
            />
        </div>
    );
};
