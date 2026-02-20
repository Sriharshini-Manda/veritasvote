import { Button } from '@/components/ui/button';
import { Wallet, Loader2, X } from 'lucide-react';
import { useState, useEffect } from 'react';
import { PeraWalletConnect } from '@perawallet/connect';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { useWalletAddress } from '@/hooks/useWalletAddress';

const peraWallet = new PeraWalletConnect();

export function WalletConnect() {
    const { address, isConnected } = useWalletAddress();
    const [isConnecting, setIsConnecting] = useState(false);
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        // Reconnect to the session when the component is mounted
        peraWallet.reconnectSession().then((accounts) => {
            // Setup disconnect event listener
            peraWallet.connector?.on('disconnect', handleDisconnectWalletClick);

            if (accounts.length > 0) {
                const connectedAddress = accounts[0];
                localStorage.setItem('pera-wallet-address', connectedAddress);
                window.dispatchEvent(new CustomEvent('pera-wallet-connected', { detail: connectedAddress }));
            }
        });
    }, []);

    const handleConnectClick = async () => {
        setIsConnecting(true);
        try {
            const newAccounts = await peraWallet.connect();
            const connectedAddress = newAccounts[0];
            localStorage.setItem('pera-wallet-address', connectedAddress);
            window.dispatchEvent(new CustomEvent('pera-wallet-connected', { detail: connectedAddress }));
            setIsOpen(false);

            // Setup disconnect event listener
            peraWallet.connector?.on('disconnect', handleDisconnectWalletClick);
        } catch (error: any) {
            // If the user cancelled the connection request, ignore the error
            if (error?.data?.type !== 'CONNECT_MODAL_CLOSED') {
                console.error('Failed to connect Pera Wallet:', error);
            }
        } finally {
            setIsConnecting(false);
        }
    };

    const handleDisconnectWalletClick = () => {
        peraWallet.disconnect();
        localStorage.removeItem('pera-wallet-address');
        window.dispatchEvent(new Event('pera-wallet-disconnected'));
    };

    if (isConnected && address) {
        return (
            <div className="flex items-center gap-2">
                <div className="text-sm font-mono bg-muted px-3 py-1 rounded truncate max-w-[150px] sm:max-w-none">
                    {address.slice(0, 6)}...{address.slice(-4)}
                </div>
                <Button variant="ghost" size="icon" onClick={handleDisconnectWalletClick} title="Disconnect">
                    <X className="h-4 w-4" />
                </Button>
            </div>
        );
    }

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button>
                    <Wallet className="mr-2 h-4 w-4" />
                    Connect Wallet
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Connect Wallet</DialogTitle>
                    <DialogDescription>
                        Connect your blockchain wallet to access VeritasVote.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <Button
                        onClick={handleConnectClick}
                        disabled={isConnecting}
                        className="w-full bg-yellow-400 hover:bg-yellow-500 text-black font-semibold"
                    >
                        {isConnecting ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Connecting...
                            </>
                        ) : (
                            <>
                                <img src="https://pera-wallet-connect.perawallet.app/static/media/pera-wallet-logo.75878160.svg" alt="Pera" className="mr-2 h-5 w-5 rounded" />
                                Connect Pera Mobile
                            </>
                        )}
                    </Button>
                    <p className="text-xs text-center text-muted-foreground mt-2">
                        More wallets coming soon.
                    </p>
                </div>
            </DialogContent>
        </Dialog>
    );
}
