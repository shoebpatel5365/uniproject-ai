import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  FolderGit2,
  Search,
  Users,
  GraduationCap,
  Calendar,
  ArrowRight,
  Filter,
} from 'lucide-react';
import { projectService } from '../services/projectService';
import { HealthGauge } from '../components/HealthGauge';
import { Project } from '../types';

export const ProjectsCatalog: React.FC = () => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ['projects-catalog'],
    queryFn: projectService.listProjects,
  });

  const filteredProjects = projects.filter((p: Project) => {
    const matchesSearch =
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.description?.toLowerCase().includes(search.toLowerCase()) ||
      p.teacher?.full_name?.toLowerCase().includes(search.toLowerCase());

    const matchesStatus = statusFilter === 'ALL' || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-slate-800 bg-slate-950 p-6 shadow-xl">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-mono text-brand-400 bg-brand-500/10 px-2 py-0.5 rounded border border-brand-500/20">
            ACADEMIC CAPSTONE REPOSITORY
          </span>
        </div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Active Projects & Workspaces</h1>
        <p className="text-xs text-slate-400 mt-1 max-w-xl">
          Browse all registered university capstone projects, telemetry health ratings, and team workspaces.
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
            placeholder="Search projects by title, keywords, or faculty supervisor..."
            className="w-full rounded-xl border border-slate-800 bg-slate-950 pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-brand-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {['ALL', 'PLANNING', 'ACTIVE', 'SUBMITTED', 'COMPLETED'].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-2 rounded-xl text-xs font-mono font-medium transition ${
                statusFilter === s
                  ? 'bg-brand-600 text-white font-semibold'
                  : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Projects Grid */}
      {isLoading ? (
        <div className="flex h-48 items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500" />
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-950/40 p-12 text-center">
          <FolderGit2 className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h4 className="text-sm font-semibold text-slate-300">No projects found</h4>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Try adjusting your search criteria or filter options.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredProjects.map((proj: Project) => (
            <Link
              key={proj.id}
              to={`/projects/${proj.id}/overview`}
              className="rounded-2xl border border-slate-800 bg-slate-950 p-5 hover:border-brand-500/50 transition flex flex-col justify-between group shadow-lg"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-brand-500/10 text-brand-400 border border-brand-500/20 font-semibold">
                    {proj.department?.code || 'CSE'}
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-slate-300 border border-slate-800">
                    {proj.status}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-white group-hover:text-brand-400 transition line-clamp-2">
                    {proj.title}
                  </h3>
                  <p className="text-xs text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                    {proj.description || 'No project description provided.'}
                  </p>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-900 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <span className="text-[10px] text-slate-500 font-mono block">Supervisor</span>
                    <span className="text-xs font-medium text-slate-300">
                      {proj.teacher?.full_name || 'Faculty Advisor'}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-500 font-mono block">Health Index</span>
                    <HealthGauge score={proj.health_score} size="sm" />
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-brand-400 group-hover:translate-x-1 transition font-medium pt-1">
                  <span>Enter Workspace</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};
