import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Vote, UserCheck } from "lucide-react";

interface AdminStatsProps {
    stats: {
        totalStudents: number;
        totalElections: number;
        pendingEnrollments: number;
    };
}

export function AdminStats({ stats }: AdminStatsProps) {
    return (
        <div className="grid gap-4 md:grid-cols-3">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Students</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{stats.totalStudents}</div>
                    <p className="text-xs text-muted-foreground">
                        Registered on platform
                    </p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Elections</CardTitle>
                    <Vote className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{stats.totalElections}</div>
                    <p className="text-xs text-muted-foreground">
                        Created to date
                    </p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Pending Approvals</CardTitle>
                    <UserCheck className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{stats.pendingEnrollments}</div>
                    <p className="text-xs text-muted-foreground">
                        Students awaiting verification
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}
