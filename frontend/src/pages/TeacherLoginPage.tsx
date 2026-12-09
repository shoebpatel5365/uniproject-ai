import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Award,
  Lock,
  Mail,
  ArrowRight,
  AlertCircle,
  ShieldCheck,
  UserCheck,
  BookOpen,
  Eye,
  EyeOff,
  Building2,
  Briefcase,
  Sparkles,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { authService } from '../services/authService';
import { useAuthStore } from '../stores/authStore';

export const TeacherLoginPage: React.FC = () => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [emailCheckLoading, setEmailCheckLoading] = useState(false);
  const [emailStatus, setEmailStatus] = useState<{
    checked: boolean;
    exists: boolean;
    role?: string | null;
    fullName?: string | null;
  } | null>(null);

  const [authFeedback, setAuthFeedback] = useState<{
    type: 'NOT_FOUND' | 'STUDENT_DETECTED' | 'WRONG_PASSWORD' | 'DOMAIN_NOTICE' | 'GENERIC_ERROR';
    message: string;
    suggestedEmail?: string;
  } | null>(null);

  const loginStore = useAuthStore((state) => state.login);
  const navigate = useNavigate();

  const handleBlurEmail = async () => {
    const trimmed = identifier.trim();
    if (trimmed.length > 4 && trimmed.includes('@') && trimmed.includes('.')) {
      if (!trimmed.toLowerCase().includes('mgmu')) {
        setAuthFeedback({
          type: 'DOMAIN_NOTICE',
          message: 'Note: MGMU Faculty supervisors must use official university email addresses containing "mgmu" (e.g. yourname@mgmu.ac.in). Personal emails like Gmail or Yahoo are reserved for students.',
        });
        return;
      }

      setEmailCheckLoading(true);
      try {
        const res = await authService.checkEmail(trimmed);
        setEmailStatus({
          checked: true,
          exists: res.exists,
          role: res.role,
          fullName: res.full_name,
        });

        if (!res.exists) {
          setAuthFeedback({
            type: 'NOT_FOUND',
            message: `No faculty supervisor account found for "${trimmed}". You can register as an MGMU faculty member.`,
            suggestedEmail: trimmed,
          });
        } else if (res.role === 'STUDENT') {
          setAuthFeedback({
            type: 'STUDENT_DETECTED',
            message: `Account "${trimmed}" is registered as a Student (${res.full_name || 'Student'}). Please use the Student ERP Portal.`,
          });
        } else {
          // Exists as faculty
          if (authFeedback?.type === 'NOT_FOUND' || authFeedback?.type === 'DOMAIN_NOTICE') {
            setAuthFeedback(null);
          }
        }
      } catch {
        // Silently skip
      } finally {
        setEmailCheckLoading(false);
      }
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthFeedback(null);

    const trimmedId = identifier.trim();
    if (!trimmedId) {
      setAuthFeedback({
        type: 'GENERIC_ERROR',
        message: 'Please enter your registered Faculty ID Number or Institutional Email.',
      });
      return;
    }
    if (!password) {
      setAuthFeedback({
        type: 'GENERIC_ERROR',
        message: 'Please enter your password.',
      });
      return;
    }

    setLoading(true);

    try {
      // Pass expectedRole='TEACHER' for strict ERP portal separation
      const data = await authService.login(trimmedId, password, 'TEACHER');
      loginStore(data);
      if (data.role === 'ADMIN') {
        navigate('/admin/dashboard');
      } else {
        navigate('/teacher/dashboard');
      }
    } catch (err: any) {
      const status = err.response?.status;
      const msg = err.response?.data?.message || err.response?.data?.detail || '';
      const errorCode = err.response?.data?.error;

      if (status === 404 || errorCode === 'NOT_FOUND' || msg.toLowerCase().includes('no account found')) {
        setAuthFeedback({
          type: 'NOT_FOUND',
          message: msg || `No faculty supervisor account found for "${trimmedId}".`,
          suggestedEmail: trimmedId.includes('@') ? trimmedId : undefined,
        });
      } else if (status === 403 || errorCode === 'FORBIDDEN' || msg.includes('Student')) {
        setAuthFeedback({
          type: 'STUDENT_DETECTED',
          message: msg || 'Student account detected. Students cannot access the Faculty Portal.',
        });
      } else if (status === 401 || errorCode === 'UNAUTHORIZED' || msg.toLowerCase().includes('password')) {
        setAuthFeedback({
          type: 'WRONG_PASSWORD',
          message: msg || 'Incorrect password for this faculty account. Please verify your credentials or reset your password.',
        });
      } else {
        setAuthFeedback({
          type: 'GENERIC_ERROR',
          message: msg || 'Authentication failed. Please verify your credentials.',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-10 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Purple ambient lighting for Faculty supervisor portal */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[650px] bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Portal Switcher Bar */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 mb-4 px-4">
        <div className="flex items-center justify-between p-2 rounded-xl bg-slate-900/80 border border-slate-800 text-xs backdrop-blur-md">
          <span className="flex items-center gap-1.5 text-purple-400 font-semibold pl-2">
            <Award className="w-3.5 h-3.5" />
            Faculty Supervisor ERP Portal
          </span>
          <Link
            to="/student/login"
            className="flex items-center gap-1 px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition font-medium text-[11px]"
          >
            Student Portal →
          </Link>
        </div>
      </div>

      {/* College Name & Official Logo Header */}
      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 text-center px-4">
        <div className="flex justify-center mb-3">
          {/* Institutional Crest / Logo */}
          <div className="p-3.5 bg-gradient-to-tr from-purple-700 to-indigo-600 rounded-2xl shadow-xl shadow-purple-500/25 text-white ring-1 ring-white/20 flex items-center justify-center">
            <Award className="w-10 h-10" />
          </div>
        </div>

        {/* College Name & Identity */}
        <h1 className="text-lg font-bold tracking-tight text-white uppercase font-sans">
          MGM University (MGMU)
        </h1>
        <p className="text-[11px] font-mono tracking-wider text-purple-400 uppercase mt-0.5">
          Faculty Evaluation & Academic Supervision Portal
        </p>

        <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-[11px] font-mono text-purple-300">
          <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
          AUTHORIZED MGMU FACULTY ONLY
        </div>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4">
        <div className="bg-slate-900/90 border border-slate-800 py-8 px-6 shadow-2xl rounded-2xl sm:px-10 backdrop-blur-xl">
          <form className="space-y-4" onSubmit={handleLogin}>
            {authFeedback?.type === 'NOT_FOUND' && (
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-200 text-xs animate-in fade-in">
                <div className="flex items-start gap-2.5">
                  <Sparkles className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
                  <div className="flex-1">
                    <div className="font-semibold text-amber-300">Faculty Account Not Found</div>
                    <p className="mt-1 text-slate-300 leading-relaxed">{authFeedback.message}</p>
                    <div className="mt-3">
                      <Link
                        to={`/register?email=${encodeURIComponent(authFeedback.suggestedEmail || identifier.trim())}&role=TEACHER`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-medium text-xs transition shadow-sm"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        Register Faculty Account →
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {authFeedback?.type === 'STUDENT_DETECTED' && (
              <div className="p-4 rounded-xl bg-brand-500/10 border border-brand-500/25 text-brand-200 text-xs animate-in fade-in">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-brand-400 mt-0.5 flex-shrink-0" />
                  <div className="flex-1">
                    <div className="font-semibold text-brand-300">Student Account Detected</div>
                    <p className="mt-1 text-slate-300 leading-relaxed">{authFeedback.message}</p>
                    <div className="mt-3">
                      <Link
                        to="/student/login"
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white font-medium text-xs transition shadow-sm"
                      >
                        Switch to Student Portal →
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {authFeedback?.type === 'DOMAIN_NOTICE' && (
              <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-200 text-xs flex items-start gap-2.5 animate-in fade-in">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-purple-400" />
                <span className="leading-relaxed">{authFeedback.message}</span>
              </div>
            )}

            {authFeedback?.type === 'WRONG_PASSWORD' && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-start gap-2.5 animate-in fade-in">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-400" />
                <div className="flex-1">
                  <div className="font-semibold text-rose-300">Incorrect Password</div>
                  <p className="mt-0.5 text-slate-300 leading-relaxed">{authFeedback.message}</p>
                </div>
              </div>
            )}

            {authFeedback?.type === 'GENERIC_ERROR' && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-start gap-2.5 animate-in fade-in">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-400" />
                <span className="leading-relaxed">{authFeedback.message}</span>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-slate-300">
                  Official University Email or Faculty ID Number
                </label>
                {emailCheckLoading && (
                  <span className="text-[10px] text-slate-400 flex items-center gap-1">
                    <Loader2 className="w-3 h-3 animate-spin text-purple-400" /> Verifying...
                  </span>
                )}
                {!emailCheckLoading && emailStatus?.checked && emailStatus.exists && emailStatus.role === 'TEACHER' && (
                  <span className="text-[10px] text-purple-400 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> {emailStatus.fullName || 'Verified Faculty'}
                  </span>
                )}
              </div>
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
                  onBlur={handleBlurEmail}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (emailStatus) setEmailStatus(null);
                    if (authFeedback?.type === 'NOT_FOUND' || authFeedback?.type === 'DOMAIN_NOTICE') setAuthFeedback(null);
                  }}
                  placeholder="e.g. prof.kapoor@mgmu.ac.in or MGM-FAC-042"
                  className="block w-full pl-9 pr-3 py-2.5 text-xs bg-slate-950/90 border border-slate-700/80 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500"
                />
              </div>
              <p className="mt-1 text-[10px] text-purple-300 font-mono">
                Requires official university email containing 'mgmu' (e.g. @mgmu.ac.in)
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-slate-300">Faculty Password</label>
                <Link
                  to="/forgot-password"
                  tabIndex={-1}
                  className="text-[11px] text-purple-400 hover:text-purple-300 transition"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="block w-full pl-9 pr-10 py-2.5 text-xs bg-slate-950/90 border border-slate-700/80 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-300 transition focus:outline-none"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 flex justify-center items-center gap-2 py-2.5 px-4 border border-transparent rounded-lg shadow-md text-xs font-semibold text-white bg-purple-600 hover:bg-purple-500 focus:outline-none transition disabled:opacity-50"
            >
              {loading ? (
                <>Authenticating Faculty Credentials...</>
              ) : (
                <>
                  <UserCheck className="w-3.5 h-3.5" />
                  Sign In to Faculty Portal
                  <ArrowRight className="w-3.5 h-3.5 ml-0.5" />
                </>
              )}
            </button>
          </form>

          {/* Academic Governance Notice */}
          <div className="mt-5 p-3 rounded-xl bg-slate-950/70 border border-slate-800/70 text-[11px] text-slate-400 leading-relaxed flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 text-purple-400 flex-shrink-0 mt-0.5" />
            <div>
              <strong className="text-slate-300">Authorized Personnel Only:</strong> Access is restricted to designated academic supervisors, department chairs, and committee evaluators.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeacherLoginPage;
