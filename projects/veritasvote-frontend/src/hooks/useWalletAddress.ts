import { useState, useEffect } from 'react';

export function useWalletAddress() {
    const [activeAddress, setActiveAddress] = useState<string | null>(() => {
        // Try to initialize from localStorage just like PeraWalletConnect does
        return localStorage.getItem('pera-wallet-address') || null;
    });

    useEffect(() => {
        // Handle custom events emitted by our new WalletConnect component
        const handleConnect = (e: CustomEvent<string>) => setActiveAddress(e.detail);
        const handleDisconnect = () => setActiveAddress(null);

        window.addEventListener('pera-wallet-connected', handleConnect as EventListener);
        window.addEventListener('pera-wallet-disconnected', handleDisconnect);

        return () => {
            window.removeEventListener('pera-wallet-connected', handleConnect as EventListener);
            window.removeEventListener('pera-wallet-disconnected', handleDisconnect);
        };
    }, []);

    return {
        address: activeAddress,
        isConnected: !!activeAddress,
    };
}
