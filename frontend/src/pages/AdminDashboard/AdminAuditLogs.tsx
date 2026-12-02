import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Shield, RefreshCw, Key, User, FileText, Lock } from 'lucide-react';
import { adminJobAgentService, AuditLogItem } from '../../services/adminJobAgentService';

export function AdminAuditLogs() {
  const [limit, setLimit] = useState(50);

  const { data: logs, isLoading, refetch } = useQuery({
    queryKey: ['admin-audit-logs', limit],
    queryFn: () => adminJobAgentService.getAuditLogs(limit),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2" style={{ color: 'var(--color-foreground)' }}>
            <Shield className="w-6 h-6 text-emerald-400" />
            Security & System Audit Logs
          </h1>
          <p className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>
            Immutable record of sensitive system actions, authentication events, job approvals, and security updates.
          </p>
        </div>
        <button
          onClick={() => refetch()}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border border-gray-700 text-gray-300 hover:bg-gray-800"
        >
          <RefreshCw className="w-4 h-4" /> Refresh Logs
        </button>
      </div>

      {isLoading ? (
        <div className="p-8 text-center text-sm" style={{ color: 'var(--color-muted-foreground)' }}>Loading audit logs...</div>
      ) : !logs?.length ? (
        <div className="card p-8 text-center space-y-3">
          <Shield className="w-12 h-12 text-gray-500 mx-auto" />
          <h3 className="font-semibold text-lg" style={{ color: 'var(--color-foreground)' }}>No Audit Logs Recorded</h3>
          <p className="text-sm" style={{ color: 'var(--color-muted-foreground)' }}>Security audit events will be recorded here automatically.</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b" style={{ borderColor: 'var(--color-border)', color: 'var(--color-muted-foreground)' }}>
                  <th className="px-4 py-3 font-semibold text-xs uppercase">Timestamp</th>
                  <th className="px-4 py-3 font-semibold text-xs uppercase">User & Role</th>
                  <th className="px-4 py-3 font-semibold text-xs uppercase">Action</th>
                  <th className="px-4 py-3 font-semibold text-xs uppercase">Resource</th>
                  <th className="px-4 py-3 font-semibold text-xs uppercase">Details</th>
                  <th className="px-4 py-3 font-semibold text-xs uppercase">IP Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800 text-xs">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-800/40">
                    <td className="px-4 py-3 text-gray-400 font-mono">
                      {log.created_at ? new Date(log.created_at).toLocaleString() : 'N/A'}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-white">{log.user_email || 'System'}</p>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-950 text-blue-400 border border-blue-800/40">
                        {log.role || 'system'}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-emerald-400">
                      {log.action}
                    </td>
                    <td className="px-4 py-3 text-gray-300 font-mono">
                      {log.resource || '—'}
                    </td>
                    <td className="px-4 py-3 text-gray-400 max-w-xs truncate">
                      {log.details || '—'}
                    </td>
                    <td className="px-4 py-3 text-gray-500 font-mono">
                      {log.ip_address || '127.0.0.1'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
