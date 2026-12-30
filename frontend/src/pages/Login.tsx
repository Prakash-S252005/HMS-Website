import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Eye,
  EyeOff,
  HeartPulse,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  User,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ToastContext';

type AuthMode = 'signin' | 'register';

export const Login: React.FC = () => {
  const { isAuthenticated, user, login, registerPatient } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState<AuthMode>('signin');

  // Sign In state — strictly empty on load
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Patient Register state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regPhone, setRegPhone] = useState('');
  const [regAge, setRegAge] = useState('');
  const [regGender, setRegGender] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;

  if (isAuthenticated && user) {
    const target = user.role === 'PATIENT' ? '/appointments' : from || '/';
    return <Navigate to={target} replace />;
  }

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setSubmitting(true);
    try {
      const loggedIn = await login(email, password);
      toast.success(`Welcome back, ${loggedIn.name} (${loggedIn.role})`);
      const target = loggedIn.role === 'PATIENT' ? '/appointments' : from || '/';
      navigate(target, { replace: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Login failed';
      setErrorMsg(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    const parsedAge = Number(regAge);
    if (Number.isNaN(parsedAge) || parsedAge < 0) {
      setErrorMsg('Please enter a valid age (0 or greater).');
      return;
    }
    if (!regGender) {
      setErrorMsg('Please select a gender.');
      return;
    }

    setSubmitting(true);
    try {
      await registerPatient({
        name: regName,
        email: regEmail,
        password: regPassword,
        phoneNumber: regPhone,
        age: parsedAge,
        gender: regGender,
      });
      const msg = 'Registration successful! Please sign in with your email and password.';
      toast.success(msg);
      setSuccessMsg(msg);
      setPassword('');
      setRegName('');
      setRegEmail('');
      setRegPassword('');
      setRegPhone('');
      setRegAge('');
      setRegGender('');
      setMode('signin');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Registration failed';
      setErrorMsg(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMsg('');
    setSuccessMsg('');
    if (nextMode === 'signin') {
      setRegGender('');
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Left Branding Panel */}
      <div className="relative hidden w-1/2 flex-col justify-between gap-8 overflow-hidden bg-gradient-to-br from-teal-700 via-teal-600 to-emerald-700 p-10 text-white lg:flex xl:p-12">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-emerald-400/20 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3.5 pt-1">
          <img
            src="/medcare-logo.svg"
            alt="MedCare HMS Logo"
            className="h-12 w-12 shrink-0 rounded-2xl shadow-lg ring-1 ring-white/25"
          />
          <div>
            <h1 className="text-xl font-bold tracking-tight">MedCare HMS</h1>
            <p className="text-xs font-medium text-teal-100">Hospital Management System</p>
          </div>
        </div>

        <div className="relative z-10 max-w-lg space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-teal-50 ring-1 ring-white/20">
            <Sparkles className="h-3.5 w-3.5" />
            Spring Boot Microservices • API Gateway
          </div>
          <h2 className="text-4xl font-bold leading-tight tracking-tight">
            Unified clinical operations, built for modern care teams &amp; patients.
          </h2>
          <p className="text-base leading-relaxed text-teal-50/90">
            Manage patient registries, doctor schedules, appointment workflows, and medical
            records with secure role-based access control.
          </p>

          <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-3">
            {[
              { icon: ShieldCheck, label: 'Admin', desc: 'Full system control' },
              { icon: Stethoscope, label: 'Doctor', desc: 'Clinical & records' },
              { icon: HeartPulse, label: 'Patient', desc: 'My appointments & records' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="rounded-2xl bg-white/10 p-4 backdrop-blur-xs ring-1 ring-white/15"
                >
                  <Icon className="h-5 w-5 text-emerald-200" />
                  <p className="mt-2 text-sm font-semibold">{item.label}</p>
                  <p className="text-xs text-teal-100/80">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        <p className="relative z-10 text-xs text-teal-100/80">
          Connected to API Gateway at <span className="font-mono">http://localhost:9090/api</span>
        </p>
      </div>

      {/* Right Auth Card */}
      <div className="flex flex-1 flex-col items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          {/* Mobile Brand */}
          <div className="flex items-center gap-3 lg:hidden">
            <img
              src="/medcare-logo.svg"
              alt="MedCare HMS Logo"
              className="h-10 w-10 rounded-2xl shadow-md"
            />
            <div>
              <h1 className="text-lg font-bold text-slate-900">MedCare HMS</h1>
              <p className="text-xs font-medium text-teal-600">Clinical &amp; Patient Portal</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-7 shadow-xl shadow-slate-200/50">
            {/* Mode Toggle Tabs */}
            <div className="mb-6 grid grid-cols-2 rounded-xl border border-slate-200 bg-slate-50 p-1">
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                  mode === 'signin'
                    ? 'bg-white text-teal-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all ${
                  mode === 'register'
                    ? 'bg-white text-teal-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserPlus className="h-3.5 w-3.5" />
                Patient Register
              </button>
            </div>

            {mode === 'signin' ? (
              <>
                <div className="mb-5">
                  <h2 className="text-2xl font-bold tracking-tight text-slate-900">Sign in</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Access your MedCare HMS workspace
                  </p>
                </div>

                {successMsg && (
                  <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700">
                    {successMsg}
                  </div>
                )}

                {errorMsg && (
                  <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                    {errorMsg}
                  </div>
                )}

                <form onSubmit={handleSignIn} autoComplete="off" className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="email"
                        required
                        autoComplete="off"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Enter your email"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition-all focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/15"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2.5 pl-10 pr-10 text-sm text-slate-900 outline-none transition-all focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition-colors hover:text-slate-700"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 py-2.5 text-sm font-semibold text-white shadow-md shadow-teal-600/20 transition-all hover:from-teal-700 hover:to-emerald-700 disabled:opacity-60"
                  >
                    {submitting ? 'Signing in...' : 'Sign in to Portal'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>

                <p className="mt-4 text-center text-xs text-slate-400">
                  Doctors: use the credentials provided by your hospital administrator.
                </p>
              </>
            ) : (
              <>
                <div className="mb-5">
                  <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                    Patient Registration
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Create your patient account to book appointments &amp; view records
                  </p>
                </div>

                {successMsg && (
                  <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700">
                    {successMsg}
                  </div>
                )}

                {errorMsg && (
                  <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                    {errorMsg}
                  </div>
                )}

                <form onSubmit={handleRegister} autoComplete="off" className="space-y-3.5">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        required
                        autoComplete="off"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder="e.g., Sarah Jenkins"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/15"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="email"
                        required
                        autoComplete="off"
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/15"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type={showRegPassword ? 'text' : 'password'}
                        required
                        minLength={4}
                        autoComplete="new-password"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="Create a password"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-10 pr-10 text-sm text-slate-900 outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPassword((prev) => !prev)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-700"
                        aria-label={showRegPassword ? 'Hide password' : 'Show password'}
                      >
                        {showRegPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-1">
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Age
                      </label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={regAge}
                        onChange={(e) => setRegAge(e.target.value)}
                        placeholder="28"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-500 focus:bg-white"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        Gender
                      </label>
                      <select
                        required
                        value={regGender}
                        onChange={(e) => setRegGender(e.target.value)}
                        className={`w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm outline-none focus:border-teal-500 focus:bg-white ${
                          regGender === '' ? 'text-slate-400' : 'text-slate-900'
                        }`}
                      >
                        <option value="" disabled>
                          Select gender
                        </option>
                        <option value="Male" className="text-slate-900">
                          Male
                        </option>
                        <option value="Female" className="text-slate-900">
                          Female
                        </option>
                        <option value="Other" className="text-slate-900">
                          Other
                        </option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Phone Number
                    </label>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        required
                        autoComplete="off"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        placeholder="e.g., 555-0199"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-teal-500 focus:bg-white focus:ring-2 focus:ring-teal-500/15"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-teal-600 to-emerald-600 py-2.5 text-sm font-semibold text-white shadow-md shadow-teal-600/20 transition-all hover:from-teal-700 hover:to-emerald-700 disabled:opacity-60"
                  >
                    {submitting ? 'Creating account...' : 'Create Patient Account'}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
