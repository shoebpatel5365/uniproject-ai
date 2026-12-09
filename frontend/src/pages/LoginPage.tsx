import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  GraduationCap,
  Award,
  Lock,
  Mail,
  ArrowRight,
  AlertCircle,
  ShieldCheck,
  UserCheck,
  BookOpen,
  Building2,
  CheckCircle,
} from 'lucide-react';
import { authService } from '../services/authService';
import { useAuthStore } from '../stores/authStore';

export const LoginPage: React.FC = () => {
  const [selectedPortal, setSelectedPortal] = useState<'STUDENT' | 'TEACHER'>('STUDENT');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loginStore = useAuthStore((state) => state.login);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const data = await authService.login(identifier.trim(), password, selectedPortal);
      loginStore(data);
      if (data.role === 'STUDENT') navigate('/student/dashboard');
      else if (data.role === 'TEACHER') navigate('/teacher/dashboard');
      else if (data.role === 'ADMIN') navigate('/admin/dashboard');
      else navigate('/');
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.detail ||
        `Invalid credentials for ${selectedPortal === 'STUDENT' ? 'Student' : 'Faculty'} Portal.`
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-10 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background ambient lighting */}
      <div
        className={`absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] rounded-full blur-3xl pointer-events-none transition-all duration-700 ${
          selectedPortal === 'STUDENT' ? 'bg-brand-600/10' : 'bg-purple-600/10'
        }`}
      />

      {/* Header Emblem */}
      <div className="sm:mx-auto sm:w-full sm:max-w-lg relative z-10 text-center px-4">
        <div className="flex justify-center mb-3">
          <div
            className={`p-3.5 rounded-2xl shadow-xl ring-1 ring-white/25 text-white transition-all duration-500 ${
              selectedPortal === 'STUDENT'
                ? 'bg-gradient-to-tr from-brand-700 to-brand-500 shadow-brand-500/25'
                : 'bg-gradient-to-tr from-purple-700 to-purple-500 shadow-purple-500/25'
            }`}
          >
            {selectedPortal === 'STUDENT' ? (
              <GraduationCap className="w-8 h-8" />
            ) : (
              <Award className="w-8 h-8" />
            )}
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800/80 border border-slate-700/80 text-[11px] font-mono text-slate-300 mb-2">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          MGM UNIVERSITY ERP GATEWAY
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
          MGM University (MGMU)
        </h2>
        <p className="mt-1 text-xs text-slate-400 max-w-sm mx-auto">
          Central Academic ERP Portal for Students & Faculty
        </p>


        {/* Dedicated Portal Selection Buttons */}
        <div className="mt-6 grid grid-cols-2 gap-3 p-1.5 bg-slate-900/90 border border-slate-800 rounded-2xl max-w-md mx-auto shadow-xl">
          <button
            type="button"
            onClick={() => {
              setSelectedPortal('STUDENT');
              setError(null);
            }}
            className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold transition-all ${
              selectedPortal === 'STUDENT'
                ? 'bg-brand-600 text-white shadow-md shadow-brand-600/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            <span>Student Portal</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedPortal('TEACHER');
              setError(null);
            }}
            className={`flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-bold transition-all ${
              selectedPortal === 'TEACHER'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>Faculty Portal</span>
          </button>
        </div>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4">
        <div className="bg-slate-900/90 border border-slate-800 py-7 px-6 shadow-2xl rounded-2xl sm:px-10 backdrop-blur-xl">
          {/* Active Portal Header Banner */}
          <div
            className={`mb-5 p-3 rounded-xl border text-xs flex items-center justify-between ${
              selectedPortal === 'STUDENT'
                ? 'bg-brand-500/10 border-brand-500/30 text-brand-300'
                : 'bg-purple-500/10 border-purple-500/30 text-purple-300'
            }`}
          >
            <div className="flex items-center gap-2">
              {selectedPortal === 'STUDENT' ? (
                <BookOpen className="w-4 h-4 text-brand-400" />
              ) : (
                <Award className="w-4 h-4 text-purple-400" />
              )}
              <span className="font-semibold">
                Signing into {selectedPortal === 'STUDENT' ? 'Student ERP Portal' : 'Faculty Supervisor Portal'}
              </span>
            </div>
            <Link
              to={selectedPortal === 'STUDENT' ? '/student/login' : '/teacher/login'}
              className="text-[10px] font-mono hover:underline"
            >
              Direct URL →
            </Link>
          </div>

          <form className="space-y-4" onSubmit={handleLogin}>
            {error && (
              <div className="p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-400" />
                <span className="leading-relaxed">{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300">
                {selectedPortal === 'STUDENT'
                  ? 'Student Roll / ID Number or University Email'
                  : 'Faculty ID Number or Academic Email'}
              </label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <Mail className="h-4 w-4" />
                </div>
                <input
                  type="text"
                  required
                  autoFocus
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={
                    selectedPortal === 'STUDENT'
                      ? 'e.g. rahul.sharma@gmail.com or 2024-CS-042'
                      : 'e.g. prof.kapoor@mgmu.ac.in or MGM-FAC-042'
                  }

                  className={`block w-full pl-9 pr-3 py-2 text-xs bg-slate-950/90 border border-slate-700/80 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-1 ${
                    selectedPortal === 'STUDENT'
                      ? 'focus:ring-brand-500 focus:border-brand-500'
                      : 'focus:ring-purple-500 focus:border-purple-500'
                  }`}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-slate-300">Password</label>
                <Link
                  to="/forgot-password"
                  tabIndex={-1}
                  className={`text-[11px] transition ${
                    selectedPortal === 'STUDENT'
                      ? 'text-brand-400 hover:text-brand-300'
                      : 'text-purple-400 hover:text-purple-300'
                  }`}
                >
                  Forgot password?
                </Link>
              </div>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your confidential password"
                  className={`block w-full pl-9 pr-3 py-2 text-xs bg-slate-950/90 border border-slate-700/80 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-1 ${
                    selectedPortal === 'STUDENT'
                      ? 'focus:ring-brand-500 focus:border-brand-500'
                      : 'focus:ring-purple-500 focus:border-purple-500'
                  }`}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full mt-2 flex justify-center items-center gap-2 py-2.5 px-4 border border-transparent rounded-lg shadow-md text-xs font-semibold text-white transition disabled:opacity-50 ${
                selectedPortal === 'STUDENT'
                  ? 'bg-brand-600 hover:bg-brand-500'
                  : 'bg-purple-600 hover:bg-purple-500'
              }`}
            >
              {loading ? (
                <>Verifying {selectedPortal === 'STUDENT' ? 'Student' : 'Faculty'} Credentials...</>
              ) : (
                <>
                  <UserCheck className="w-3.5 h-3.5" />
                  Sign In to {selectedPortal === 'STUDENT' ? 'Student Portal' : 'Faculty Portal'}
                  <ArrowRight className="w-3.5 h-3.5 ml-0.5" />
                </>
              )}
            </button>
          </form>

          {/* Registration Section */}
          <div className="mt-5 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs">
            <span className="text-slate-400">Need an account?</span>
            <Link
              to="/register"
              className={`inline-flex items-center gap-1 font-semibold transition ${
                selectedPortal === 'STUDENT'
                  ? 'text-brand-400 hover:text-brand-300'
                  : 'text-purple-400 hover:text-purple-300'
              }`}
            >
              Enroll / Register <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {/* Academic Isolation Disclaimer */}
          <div className="mt-5 p-3 rounded-xl bg-slate-950/70 border border-slate-800/70 text-[11px] text-slate-400 leading-relaxed flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
            <div>
              <strong className="text-slate-300">Identity Security:</strong> Student and Faculty portals are strictly separated. Cross-role logins are prohibited and logged for academic audit.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
