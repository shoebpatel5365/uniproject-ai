import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Users, Search, GraduationCap, Shield, UserCheck, Filter } from 'lucide-react';
import { adminService } from '../services/adminService';
import { User } from '../types';

export const UsersDirectoryPage: React.FC = () => {
  const [selectedRole, setSelectedRole] = useState<string>('');
  const [search, setSearch] = useState<string>('');

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['admin-users-directory', selectedRole],
    queryFn: () => adminService.listUsers(selectedRole || undefined),
  });

  const filteredUsers = users.filter((u: User) => {
    const q = search.toLowerCase();
    return (
      u.full_name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.student_profile?.student_id_number?.toLowerCase().includes(q) ||
      u.teacher_profile?.designation?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 p-6 shadow-xl">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
            SYSTEM DIRECTORY
          </span>
        </div>
        <h1 className="text-2xl font-bold text-white tracking-tight">University Academic Directory</h1>
        <p className="text-xs text-slate-400 mt-1 max-w-xl">
          Comprehensive roster of registered undergraduate students, faculty supervisors, and system administrators.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, roll number, or faculty designation..."
            className="w-full rounded-xl border border-slate-800 bg-slate-950 pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-brand-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {['', 'STUDENT', 'TEACHER', 'ADMIN'].map((r) => (
            <button
              key={r}
              onClick={() => setSelectedRole(r)}
              className={`px-3 py-2 rounded-xl text-xs font-mono font-medium transition ${
                selectedRole === r
                  ? 'bg-brand-600 text-white font-semibold'
                  : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
              }`}
            >
              {r || 'ALL USERS'}
            </button>
          ))}
        </div>
      </div>

      {/* Users Table */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 shadow-xl overflow-hidden">
        {isLoading ? (
          <div className="flex h-48 items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500" />
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-xs">No users match your criteria.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-900/60 border-b border-slate-800 text-[11px] font-mono text-slate-400 uppercase">
                <tr>
                  <th className="py-3 px-4">Full Name</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Identifier / Title</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900">
                {filteredUsers.map((u: User) => (
                  <tr key={u.id} className="hover:bg-slate-900/40 transition">
                    <td className="py-3 px-4 font-medium text-white flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-bold text-slate-300">
                        {u.full_name[0]}
                      </div>
                      <span>{u.full_name}</span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-400">{u.email}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                          u.role?.name === 'ADMIN'
                            ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                            : u.role?.name === 'TEACHER'
                            ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                            : 'bg-brand-500/10 text-brand-400 border border-brand-500/20'
                        }`}
                      >
                        {u.role?.name}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-400">
                      {u.student_profile?.student_id_number ||
                        u.teacher_profile?.designation ||
                        'System Staff'}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 font-mono">
                        <UserCheck className="w-3.5 h-3.5" /> Active
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
