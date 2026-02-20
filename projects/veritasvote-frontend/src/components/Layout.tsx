import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';

export default function Layout() {
    return (
        <div className="min-h-screen flex flex-col bg-background text-foreground transition-colors duration-300">
            <Navbar />

            <main className="flex-1 container mx-auto p-4 md:p-8 animate-in fade-in duration-500">
                <Outlet />
            </main>

            <footer className="border-t bg-muted/50 p-6 text-center text-sm text-muted-foreground mt-auto">
                <p>VeritasVote — Built on Algorand</p>
                <p className="text-xs mt-2 opacity-70">&copy; {new Date().getFullYear()} All rights reserved.</p>
            </footer>
        </div>
    );
}
