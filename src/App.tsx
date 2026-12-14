import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { AdminPortal } from './components/AdminPortal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GuestWebsite } from './components/GuestWebsite';
import { PortalLoginView } from './components/PortalLoginView';
import { StudentPortal } from './components/StudentPortal';
import { TeacherPortal } from './components/TeacherPortal';
import { auth, BOOTSTRAPPED_ADMIN_EMAIL, googleProvider } from './lib/firebase';
import { LanguageProvider } from './lib/i18n';
import {
  checkIsActiveTeacherUser,
  checkIsAdminUser,
  ensureTeacherProfile,
  fetchActiveCourses,
  fetchPublicAnnouncements,
  fetchPublicOnlineClasses,
  fetchPublicStudyMaterials,
} from './lib/instituteService';
import type {
  Announcement,
  AppView,
  Course,
  OnlineClassSession,
  PortalLoginTarget,
  StudyMaterial,
} from './types/institute';

function TutionFirstApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isTeacher, setIsTeacher] = useState(false);

  const [view, setView] = useState<AppView>('guest');
  const [loginTarget, setLoginTarget] = useState<PortalLoginTarget>('student');
  const [preselectedCourseId, setPreselectedCourseId] = useState<string | null>(null);
  const [pendingRollNumber, setPendingRollNumber] = useState<string | undefined>(undefined);
  const [pendingPasscode, setPendingPasscode] = useState<string | undefined>(undefined);
  const [pendingTeacherInviteCode, setPendingTeacherInviteCode] = useState<string | undefined>(
    undefined,
  );

  const [courses, setCourses] = useState<Course[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [onlineClasses, setOnlineClasses] = useState<OnlineClassSession[]>([]);
  const [studyMaterials, setStudyMaterials] = useState<StudyMaterial[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(true);

  const loadPublicCatalog = useCallback(async () => {
    setCoursesLoading(true);
    try {
      const [activeCourses, publicNotices, publicSessions, publicMaterials] = await Promise.all([
        fetchActiveCourses().catch(() => []),
        fetchPublicAnnouncements().catch(() => []),
        fetchPublicOnlineClasses().catch(() => []),
        fetchPublicStudyMaterials().catch(() => []),
      ]);
      setCourses(activeCourses);
      setAnnouncements(publicNotices);
      setOnlineClasses(publicSessions);
      setStudyMaterials(publicMaterials);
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

  const resolveTeacherStatus = useCallback(
    async (u: User | null, adminFlag: boolean): Promise<boolean> => {
      if (!u || !u.emailVerified) return false;
      if (adminFlag) return true;
      try {
        return await checkIsActiveTeacherUser(u.uid);
      } catch {
        return false;
      }
    },
    [],
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      const adminFlag = await resolveAdminStatus(nextUser);
      const teacherFlag = await resolveTeacherStatus(nextUser, adminFlag);
      setIsAdmin(adminFlag);
      setIsTeacher(teacherFlag);
      setAuthReady(true);

      if (!nextUser && (view === 'student' || view === 'teacher' || view === 'admin')) {
        setView('guest');
      }
    });
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolveAdminStatus, resolveTeacherStatus]);

  const handleQuickGoogleSignIn = async (): Promise<User | null> => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const adminFlag = await resolveAdminStatus(result.user);
      const teacherFlag = await resolveTeacherStatus(result.user, adminFlag);
      setUser(result.user);
      setIsAdmin(adminFlag);
      setIsTeacher(teacherFlag);
      return result.user;
    } catch {
      return null;
    }
  };

  const handleClaimTeacherAccess = async (inviteCode?: string) => {
    if (!user) {
      throw new Error('Please sign in first to activate your Teacher Dashboard.');
    }
    const cleanCode = inviteCode?.trim().toUpperCase() || undefined;
    const profile = await ensureTeacherProfile({
      uid: user.uid,
      email: user.email || '',
      fullName: user.displayName || 'TutionFirst Teacher',
      isAdmin,
      inviteCode: cleanCode,
    });
    if (!profile) {
      throw new Error(
        `Signed in as ${user.email}, which is not yet authorized as a TutionFirst Teacher. Ask an Administrator to issue a Teacher Code (TCH-2026-XXXXXX) for your email, or sign in with ${BOOTSTRAPPED_ADMIN_EMAIL}.`,
      );
    }
    setPendingTeacherInviteCode(cleanCode);
    setIsTeacher(true);
    setView('teacher');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handlePortalGoogleSignIn = async (
    target: PortalLoginTarget,
    codeOrRoll?: string,
    passcode?: string,
  ) => {
    const result = await signInWithPopup(auth, googleProvider);
    const signedUser = result.user;
    const adminFlag = await resolveAdminStatus(signedUser);
    let teacherFlag = await resolveTeacherStatus(signedUser, adminFlag);
    setUser(signedUser);
    setIsAdmin(adminFlag);
    setIsTeacher(teacherFlag);

    if (target === 'admin') {
      if (!adminFlag) {
        throw new Error(
          `Signed in as ${signedUser.email}, which is not authorized for the Admin Portal. Sign in with ${BOOTSTRAPPED_ADMIN_EMAIL} or enter the Student Portal instead.`,
        );
      }
      setView('admin');
      return;
    }

    if (target === 'teacher') {
      const cleanInviteCode = codeOrRoll?.trim().toUpperCase() || undefined;
      const teacherProfile = await ensureTeacherProfile({
        uid: signedUser.uid,
        email: signedUser.email || '',
        fullName: signedUser.displayName || 'TutionFirst Teacher',
        isAdmin: adminFlag,
        inviteCode: cleanInviteCode,
      });
      if (!teacherProfile) {
        throw new Error(
          `Signed in as ${signedUser.email}, which does not have an active Teacher profile or matching Admin-issued Teacher Code (TCH-2026-XXXXXX). Ask an Admin to issue a Teacher Invite for your email, or sign in with ${BOOTSTRAPPED_ADMIN_EMAIL}.`,
        );
      }
      teacherFlag = true;
      setIsTeacher(true);
      setPendingTeacherInviteCode(cleanInviteCode);
      setView('teacher');
      return;
    }

    if (codeOrRoll) setPendingRollNumber(codeOrRoll);
    if (passcode) setPendingPasscode(passcode);
    setView('student');
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setUser(null);
    setIsAdmin(false);
    setIsTeacher(false);
    setPendingRollNumber(undefined);
    setPendingPasscode(undefined);
    setPendingTeacherInviteCode(undefined);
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

  const handleOpenTeacherPortal = () => {
    if (user && (isTeacher || isAdmin)) {
      setView('teacher');
      window.scrollTo({ top: 0, behavior: 'instant' });
    } else {
      handleOpenLogin('teacher');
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
        isTeacher={isTeacher}
        onBackToGuest={() => setView('guest')}
        onGoogleSignIn={handlePortalGoogleSignIn}
        onClaimTeacherAccess={handleClaimTeacherAccess}
        onEnterStudentPortal={() => setView('student')}
        onEnterTeacherPortal={handleOpenTeacherPortal}
        onEnterAdminPortal={() => setView('admin')}
        onSignOut={handleSignOut}
      />
    );
  }

  if (view === 'teacher' && user && (isTeacher || isAdmin)) {
    return (
      <TeacherPortal
        user={user}
        isAdmin={isAdmin}
        pendingInviteCode={pendingTeacherInviteCode}
        onPublicContentMutated={loadPublicCatalog}
        onGoToGuest={() => setView('guest')}
        onGoToStudent={() => setView('student')}
        onGoToAdmin={() => (isAdmin ? setView('admin') : handleOpenLogin('admin'))}
        onSignOut={handleSignOut}
      />
    );
  }

  if (view === 'student' && user) {
    return (
      <StudentPortal
        user={user}
        isAdmin={isAdmin}
        isTeacher={isTeacher}
        courses={courses}
        onlineClasses={onlineClasses}
        studyMaterials={studyMaterials}
        preselectedCourseId={preselectedCourseId}
        pendingRollNumber={pendingRollNumber}
        pendingPasscode={pendingPasscode}
        onClearPreselectedCourse={() => setPreselectedCourseId(null)}
        onGoToGuest={() => setView('guest')}
        onGoToTeacher={handleOpenTeacherPortal}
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
        onGoToTeacher={handleOpenTeacherPortal}
        onSignOut={handleSignOut}
      />
    );
  }

  return (
    <GuestWebsite
      user={user}
      isAdmin={isAdmin}
      isTeacher={isTeacher}
      courses={courses}
      announcements={announcements}
      onlineClasses={onlineClasses}
      studyMaterials={studyMaterials}
      coursesLoading={coursesLoading}
      onOpenLogin={handleOpenLogin}
      onOpenStudentPortal={handleOpenStudentPortal}
      onOpenTeacherPortal={handleOpenTeacherPortal}
      onOpenAdminPortal={handleOpenAdminPortal}
      onQuickGoogleSignIn={handleQuickGoogleSignIn}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <TutionFirstApp />
      </LanguageProvider>
    </ErrorBoundary>
  );
}
