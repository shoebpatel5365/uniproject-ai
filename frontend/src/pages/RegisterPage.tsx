import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  GraduationCap,
  Award,
  Lock,
  Mail,
  User as UserIcon,
  ArrowRight,
  AlertCircle,
  Building,
  Briefcase,
  Eye,
  EyeOff,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { authService } from '../services/authService';
import { adminService } from '../services/adminService';
import { useAuthStore } from '../stores/authStore';
import { Department } from '../types';

export const RegisterPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [role, setRole] = useState<'STUDENT' | 'TEACHER'>('STUDENT');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [studentId, setStudentId] = useState('');
  const [facultyId, setFacultyId] = useState('');
  const [designation, setDesignation] = useState('Assistant Professor');
  const [departmentId, setDepartmentId] = useState('');
  const [departments, setDepartments] = useState<Department[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loginStore = useAuthStore((state) => state.login);
  const navigate = useNavigate();

  useEffect(() => {
    const qEmail = searchParams.get('email');
    const qRole = searchParams.get('role');
    if (qEmail) setEmail(qEmail.trim());
    if (qRole === 'STUDENT' || qRole === 'TEACHER') setRole(qRole);
  }, [searchParams]);

  useEffect(() => {
    adminService.listDepartments()
      .then((data) => {
        setDepartments(data);
        if (data.length > 0 && !departmentId) {
          setDepartmentId(data[0].id);
        }
      })
      .catch(() => {});
  }, []);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail) {
      setError('Please provide a valid email address.');
      return;
    }

    // Client-side domain validation for Teachers
    if (role === 'TEACHER' && !trimmedEmail.includes('mgmu')) {
      setError('Teacher registration requires an official university email containing "mgmu" (e.g. yourname@mgmu.ac.in). Personal emails are reserved for students.');
      return;
    }

    setLoading(true);

    try {
      const data = await authService.register({
        email: trimmedEmail,
        password,
        full_name: fullName.trim(),
        role,
        department_id: departmentId || undefined,
        student_id_number: role === 'STUDENT' ? studentId.trim() : undefined,
        faculty_id_number: role === 'TEACHER' ? facultyId.trim() : undefined,
        designation: role === 'TEACHER' ? designation.trim() : undefined,
      });
      loginStore(data);
      if (data.role === 'STUDENT') navigate('/student/dashboard');
      else if (data.role === 'TEACHER') navigate('/teacher/dashboard');
      else navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.message || err.response?.data?.detail || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-10 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background ambient lighting */}
      <div
        className={`absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[650px] h-[650px] rounded-full blur-3xl pointer-events-none transition-all duration-500 ${
          role === 'STUDENT' ? 'bg-brand-600/10' : 'bg-purple-600/10'
        }`}
      />

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10 text-center px-4">
        <div className="flex justify-center mb-3">
          <div
            className={`p-3.5 rounded-2xl shadow-xl ring-1 ring-white/20 text-white transition-all ${
              role === 'STUDENT'
                ? 'bg-gradient-to-tr from-brand-600 to-indigo-600 shadow-brand-500/25'
                : 'bg-gradient-to-tr from-purple-700 to-indigo-600 shadow-purple-500/25'
            }`}
          >
            {role === 'STUDENT' ? <GraduationCap className="w-8 h-8" /> : <Award className="w-8 h-8" />}
          </div>
        </div>
        <h1 className="text-xl font-bold tracking-tight text-white uppercase font-sans">
          MGM University (MGMU)
        </h1>
        <p className="mt-1 text-xs text-slate-400">
          Official Institutional Academic Portal Registration
        </p>
      </div>

      <div className="mt-6 sm:mx-auto sm:w-full sm:max-w-md relative z-10 px-4">
        <div className="bg-slate-900/90 border border-slate-800 py-8 px-6 shadow-2xl rounded-2xl sm:px-10 backdrop-blur-xl">
          {/* Role selector tab */}
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-950 p-1 mb-5 border border-slate-800">
            <button
              type="button"
              onClick={() => {
                setRole('STUDENT');
                setError(null);
              }}
              className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition ${
                role === 'STUDENT' ? 'bg-brand-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              Student
            </button>
            <button
              type="button"
              onClick={() => {
                setRole('TEACHER');
                setError(null);
              }}
              className={`flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-lg transition ${
                role === 'TEACHER' ? 'bg-purple-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Award className="w-4 h-4" />
              Faculty / Teacher
            </button>
          </div>

          <form className="space-y-4" onSubmit={handleRegister}>
            {error && (
              <div className="p-3.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-start gap-2.5 animate-in fade-in">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-400" />
                <span className="leading-relaxed">{error}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300">Full Legal Name</label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <UserIcon className="h-4 w-4" />
                </div>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={role === 'STUDENT' ? 'e.g. Rahul Sharma' : 'e.g. Prof. Rajesh Kapoor'}
                  className="block w-full pl-9 pr-3 py-2 text-xs bg-slate-950/90 border border-slate-700/80 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300">
                {role === 'TEACHER' ? (
                  <span className="flex items-center gap-1.5">
                    Official University Email <span className="text-purple-400 font-mono text-[11px]">(*@mgmu.ac.in)</span>
                  </span>
                ) : (
                  'Student Email Address (Personal or University)'
                )}
              </label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <Mail className="h-4 w-4" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={
                    role === 'TEACHER'
                      ? 'e.g. yourname@mgmu.ac.in'
                      : 'e.g. rahul.sharma@gmail.com'
                  }
                  className={`block w-full pl-9 pr-3 py-2 text-xs bg-slate-950/90 border border-slate-700/80 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-1 ${
                    role === 'TEACHER'
                      ? 'focus:ring-purple-500 focus:border-purple-500'
                      : 'focus:ring-brand-500 focus:border-brand-500'
                  }`}
                />
              </div>
              {role === 'TEACHER' ? (
                <p className="mt-1 text-[10px] text-purple-300 font-mono">
                  Faculty authentication strictly requires an @mgmu.ac.in university domain email.
                </p>
              ) : (
                <p className="mt-1 text-[10px] text-slate-500">
                  Students may use Gmail, personal, or college email addresses.
                </p>
              )}
            </div>

            {/* Department dropdown */}
            {departments.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-slate-300">Academic Department</label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                    <Briefcase className="h-4 w-4" />
                  </div>
                  <select
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                    className="block w-full pl-9 pr-3 py-2 text-xs bg-slate-950/90 border border-slate-700/80 rounded-lg text-white focus:outline-none focus:ring-1 focus:ring-brand-500"
                  >
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.id} className="bg-slate-900 text-white">
                        {dept.name} ({dept.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {role === 'STUDENT' ? (
              <div>
                <label className="block text-xs font-semibold text-slate-300">Student Roll / Registration Number</label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                    <Building className="h-4 w-4" />
                  </div>
                  <input
                    type="text"
                    required
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="e.g. 2024-CS-042 or 21BCE1042"
                    className="block w-full pl-9 pr-3 py-2 text-xs bg-slate-950/90 border border-slate-700/80 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300">Faculty Employee ID</label>
                  <input
                    type="text"
                    required
                    value={facultyId}
                    onChange={(e) => setFacultyId(e.target.value)}
                    placeholder="e.g. MGM-FAC-042"
                    className="mt-1 block w-full px-3 py-2 text-xs bg-slate-950/90 border border-slate-700/80 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300">Designation</label>
                  <input
                    type="text"
                    required
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    placeholder="Associate Professor, HOD..."
                    className="mt-1 block w-full px-3 py-2 text-xs bg-slate-950/90 border border-slate-700/80 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-purple-500"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300">Password</label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="block w-full pl-9 pr-10 py-2 text-xs bg-slate-950/90 border border-slate-700/80 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-300 transition"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full mt-2 flex justify-center items-center gap-2 py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-xs font-semibold text-white transition disabled:opacity-50 ${
                role === 'STUDENT'
                  ? 'bg-brand-600 hover:bg-brand-500'
                  : 'bg-purple-600 hover:bg-purple-500'
              }`}
            >
              {loading ? 'Creating Official Account...' : 'Complete ERP Registration'}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-slate-800 text-center text-xs text-slate-400">
            Already registered?{' '}
            <Link
              to={role === 'STUDENT' ? '/student/login' : '/teacher/login'}
              className="font-semibold text-brand-400 hover:text-brand-300 underline"
            >
              Sign In to {role === 'STUDENT' ? 'Student Portal' : 'Faculty Portal'}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
