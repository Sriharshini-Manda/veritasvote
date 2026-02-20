import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { ShieldCheck, Users, Vote, FileText, Loader2 } from 'lucide-react';
import { AdminStats } from '@/components/AdminStats';
import { getDashboardStats } from '@/lib/supabase';

export default function Admin() {
    const [stats, setStats] = useState({
        totalStudents: 0,
        totalElections: 0,
        pendingEnrollments: 0,
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function fetchStats() {
            try {
                const data = await getDashboardStats();
                setStats(data);
            } catch (error) {
                console.error('Failed to load admin stats', error);
            } finally {
                setLoading(false);
            }
        }
        fetchStats();
    }, []);

    if (loading) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="max-w-6xl mx-auto py-8 px-4">
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
                    <p className="text-muted-foreground">Manage elections, students, and system settings.</p>
                </div>
                <div className="flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-primary" />
                    <span className="font-semibold text-primary">Admin Access Active</span>
                </div>
            </div>

            {/* Stats Overview */}
            <div className="mb-8">
                <h2 className="text-xl font-semibold mb-4">Overview</h2>
                <AdminStats stats={stats} />
            </div>

            {/* Quick Actions / Navigation */}
            <h2 className="text-xl font-semibold mb-4">Management Modules</h2>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {/* Election Management */}
                <Card className="hover:border-primary/50 transition-colors">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Vote className="h-5 w-5" />
                            Election Manager
                        </CardTitle>
                        <CardDescription>Create, update, and monitor elections.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button asChild className="w-full">
                            <Link to="/admin/elections">Manage Elections</Link>
                        </Button>
                    </CardContent>
                </Card>

                {/* Student Enrollment */}
                <Card className="hover:border-primary/50 transition-colors">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Users className="h-5 w-5" />
                            Student Enrollment
                        </CardTitle>
                        <CardDescription>
                            Verify {stats.pendingEnrollments > 0 ? <span className="text-destructive font-bold">({stats.pendingEnrollments})</span> : ''} pending student enrollments.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button asChild variant="outline" className="w-full">
                            <Link to="/admin/students">Verify Students</Link>
                        </Button>
                    </CardContent>
                </Card>

                {/* Candidate Review */}
                <Card className="hover:border-primary/50 transition-colors">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <FileText className="h-5 w-5" />
                            Candidate Review
                        </CardTitle>
                        <CardDescription>Review and approve candidate applications.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button asChild variant="secondary" className="w-full">
                            <Link to="/admin/elections">Review Candidates</Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
