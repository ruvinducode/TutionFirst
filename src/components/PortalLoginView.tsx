import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  type User,
} from 'firebase/auth';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL } from '../lib/firebase';
import type { PortalLoginTarget } from '../types/institute';
import { LeftSidebar, type SidebarActionItem, type SidebarNavItem } from './LeftSidebar';

interface PortalLoginViewProps {
  initialTarget: PortalLoginTarget;
  user: User | null;
  isAdmin: boolean;
  onBackToGuest: () => void;
  onGoogleSignIn: (
    target: PortalLoginTarget,
    rollNumber?: string,
    passcode?: string,
  ) => Promise<void>;
  onEnterStudentPortal: () => void;
  onEnterAdminPortal: () => void;
  onSignOut: () => Promise<void>;
}

export function PortalLoginView({
  initialTarget,
  user,
  isAdmin,
  onBackToGuest,
  onGoogleSignIn,
  onEnterStudentPortal,
  onEnterAdminPortal,
  onSignOut,
}: PortalLoginViewProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [target, setTarget] = useState<PortalLoginTarget>(initialTarget);
  const [authMode, setAuthMode] = useState<'signin' | 'register'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rollNumber, setRollNumber] = useState('');
  const [passcode, setPasscode] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const navItems: SidebarNavItem[] = [
    {
      id: 'student',
      label: 'Student Portal Login',
      icon: 'bi-person-badge',
      onClick: () => {
        setTarget('student');
        setErrorMsg(null);
      },
    },
    {
      id: 'admin',
      label: 'Admin Portal Login',
      icon: 'bi-shield-lock',
      onClick: () => {
        setTarget('admin');
        setAuthMode('signin');
        setErrorMsg(null);
      },
    },
  ];

  const portalLinks: SidebarActionItem[] = [
    {
      id: 'guest',
      label: 'Official Guest Web Page',
      icon: 'bi-globe2',
      onClick: onBackToGuest,
    },
    ...(user
      ? [
          {
            id: 'signout',
            label: 'Sign Out',
            icon: 'bi-box-arrow-left',
            tone: 'danger' as const,
            onClick: () => {
              void onSignOut();
            },
          },
        ]
      : []),
  ];

  const handleGoogleClick = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      await onGoogleSignIn(target, rollNumber.trim() || undefined, passcode.trim() || undefined);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete Google sign-in.';
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleEmailPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!email.trim() || !password.trim()) {
      setErrorMsg('Please enter both your email address and password.');
      return;
    }

    setLoading(true);
    try {
      if (target === 'student' && authMode === 'register') {
        await createUserWithEmailAndPassword(auth, email.trim(), password);
        setInfoMsg(
          'Account created. Please verify your email or use Google Sign-In for instant verified portal access.',
        );
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        if (target === 'admin') {
          onEnterAdminPortal();
        } else {
          onEnterStudentPortal();
        }
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setErrorMsg(
          'Email/Password login is not enabled yet in your Firebase project. Use "Continue with Google" below for immediate access, or enable Email/Password in Firebase Console → Authentication → Sign-in method.',
        );
      } else if (
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
      ) {
        setErrorMsg(
          'Invalid email or password. If you signed up with Google, please use "Continue with Google" below.',
        );
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Authentication failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] flex">
      {/* Unified Left Menu Bar */}
      <LeftSidebar
        portalLabel="Portal Access"
        theme="dark"
        activeId={target}
        navItems={navItems}
        portalLinks={portalLinks}
        userCard={
          user
            ? {
                name: user.displayName || 'Signed In User',
                subtitle: user.email || '',
                meta: isAdmin ? 'Administrator Verified' : 'Student Verified',
              }
            : {
                name: 'Single Sign-On Ready',
                subtitle: 'Student & Admin Gate',
                meta: 'Firebase Auth Protected',
              }
        }
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onBrandClick={onBackToGuest}
      />

      {/* Right Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              <i className="bi bi-list text-xl" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline">Portal Login</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1 className="font-display font-semibold text-slate-900 truncate">
                {target === 'admin' ? 'Admin Portal Authentication' : 'Student Portal Authentication'}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToGuest}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <i className="bi bi-arrow-left" aria-hidden="true" />
            <span>Back to Guest Website</span>
          </button>
        </header>

        <main className="flex-1 flex items-center justify-center p-6 lg:p-10">
          <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left Panel: Credential Reference */}
            <div className="lg:col-span-5 bg-[#0B162C] text-white bg-academic-grid rounded-xl p-8 flex flex-col justify-between border border-slate-800">
              <div>
                <p className="inline-flex items-center gap-2 text-xs font-semibold text-amber-300 mb-3">
                  <i className="bi bi-shield-check" aria-hidden="true" />
                  <span>TutionFirst Identity &amp; Access</span>
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-balance mb-4">
                  Secure portal access for learners &amp; faculty admins
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed mb-8">
                  Choose between the Student Portal and Admin Portal to manage course enrollments,
                  online tuition payments, timetables, and institute rosters.
                </p>

                <div className="space-y-5 border-t border-slate-800 pt-6">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-semibold text-white mb-1.5">
                      <i className="bi bi-person-badge-fill text-blue-400" aria-hidden="true" />
                      <span>Student Portal Credentials</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Sign in with Google using your registered email. If the Registrar issued you
                      a Roll Number (e.g., <span className="font-mono text-white">TF-2026-1042</span>)
                      and Portal Passcode, enter them on the right to link your official student ID.
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-800">
                    <div className="flex items-center gap-2 text-sm font-semibold text-white mb-1.5">
                      <i className="bi bi-shield-lock-fill text-amber-400" aria-hidden="true" />
                      <span>Admin Portal Credentials</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed mb-2">
                      Pre-authorized primary Institute Administrator account:
                    </p>
                    <p className="font-mono text-xs text-blue-200 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 break-all flex items-center gap-2">
                      <i className="bi bi-envelope-check text-blue-400 shrink-0" aria-hidden="true" />
                      <span>{BOOTSTRAPPED_ADMIN_EMAIL}</span>
                    </p>
                    <p className="text-xs text-slate-400 mt-2">
                      Additional staff administrators can be authorized inside the Admin Portal.
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-6 mt-8 border-t border-slate-800 text-xs text-slate-400 flex items-center gap-2">
                <i className="bi bi-lock-fill text-slate-500" aria-hidden="true" />
                <span>Role-based Firestore security rules &amp; verified identity sessions.</span>
              </div>
            </div>

            {/* Right Panel: Sign-In Form */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-8">
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-lg mb-8">
                <button
                  type="button"
                  onClick={() => {
                    setTarget('student');
                    setErrorMsg(null);
                  }}
                  className={`inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    target === 'student'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <i className="bi bi-person-badge" aria-hidden="true" />
                  <span>Student Portal</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTarget('admin');
                    setAuthMode('signin');
                    setErrorMsg(null);
                  }}
                  className={`inline-flex items-center justify-center gap-2 py-2.5 px-4 text-sm font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    target === 'admin'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <i className="bi bi-shield-lock" aria-hidden="true" />
                  <span>Admin Portal</span>
                </button>
              </div>

              {user ? (
                <div className="space-y-6">
                  <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl">
                    <div className="flex items-center gap-2 text-emerald-700 text-xs font-semibold mb-1.5">
                      <i className="bi bi-patch-check-fill text-sm" aria-hidden="true" />
                      <span>Active Verified Session</span>
                    </div>
                    <p className="text-base font-bold text-slate-900">
                      {user.displayName || 'TutionFirst Member'}
                    </p>
                    <p className="text-sm font-mono text-slate-600">{user.email}</p>
                    <p className="text-xs text-slate-500 mt-2">
                      Role:{' '}
                      {isAdmin
                        ? 'Authorized Administrator & Student Preview'
                        : 'Verified TutionFirst Student'}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={onEnterStudentPortal}
                      className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
                    >
                      <i className="bi bi-person-badge-fill" aria-hidden="true" />
                      <span>Enter Student Portal</span>
                    </button>

                    {isAdmin ? (
                      <button
                        type="button"
                        onClick={onEnterAdminPortal}
                        className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <i className="bi bi-shield-lock-fill" aria-hidden="true" />
                        <span>Enter Admin Portal</span>
                      </button>
                    ) : (
                      <div className="px-4 py-3 text-xs text-slate-500 bg-slate-100 rounded-lg flex items-center justify-center text-center gap-1.5">
                        <i className="bi bi-lock" aria-hidden="true" />
                        <span>Admin Portal restricted to staff</span>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={onSignOut}
                    className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 hover:text-red-700 transition-colors cursor-pointer"
                  >
                    <i className="bi bi-box-arrow-left" aria-hidden="true" />
                    <span>Sign out and switch account</span>
                  </button>
                </div>
              ) : (
                <div>
                  <h3 className="font-display text-xl font-bold text-slate-900 mb-1">
                    {target === 'admin' ? 'Administrator Sign In' : 'Student Portal Sign In'}
                  </h3>
                  <p className="text-sm text-slate-600 mb-6">
                    {target === 'admin'
                      ? 'Sign in with your authorized institute administrator account.'
                      : 'Sign in with Google for instant verified access to courses, timetable, and online fee checkout.'}
                  </p>

                  {target === 'student' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5 p-4 bg-slate-50 border border-slate-200 rounded-lg">
                      <div>
                        <label
                          htmlFor="student-roll"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          Student Roll ID (Optional)
                        </label>
                        <input
                          id="student-roll"
                          type="text"
                          value={rollNumber}
                          onChange={(e) => setRollNumber(e.target.value.toUpperCase())}
                          placeholder="TF-2026-1042"
                          className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:border-blue-700"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="student-passcode"
                          className="block text-xs font-medium text-slate-700 mb-1"
                        >
                          Portal Passcode (Optional)
                        </label>
                        <input
                          id="student-passcode"
                          type="text"
                          value={passcode}
                          onChange={(e) => setPasscode(e.target.value.toUpperCase())}
                          placeholder="TF-8X4K2P"
                          className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-md text-slate-900 focus:outline-none focus:border-blue-700"
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleGoogleClick}
                    className="w-full py-3 px-4 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
                  >
                    <i className="bi bi-google text-sm" aria-hidden="true" />
                    <span>
                      {loading
                        ? 'Authenticating...'
                        : target === 'admin'
                          ? 'Continue with Google (Admin Access)'
                          : 'Continue with Google (Student Access)'}
                    </span>
                  </button>

                  <div className="my-6 flex items-center gap-3 text-xs text-slate-400">
                    <div className="h-px flex-1 bg-slate-200" />
                    <span>or use email &amp; password credentials</span>
                    <div className="h-px flex-1 bg-slate-200" />
                  </div>

                  <form onSubmit={handleEmailPasswordSubmit} className="space-y-4">
                    <div>
                      <label
                        htmlFor="login-email"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        {target === 'admin' ? 'Administrator Email' : 'Student Email'}
                      </label>
                      <input
                        id="login-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={
                          target === 'admin' ? BOOTSTRAPPED_ADMIN_EMAIL : 'student@tutionfirst.edu'
                        }
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-700"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="login-password"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Password
                      </label>
                      <input
                        id="login-password"
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter your password"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-700"
                      />
                    </div>

                    {errorMsg && (
                      <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2.5 leading-relaxed">
                        <i
                          className="bi bi-exclamation-circle-fill text-red-700 text-sm shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{errorMsg}</span>
                      </div>
                    )}

                    {infoMsg && (
                      <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2.5 leading-relaxed">
                        <i
                          className="bi bi-check-circle-fill text-emerald-700 text-sm shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{infoMsg}</span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      {target === 'student' ? (
                        <button
                          type="button"
                          onClick={() =>
                            setAuthMode(authMode === 'signin' ? 'register' : 'signin')
                          }
                          className="text-xs font-medium text-blue-700 hover:underline cursor-pointer"
                        >
                          {authMode === 'signin'
                            ? 'Need an email account? Register'
                            : 'Already registered? Sign in'}
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                          <i className="bi bi-shield-lock" aria-hidden="true" />
                          <span>Authorized institute staff only</span>
                        </span>
                      )}

                      <button
                        type="submit"
                        disabled={loading}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <i className="bi bi-key" aria-hidden="true" />
                        <span>
                          {authMode === 'register' && target === 'student'
                            ? 'Register Account'
                            : 'Sign In'}
                        </span>
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
