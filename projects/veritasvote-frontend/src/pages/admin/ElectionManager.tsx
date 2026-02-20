import { useState, useEffect } from 'react';
import { getAllElections } from '@/lib/supabase';
import type { Election } from '@/types';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { PlusCircle, Loader2, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function ElectionManager() {
    const [elections, setElections] = useState<Election[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchElections();
    }, []);

    async function fetchElections() {
        try {
            setLoading(true);
            const data = await getAllElections();
            setElections(data);
        } catch (error) {
            console.error('Failed to fetch elections:', error);
        } finally {
            setLoading(false);
        }
    }

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'voting':
                return <Badge className="bg-green-500">Voting Active</Badge>;
            case 'reg_open':
                return <Badge className="bg-blue-500">Registration Open</Badge>;
            case 'closed':
                return <Badge variant="secondary">Closed</Badge>;
            case 'upcoming':
            default:
                return <Badge variant="outline">Upcoming</Badge>;
        }
    };

    return (
        <div className="max-w-6xl mx-auto py-8 px-4">
            <div className="flex items-center gap-4 mb-6">
                <Button variant="ghost" size="icon" asChild>
                    <Link to="/admin"><ArrowLeft className="h-4 w-4" /></Link>
                </Button>
                <h1 className="text-3xl font-bold tracking-tight">Election Manager</h1>
            </div>

            <div className="flex justify-between items-center mb-6">
                <p className="text-muted-foreground">
                    Manage election lifecycles, candidates, and results.
                </p>
                <Button>
                    <PlusCircle className="mr-2 h-4 w-4" /> Create Election
                </Button>
            </div>

            <div className="border rounded-lg">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Title</TableHead>
                            <TableHead>Category</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Dates</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={5} className="h-24 text-center">
                                    <Loader2 className="mx-auto h-6 w-6 animate-spin" />
                                </TableCell>
                            </TableRow>
                        ) : elections.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                                    No elections found. Create your first one!
                                </TableCell>
                            </TableRow>
                        ) : (
                            elections.map((election) => (
                                <TableRow key={election.id}>
                                    <TableCell className="font-medium">{election.title}</TableCell>
                                    <TableCell className="capitalize">{election.category.replace('_', ' ')}</TableCell>
                                    <TableCell>{getStatusBadge(election.status)}</TableCell>
                                    <TableCell className="text-sm">
                                        {new Date(election.created_at).toLocaleDateString()}
                                    </TableCell>
                                    <TableCell className="text-right space-x-2">
                                        <Button variant="outline" size="sm" asChild>
                                            <Link to={`/admin/elections/${election.id}/candidates`}>Candidates</Link>
                                        </Button>
                                        <Button variant="secondary" size="sm">
                                            Edit
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>
        </div>
    );
}
