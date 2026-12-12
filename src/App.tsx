import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { AdminPortal } from './components/AdminPortal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GuestWebsite } from './components/GuestWebsite';
import { PortalLoginView } from './components/PortalLoginView';
import { StudentPortal } from './components/StudentPortal';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, googleProvider } from './lib/firebase';
import {
  checkIsAdminUser,
  fetchActiveCourses,
  fetchPublicAnnouncements,
} from './lib/instituteService';
import type { Announcement, AppView, Course, PortalLoginTarget } from './types/institute';

function TutionFirstApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [view, setView] = useState<AppView>('guest');
  const [loginTarget, setLoginTarget] = useState<PortalLoginTarget>('student');
  const [preselectedCourseId, setPreselectedCourseId] = useState<string | null>(null);
  const [pendingRollNumber, setPendingRollNumber] = useState<string | undefined>(undefined);
  const [pendingPasscode, setPendingPasscode] = useState<string | undefined>(undefined);

  const [courses, setCourses] = useState<Course[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(true);

  const loadPublicCatalog = useCallback(async () => {
    setCoursesLoading(true);
    try {
      const [activeCourses, publicNotices] = await Promise.all([
        fetchActiveCourses().catch(() => []),
        fetchPublicAnnouncements().catch(() => []),
      ]);
      setCourses(activeCourses);
      setAnnouncements(publicNotices);
    } finally {
      setCoursesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPublicCatalog();
  }, [loadPublicCatalog]);

  const resolveAdminStatus = useCallback(async (u: User | null): Promise<boolean> => {
    if (!u || !u.emailVerified) return false;
    if (u.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
      return true;
    }
    try {
      return await checkIsAdminUser(u.uid);
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      const adminFlag = await resolveAdminStatus(nextUser);
      setIsAdmin(adminFlag);
      setAuthReady(true);

      if (!nextUser && (view === 'student' || view === 'admin')) {
        setView('guest');
      }
    });
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolveAdminStatus]);

  const handleQuickGoogleSignIn = async (): Promise<User | null> => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const adminFlag = await resolveAdminStatus(result.user);
      setUser(result.user);
      setIsAdmin(adminFlag);
      return result.user;
    } catch {
      return null;
    }
  };

  const handlePortalGoogleSignIn = async (
    target: PortalLoginTarget,
    rollNumber?: string,
    passcode?: string,
  ) => {
    const result = await signInWithPopup(auth, googleProvider);
    const signedUser = result.user;
    const adminFlag = await resolveAdminStatus(signedUser);
    setUser(signedUser);
    setIsAdmin(adminFlag);

    if (rollNumber) setPendingRollNumber(rollNumber);
    if (passcode) setPendingPasscode(passcode);

    if (target === 'admin') {
      if (!adminFlag) {
        throw new Error(
          `Signed in as ${signedUser.email}, which is not authorized for the Admin Portal. Sign in with ${BOOTSTRAPPED_ADMIN_EMAIL} or enter the Student Portal instead.`,
        );
      }
      setView('admin');
    } else {
      setView('student');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setUser(null);
    setIsAdmin(false);
    setPendingRollNumber(undefined);
    setPendingPasscode(undefined);
    setView('guest');
  };

  const handleOpenLogin = (target: PortalLoginTarget, courseId?: string) => {
    setLoginTarget(target);
    if (courseId) setPreselectedCourseId(courseId);
    setView('login');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleOpenStudentPortal = (courseId?: string) => {
    if (courseId) setPreselectedCourseId(courseId);
    if (user) {
      setView('student');
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else {
      handleOpenLogin('student', courseId);
    }
  };

  const handleOpenAdminPortal = () => {
    if (user && isAdmin) {
      setView('admin');
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else {
      handleOpenLogin('admin');
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <p className="font-display text-xl font-bold text-slate-900 mb-2">TutionFirst</p>
          <p className="text-xs text-slate-500">Loading academic portal...</p>
        </div>
      </div>
    );
  }

  if (view === 'login') {
    return (
      <PortalLoginView
        initialTarget={loginTarget}
        user={user}
        isAdmin={isAdmin}
        onBackToGuest={() => setView('guest')}
        onGoogleSignIn={handlePortalGoogleSignIn}
        onEnterStudentPortal={() => setView('student')}
        onEnterAdminPortal={() => setView('admin')}
        onSignOut={handleSignOut}
      />
    );
  }

  if (view === 'student' && user) {
    return (
      <StudentPortal
        user={user}
        isAdmin={isAdmin}
        courses={courses}
        preselectedCourseId={preselectedCourseId}
        pendingRollNumber={pendingRollNumber}
        pendingPasscode={pendingPasscode}
        onClearPreselectedCourse={() => setPreselectedCourseId(null)}
        onGoToGuest={() => setView('guest')}
        onGoToAdmin={() => (isAdmin ? setView('admin') : handleOpenLogin('admin'))}
        onSignOut={handleSignOut}
      />
    );
  }

  if (view === 'admin' && user && isAdmin) {
    return (
      <AdminPortal
        user={user}
        onCoursesMutated={loadPublicCatalog}
        onGoToGuest={() => setView('guest')}
        onGoToStudent={() => setView('student')}
        onSignOut={handleSignOut}
      />
    );
  }

  return (
    <GuestWebsite
      user={user}
      isAdmin={isAdmin}
      courses={courses}
      announcements={announcements}
      coursesLoading={coursesLoading}
      onOpenLogin={handleOpenLogin}
      onOpenStudentPortal={handleOpenStudentPortal}
      onOpenAdminPortal={handleOpenAdminPortal}
      onQuickGoogleSignIn={handleQuickGoogleSignIn}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <TutionFirstApp />
    </ErrorBoundary>
  );
}
