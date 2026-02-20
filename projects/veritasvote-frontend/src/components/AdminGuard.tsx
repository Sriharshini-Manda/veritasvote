import { Outlet } from 'react-router-dom';
import { useWalletAddress } from '@/hooks/useWalletAddress';
import { Button } from '@/components/ui/button';
import { ShieldAlert } from 'lucide-react';
import { WalletConnect } from './WalletConnect';

export default function AdminGuard() {
    const { address, isConnected } = useWalletAddress();
    const adminWallet = import.meta.env.VITE_ADMIN_WALLET;

    if (!isConnected) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-4">
                <ShieldAlert className="h-16 w-16 text-muted-foreground" />
                <h2 className="text-2xl font-bold">Admin Access Required</h2>
                <p className="text-muted-foreground max-w-md">
                    Please connect your administrator wallet to access this section.
                </p>
                <WalletConnect />
            </div>
        );
    }

    if (address !== adminWallet) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-4">
                <ShieldAlert className="h-16 w-16 text-destructive" />
                <h2 className="text-2xl font-bold text-destructive">Access Denied</h2>
                <p className="text-muted-foreground max-w-md">
                    The connected wallet is not authorized to access the admin dashboard.
                </p>
                <div className="p-4 bg-muted rounded-lg font-mono text-sm">
                    Connected: {address}
                </div>
                <Button variant="outline" onClick={() => window.location.href = '/'}>
                    Return to Home
                </Button>
            </div>
        );
    }

    return <Outlet />;
}
