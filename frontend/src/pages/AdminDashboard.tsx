import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Users,
  GraduationCap,
  FolderGit2,
  Building2,
  ShieldAlert,
  Activity,
  UserCheck,
} from 'lucide-react';
import { adminService } from '../services/adminService';
import { User, AuditLogResponse } from '../types';

export const AdminDashboard: React.FC = () => {
  const [selectedRole, setSelectedRole] = useState<string>('');

  const { data: stats } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: adminService.getStats,
  });

  const { data: users = [], isLoading: loadingUsers } = useQuery({
    queryKey: ['admin-users', selectedRole],
    queryFn: () => adminService.listUsers(selectedRole || undefined),
  });

  const { data: auditLogs = [] } = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: () => adminService.listAuditLogs(),
    refetchInterval: 10000,
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 p-6 shadow-xl">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
            SYSTEM ADMINISTRATION
          </span>
        </div>
        <h1 className="text-2xl font-bold text-white tracking-tight">University Oversight & Telemetry</h1>
        <p className="text-xs text-slate-400 mt-1 max-w-xl">
          Aggregated university-wide metrics, active user directories, and real-time auditable security logs.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
          <span className="text-[11px] font-medium text-slate-400">Total Students</span>
          <p className="text-2xl font-bold text-white font-mono mt-1">{stats?.total_students || 0}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
          <span className="text-[11px] font-medium text-slate-400">Faculty Faculty</span>
          <p className="text-2xl font-bold text-white font-mono mt-1">{stats?.total_teachers || 0}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
          <span className="text-[11px] font-medium text-slate-400">Total Projects</span>
          <p className="text-2xl font-bold text-white font-mono mt-1">{stats?.total_projects || 0}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
          <span className="text-[11px] font-medium text-slate-400">Active Workspaces</span>
          <p className="text-2xl font-bold text-brand-400 font-mono mt-1">{stats?.active_projects || 0}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
          <span className="text-[11px] font-medium text-slate-400">Completed Capstones</span>
          <p className="text-2xl font-bold text-emerald-400 font-mono mt-1">{stats?.completed_projects || 0}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
          <span className="text-[11px] font-medium text-slate-400">Departments</span>
          <p className="text-2xl font-bold text-white font-mono mt-1">{stats?.departments_count || 0}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* User Directory (2 cols) */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white uppercase tracking-wider font-mono">
              Academic Directory
            </h2>
            <div className="flex gap-1">
              {['', 'STUDENT', 'TEACHER', 'ADMIN'].map((r) => (
                <button
                  key={r}
                  onClick={() => setSelectedRole(r)}
                  className={`text-[10px] font-mono px-2.5 py-1 rounded transition ${
                    selectedRole === r
                      ? 'bg-brand-600 text-white font-bold'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {r || 'ALL'}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden shadow-sm">
            <table className="min-w-full divide-y divide-slate-800 text-xs">
              <thead className="bg-slate-900/60 font-mono text-slate-400">
                <tr>
                  <th className="px-4 py-3 text-left">Academic Member</th>
                  <th className="px-4 py-3 text-left">Role</th>
                  <th className="px-4 py-3 text-left">Identifier</th>
                  <th className="px-4 py-3 text-left">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {users.slice(0, 10).map((u) => (
                  <tr key={u.id} className="hover:bg-slate-900/40">
                    <td className="px-4 py-2.5">
                      <div className="font-medium text-white">{u.full_name}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{u.email}</div>
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        {u.role?.name}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-slate-400 font-mono text-[11px]">
                      {u.student_profile?.student_id_number ||
                        u.teacher_profile?.faculty_id_number ||
                        'ADMIN-ROOT'}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="text-[10px] text-emerald-400 flex items-center gap-1">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Active
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Audit Log Stream (1 col) */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-white uppercase tracking-wider font-mono">
            System Audit Trail
          </h2>

          <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-3 max-h-[500px] overflow-y-auto">
            {auditLogs.length === 0 ? (
              <div className="text-xs text-slate-500 text-center py-6">No audit records</div>
            ) : (
              auditLogs.slice(0, 15).map((log: any) => (
                <div key={log.id} className="border-b border-slate-800/60 pb-2.5 last:border-none">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono text-brand-400 font-semibold">{log.action}</span>
                    <span className="text-[10px] text-slate-500">
                      {new Date(log.created_at).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">
                    User: {log.user?.full_name || 'System Actor'}
                  </p>
                  <p className="text-[10px] text-slate-500 font-mono">
                    Resource: {log.resource_type} ({log.resource_id?.slice(0, 8) || 'N/A'})
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
