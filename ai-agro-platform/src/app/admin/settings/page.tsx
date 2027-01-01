'use client';

import { useState, useEffect } from 'react';
import { apiService } from '@/services/apiService';
import { PageHeader, DSCard, DSCardHeader, DSCardContent, Badge, ErrorBanner, TableSkeleton } from '@/components/ui/primitives';

interface SettingsData {
  environment: string;
  exportRetentionHours: number;
  storageDriver: string;
  smsProvider: string;
  cronEnabledInApi: boolean;
  roles: string[];
  permissionMatrix: Record<string, string[]>;
}

export default function AdminSettingsPage() {
  const [data, setData] = useState<SettingsData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiService
      .getAdminSettings()
      .then((res) => setData(res as SettingsData))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load settings.'));
  }, []);

  return (
    <div className="space-y-6">
      <PageHeader title="Admin Settings & RBAC Matrix" description="Non-secret runtime configuration and server-enforced least-privilege permission matrix." />
      {error && <ErrorBanner message={error} />}
      {!data ? <TableSkeleton rows={5} cols={4} /> : (
        <>
          <DSCard>
            <DSCardHeader><h2 className="text-sm font-bold">Runtime Flags (Secrets Never Exposed)</h2></DSCardHeader>
            <DSCardContent className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#F3F6F5] border border-[#CAD8D4]"><strong>Env:</strong> {data.environment}</div>
              <div className="p-3 rounded-xl bg-[#F3F6F5] border border-[#CAD8D4]"><strong>Storage:</strong> {data.storageDriver}</div>
              <div className="p-3 rounded-xl bg-[#F3F6F5] border border-[#CAD8D4]"><strong>SMS:</strong> {data.smsProvider}</div>
              <div className="p-3 rounded-xl bg-[#F3F6F5] border border-[#CAD8D4]"><strong>Export TTL:</strong> {data.exportRetentionHours}h</div>
              <div className="p-3 rounded-xl bg-[#F3F6F5] border border-[#CAD8D4]"><strong>API Cron:</strong> {data.cronEnabledInApi ? 'On' : 'Worker only'}</div>
            </DSCardContent>
          </DSCard>

          <DSCard className="overflow-hidden">
            <DSCardHeader><h2 className="text-sm font-bold">Server-Enforced Permission Matrix</h2></DSCardHeader>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#EAF1EF] uppercase text-[#496168]">
                  <tr>
                    <th className="px-4 py-3">Permission</th>
                    {data.roles.map((r) => <th key={r} className="px-3 py-3 text-center whitespace-nowrap">{r.replace('_', ' ')}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE7E4]">
                  {Object.entries(data.permissionMatrix).map(([perm, allowed]) => (
                    <tr key={perm}>
                      <td className="px-4 py-2.5 font-mono font-semibold text-[#172D32] whitespace-nowrap">{perm}</td>
                      {data.roles.map((r) => (
                        <td key={r} className="px-3 py-2.5 text-center">
                          {allowed.includes(r) ? <Badge tone="sage">✓</Badge> : <span className="text-[#9CB3AD]">—</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </DSCard>
        </>
      )}
    </div>
  );
}
