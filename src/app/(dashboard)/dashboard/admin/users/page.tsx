'use client';

import { useQuery } from '@tanstack/react-query';
import { Loader2, AlertTriangle } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface AdminUser {
  id: string;
  email: string;
  emailVerified: boolean;
  authProvider: string;
  role: 'user' | 'root';
  createdAt: string;
  profile: {
    firstName: string;
    lastName: string;
    username: string | null;
    uniqueId: string;
  } | null;
  subscription: {
    planId: string;
    status: 'pending' | 'authorized' | 'paused' | 'cancelled';
    nextPaymentDate: string | null;
  } | null;
  isExpiringSoon: boolean;
}

function formatDate(value: string | null) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(new Date(value));
}

export default function AdminUsersPage() {
  const { data, isLoading, isError } = useQuery<AdminUser[]>({
    queryKey: ['admin', 'users'],
    queryFn: async () => (await apiClient.admin.listUsers()).data,
  });

  const expiringSoonCount = data?.filter((u) => u.isExpiringSoon).length ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Registered Users</h1>
        <p className="text-sm text-muted-foreground">
          All users registered on the platform, and who has a subscription about to renew.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Users {data ? `(${data.length})` : ''}</CardTitle>
          <CardDescription>
            {expiringSoonCount > 0
              ? `${expiringSoonCount} subscription${expiringSoonCount === 1 ? '' : 's'} expiring within 7 days`
              : 'No subscriptions expiring soon'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          )}

          {isError && (
            <p className="py-8 text-center text-sm text-destructive">
              Failed to load users. You may not have permission to view this page.
            </p>
          )}

          {data && (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Provider</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Subscription</TableHead>
                    <TableHead>Next payment</TableHead>
                    <TableHead>Joined</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">
                        {user.profile ? `${user.profile.firstName} ${user.profile.lastName}` : '—'}
                      </TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell className="capitalize">{user.authProvider}</TableCell>
                      <TableCell>
                        {user.role === 'root' ? (
                          <Badge>root</Badge>
                        ) : (
                          <Badge variant="outline">user</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {user.subscription ? (
                          <Badge
                            variant={
                              user.subscription.status === 'authorized' ? 'default' : 'secondary'
                            }
                          >
                            {user.subscription.status}
                          </Badge>
                        ) : (
                          <span className="text-sm text-muted-foreground">No subscription</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {user.isExpiringSoon ? (
                          <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                            <AlertTriangle className="h-4 w-4" />
                            {formatDate(user.subscription?.nextPaymentDate ?? null)}
                          </span>
                        ) : (
                          formatDate(user.subscription?.nextPaymentDate ?? null)
                        )}
                      </TableCell>
                      <TableCell>{formatDate(user.createdAt)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
