'use client';

import { useState, useEffect, useCallback } from 'react';
import { Search, ShieldAlert, UserCheck } from 'lucide-react';
import { apiService } from '@/services/apiService';
import {
  PageHeader, DSCard, DSCardContent, DSButton, Badge, Input, Select, Label, Textarea, Pagination, TableSkeleton, ErrorBanner, Modal, useToast,
} from '@/components/ui/primitives';

interface AdminUserRow {
  id: string;
  name: string | null;
  phone: string;
  email: string | null;
  state: string | null;
  role: string;
  status: string;
  createdAt: string;
  _count: { farms: number; scans: number; chats: number };
}

interface SupportRow {
  id: number;
  name: string;
  email: string;
  phone: string;
  message: string;
  status: string;
  submittedAt: string;
}

export default function AdminUsersPage() {
  const { notify } = useToast();
  const [tab, setTab] = useState<'users' | 'support'>('users');
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [actionUser, setActionUser] = useState<AdminUserRow | null>(null);
  const [actionType, setActionType] = useState<'status' | 'role'>('status');
  const [newRole, setNewRole] = useState('farmer');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [support, setSupport] = useState<SupportRow[]>([]);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = (await apiService.getAdminUsers({
        page, limit: 20, search: search || undefined, role: roleFilter, status: statusFilter,
      })) as { users: AdminUserRow[]; pagination: { pages: number; total: number } };
      setUsers(res.users || []);
      setPages(res.pagination?.pages || 1);
      setTotal(res.pagination?.total || 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load users.');
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter, statusFilter]);

  const loadSupport = useCallback(async () => {
    try {
      const res = (await apiService.getAdminSupport({ limit: 30 })) as { submissions: SupportRow[] };
      setSupport(res.submissions || []);
    } catch {
      // ignore if role cannot view support
    }
  }, []);

  useEffect(() => { loadUsers(); }, [loadUsers]);
  useEffect(() => { if (tab === 'support') loadSupport(); }, [tab, loadSupport]);

  const executeAction = async () => {
    if (!actionUser || reason.trim().length < 3) {
      notify('Please provide a reason (min 3 characters).', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      if (actionType === 'status') {
        const next = actionUser.status === 'suspended' ? 'active' : 'suspended';
        await apiService.updateAdminUserStatus(actionUser.id, next, reason);
        notify(`User ${next}. Action recorded in audit logs.`, 'success');
      } else {
        await apiService.updateAdminUserRole(actionUser.id, newRole, reason);
        notify('User role updated and audited.', 'success');
      }
      setActionUser(null);
      setReason('');
      loadUsers();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Action denied or failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management & Support"
        description="Server-side paginated directory with least-privilege contact masking, audited suspension, and role assignment."
      />

      <div className="inline-flex p-1 rounded-xl bg-white border border-[#CAD8D4]">
        <button type="button" onClick={() => setTab('users')} className={`px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${tab === 'users' ? 'bg-[#0E4D5C] text-white' : 'text-[#496168]'}`}>Users ({total})</button>
        <button type="button" onClick={() => setTab('support')} className={`px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${tab === 'support' ? 'bg-[#0E4D5C] text-white' : 'text-[#496168]'}`}>Support Requests</button>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadUsers} />}

      {tab === 'users' ? (
        <>
          <DSCard>
            <DSCardContent className="grid sm:grid-cols-3 gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#536B72] absolute left-3 top-1/2 -translate-y-1/2" />
                <Input aria-label="Search users" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search name, phone, email..." className="pl-9" />
              </div>
              <Select aria-label="Role filter" value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}>
                <option value="all">All Roles</option>
                {['farmer', 'super_admin', 'ops_admin', 'agri_expert', 'content_editor', 'analyst', 'support_agent'].map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </Select>
              <Select aria-label="Status filter" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
              </Select>
            </DSCardContent>
          </DSCard>

          <DSCard className="overflow-hidden">
            {loading ? <TableSkeleton rows={6} cols={6} /> : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-[#EAF1EF] text-[#496168] text-xs uppercase">
                      <tr>
                        <th className="px-4 py-3">Account</th>
                        <th className="px-4 py-3">Region</th>
                        <th className="px-4 py-3">Role / Status</th>
                        <th className="px-4 py-3">Usage</th>
                        <th className="px-4 py-3">Joined</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DCE7E4]">
                      {users.map((u) => (
                        <tr key={u.id} className="hover:bg-[#F3F6F5]">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#172D32]">{u.name || 'Unnamed'}</p>
                            <p className="text-[11px] text-[#536B72]">{u.phone} {u.email ? `· ${u.email}` : ''}</p>
                          </td>
                          <td className="px-4 py-3 text-xs text-[#496168]">{u.state || '—'}</td>
                          <td className="px-4 py-3 space-x-1">
                            <Badge tone="neutral">{u.role}</Badge>
                            <Badge tone={u.status === 'suspended' ? 'danger' : 'sage'}>{u.status}</Badge>
                          </td>
                          <td className="px-4 py-3 text-xs text-[#496168] tabular-nums">{u._count.farms} farms · {u._count.scans} scans</td>
                          <td className="px-4 py-3 text-xs text-[#536B72] tabular-nums">{new Date(u.createdAt).toLocaleDateString()}</td>
                          <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                            <DSButton size="sm" variant="outline" onClick={() => { setActionUser(u); setActionType('role'); setNewRole(u.role); }}>Role</DSButton>
                            <DSButton
                              size="sm"
                              variant={u.status === 'suspended' ? 'secondary' : 'danger'}
                              onClick={() => { setActionUser(u); setActionType('status'); }}
                            >
                              {u.status === 'suspended' ? <UserCheck className="w-3.5 h-3.5" /> : <ShieldAlert className="w-3.5 h-3.5" />}
                            </DSButton>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Pagination page={page} pages={pages} total={total} onPageChange={setPage} />
              </>
            )}
          </DSCard>
        </>
      ) : (
        <DSCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#EAF1EF] text-[#496168] text-xs uppercase">
                <tr>
                  <th className="px-4 py-3">Sender</th>
                  <th className="px-4 py-3">Message</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE7E4]">
                {support.length === 0 ? <tr><td colSpan={4} className="p-8 text-center text-[#536B72]">No support submissions.</td></tr> : support.map((s) => (
                  <tr key={s.id}>
                    <td className="px-4 py-3"><p className="font-semibold">{s.name}</p><p className="text-[11px] text-[#536B72]">{s.email} · {s.phone}</p></td>
                    <td className="px-4 py-3 max-w-md text-xs text-[#496168]">{s.message}</td>
                    <td className="px-4 py-3"><Badge tone={s.status === 'resolved' ? 'sage' : 'amber'}>{s.status}</Badge></td>
                    <td className="px-4 py-3 text-right">
                      {s.status !== 'resolved' && (
                        <DSButton size="sm" variant="secondary" onClick={async () => { await apiService.updateAdminSupport(s.id, 'resolved', 'Reviewed via admin console'); loadSupport(); }}>
                          Resolve
                        </DSButton>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DSCard>
      )}

      <Modal
        open={Boolean(actionUser)}
        onClose={() => { setActionUser(null); setReason(''); }}
        title={actionType === 'status' ? (actionUser?.status === 'suspended' ? 'Reactivate Account' : 'Suspend Account') : 'Update User Role'}
        description="Consequential actions require a reason and are recorded permanently in Audit Logs."
      >
        <div className="space-y-4">
          {actionType === 'role' && (
            <div>
              <Label htmlFor="adm-new-role">New Role</Label>
              <Select id="adm-new-role" value={newRole} onChange={(e) => setNewRole(e.target.value)}>
                {['farmer', 'support_agent', 'content_editor', 'analyst', 'agri_expert', 'ops_admin', 'super_admin'].map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </Select>
            </div>
          )}
          <div>
            <Label htmlFor="adm-reason" required>Audit Reason</Label>
            <Textarea id="adm-reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Explain why this change is authorized..." required />
          </div>
          <div className="flex justify-end gap-2">
            <DSButton variant="outline" onClick={() => setActionUser(null)}>Cancel</DSButton>
            <DSButton variant={actionType === 'status' && actionUser?.status !== 'suspended' ? 'danger' : 'primary'} loading={submitting} onClick={executeAction}>
              Confirm Action
            </DSButton>
          </div>
        </div>
      </Modal>
    </div>
  );
}
