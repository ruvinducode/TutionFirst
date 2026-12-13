import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  downloadTuteAsFile,
  formatLkr,
  getMaterialTypeIcon,
  getSubjectIcon,
  getSubjectSyllabus,
  WEEKLY_TIMETABLE_SLOTS,
} from '../data/catalogDefaults';
import {
  computeAttendanceRate,
  dropEnrollmentStudent,
  enrollInCourse,
  ensureStudentProfile,
  fetchAllAnnouncementsSignedIn,
  fetchStudentAttendance,
  fetchStudentEnrollments,
  fetchStudentPayments,
  getTodayIsoDate,
  settleFeePaymentOnline,
  updateStudentSelfProfile,
} from '../lib/instituteService';
import type {
  Announcement,
  AttendanceRecord,
  Course,
  CourseSubject,
  Enrollment,
  FeePayment,
  OnlineClassSession,
  PaymentMethod,
  StudentProfile,
  StudyMaterial,
} from '../types/institute';
import { COURSE_SUBJECTS } from '../types/institute';
import { LeftSidebar, type SidebarActionItem, type SidebarNavItem } from './LeftSidebar';
import { ResilientImage } from './ResilientImage';
import { StudentAttendanceTab } from './StudentAttendanceTab';

type StudentTab =
  | 'overview'
  | 'courses'
  | 'attendance'
  | 'timetable'
  | 'resources'
  | 'fees'
  | 'credentials';

interface StudentPortalProps {
  user: User;
  isAdmin: boolean;
  isTeacher: boolean;
  courses: Course[];
  onlineClasses: OnlineClassSession[];
  studyMaterials: StudyMaterial[];
  preselectedCourseId: string | null;
  pendingRollNumber?: string;
  pendingPasscode?: string;
  onClearPreselectedCourse: () => void;
  onGoToGuest: () => void;
  onGoToTeacher: () => void;
  onGoToAdmin: () => void;
  onSignOut: () => Promise<void>;
}

export function StudentPortal({
  user,
  isAdmin,
  isTeacher,
  courses,
  onlineClasses,
  studyMaterials,
  preselectedCourseId,
  pendingRollNumber,
  pendingPasscode,
  onClearPreselectedCourse,
  onGoToGuest,
  onGoToTeacher,
  onGoToAdmin,
  onSignOut,
}: StudentPortalProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<StudentTab>(
    preselectedCourseId ? 'courses' : 'overview',
  );
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [payments, setPayments] = useState<FeePayment[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [actionMessage, setActionMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Course catalog filters inside Student Portal
  const [courseSearch, setCourseSearch] = useState('');
  const [courseSubjectFilter, setCourseSubjectFilter] = useState<'All' | CourseSubject>('All');

  // Study checklist state (client-side study progress)
  const [completedResources, setCompletedResources] = useState<Record<string, boolean>>({});

  // Payment Checkout Modal State
  const [checkoutPayment, setCheckoutPayment] = useState<FeePayment | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<Exclude<PaymentMethod, 'Unpaid'>>('Card');
  const [cardHolder, setCardHolder] = useState(user.displayName || '');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [bankRef, setBankRef] = useState('');
  const [paying, setPaying] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  // Receipt Modal State
  const [receiptPayment, setReceiptPayment] = useState<FeePayment | null>(null);

  // Profile Edit State
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editGrade, setEditGrade] = useState('');
  const [editGuardian, setEditGuardian] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const loadStudentData = async () => {
    setLoading(true);
    try {
      const student = await ensureStudentProfile({
        uid: user.uid,
        email: user.email || 'student@tutionfirst.edu',
        fullName: user.displayName || 'TutionFirst Student',
        rollNumber: pendingRollNumber,
        portalPasscode: pendingPasscode,
      });
      setProfile(student);
      setEditName(student.fullName);
      setEditPhone(student.phone);
      setEditGrade(student.gradeLevel);
      setEditGuardian(student.guardianName);

      const [enrList, payList, annList, attList] = await Promise.all([
        fetchStudentEnrollments(user.uid),
        fetchStudentPayments(user.uid),
        fetchAllAnnouncementsSignedIn().catch(() => []),
        fetchStudentAttendance(user.uid).catch(() => []),
      ]);
      setEnrollments(enrList);
      setPayments(payList);
      setAnnouncements(annList);
      setAttendanceRecords(attList);
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to load student portal data.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudentData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.uid]);

  useEffect(() => {
    if (preselectedCourseId) {
      setActiveTab('courses');
    }
  }, [preselectedCourseId]);

  const activeEnrollments = useMemo(
    () => enrollments.filter((e) => e.status === 'active'),
    [enrollments],
  );

  const enrolledCourseIds = useMemo(
    () => new Set(activeEnrollments.map((e) => e.courseId)),
    [activeEnrollments],
  );

  const enrolledCodes = useMemo(
    () => new Set(activeEnrollments.map((e) => e.courseCode)),
    [activeEnrollments],
  );

  const filteredCatalog = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    return courses.filter((c) => {
      if (courseSubjectFilter !== 'All' && c.subject !== courseSubjectFilter) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.instructorName.toLowerCase().includes(q)
      );
    });
  }, [courses, courseSearch, courseSubjectFilter]);

  const feeSummary = useMemo(() => {
    const pendingList = payments.filter((p) => p.status === 'pending' || p.status === 'overdue');
    const due = pendingList.reduce((acc, p) => acc + p.amount, 0);
    const paid = payments
      .filter((p) => p.status === 'paid')
      .reduce((acc, p) => acc + p.amount, 0);
    const avgAttendance =
      attendanceRecords.length > 0
        ? computeAttendanceRate(attendanceRecords)
        : activeEnrollments.length > 0
          ? Math.round(
              activeEnrollments.reduce((acc, e) => acc + e.attendanceRate, 0) /
                activeEnrollments.length,
            )
          : 100;
    const todayIso = getTodayIsoDate();
    const unmarkedTodayCount = activeEnrollments.filter(
      (enr) => !attendanceRecords.some((r) => r.date === todayIso && r.courseId === enr.courseId),
    ).length;
    return { due, paid, pendingCount: pendingList.length, avgAttendance, unmarkedTodayCount };
  }, [payments, activeEnrollments, attendanceRecords]);

  const navItems: SidebarNavItem[] = [
    {
      id: 'overview',
      label: 'Dashboard',
      icon: 'bi-speedometer2',
      onClick: () => setActiveTab('overview'),
    },
    {
      id: 'courses',
      label: 'Course Enrollment',
      icon: 'bi-journal-bookmark',
      count: courses.length,
      onClick: () => setActiveTab('courses'),
    },
    {
      id: 'attendance',
      label: 'Daily Attendance',
      icon: 'bi-calendar2-check',
      count: feeSummary.unmarkedTodayCount > 0 ? feeSummary.unmarkedTodayCount : undefined,
      onClick: () => setActiveTab('attendance'),
    },
    {
      id: 'timetable',
      label: 'Weekly Timetable',
      icon: 'bi-calendar3-week',
      count: activeEnrollments.length,
      onClick: () => setActiveTab('timetable'),
    },
    {
      id: 'resources',
      label: 'Study Resources',
      icon: 'bi-folder2-open',
      onClick: () => setActiveTab('resources'),
    },
    {
      id: 'fees',
      label: 'Online Fee Payment',
      icon: 'bi-credit-card-2-front',
      count: feeSummary.pendingCount > 0 ? feeSummary.pendingCount : undefined,
      onClick: () => setActiveTab('fees'),
    },
    {
      id: 'credentials',
      label: 'Credentials & Profile',
      icon: 'bi-person-vcard',
      onClick: () => setActiveTab('credentials'),
    },
  ];

  const portalLinks: SidebarActionItem[] = [
    {
      id: 'guest',
      label: 'Official Guest Page',
      icon: 'bi-globe2',
      onClick: onGoToGuest,
    },
    ...(isTeacher || isAdmin
      ? [
          {
            id: 'teacher',
            label: 'Teacher Dashboard',
            icon: 'bi-easel2',
            tone: 'primary' as const,
            onClick: onGoToTeacher,
          },
        ]
      : []),
    ...(isAdmin
      ? [
          {
            id: 'admin',
            label: 'Switch to Admin Portal',
            icon: 'bi-shield-lock',
            tone: 'primary' as const,
            onClick: onGoToAdmin,
          },
        ]
      : []),
    {
      id: 'signout',
      label: 'Sign Out',
      icon: 'bi-box-arrow-left',
      tone: 'danger',
      onClick: () => {
        void onSignOut();
      },
    },
  ];

  const handleEnroll = async (course: Course) => {
    if (!profile) return;
    setActionMessage(null);
    setBusyId(course.id);
    try {
      await enrollInCourse({ student: profile, course });
      onClearPreselectedCourse();
      await loadStudentData();
      setActionMessage({
        type: 'success',
        text: `Enrolled in ${course.code} — ${course.title}. Your monthly tuition invoice is ready under Online Fee Payment.`,
      });
      setActiveTab('fees');
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not complete enrollment.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDropCourse = async (enrollment: Enrollment) => {
    setActionMessage(null);
    setBusyId(enrollment.id);
    try {
      await dropEnrollmentStudent(enrollment.id);
      await loadStudentData();
      setActionMessage({
        type: 'success',
        text: `Withdrawn from ${enrollment.courseCode} — ${enrollment.courseTitle}.`,
      });
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to withdraw from course.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const openCheckout = (payment: FeePayment) => {
    setCheckoutPayment(payment);
    setPaymentMethod('Card');
    setCardHolder(profile?.fullName || user.displayName || '');
    setCardNumber('');
    setCardExpiry('');
    setCardCvv('');
    setBankRef('');
    setCheckoutError(null);
  };

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutPayment) return;
    setCheckoutError(null);

    let last4 = '';
    if (paymentMethod === 'Card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 12 || digits.length > 19) {
        setCheckoutError('Please enter a valid 16-digit card number.');
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry.trim())) {
        setCheckoutError('Please enter card expiry in MM/YY format.');
        return;
      }
      if (!/^\d{3,4}$/.test(cardCvv.trim())) {
        setCheckoutError('Please enter a valid 3 or 4 digit security code.');
        return;
      }
      last4 = digits.slice(-4);
    } else if (bankRef.trim().length < 4) {
      setCheckoutError('Please enter your transfer or wallet reference number.');
      return;
    }

    setPaying(true);
    try {
      await settleFeePaymentOnline({
        paymentId: checkoutPayment.id,
        paymentMethod,
        cardLast4: last4,
      });
      const updatedReceipt: FeePayment = {
        ...checkoutPayment,
        status: 'paid',
        paymentMethod,
        cardLast4: last4,
        paidAt: new Date().toISOString(),
      };
      setCheckoutPayment(null);
      await loadStudentData();
      setReceiptPayment(updatedReceipt);
      setActionMessage({
        type: 'success',
        text: `Payment of ${formatLkr(checkoutPayment.amount)} confirmed for ${checkoutPayment.courseTitle}. Digital receipt ${checkoutPayment.receiptNumber} generated.`,
      });
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'Online payment failed. Please retry.');
    } finally {
      setPaying(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setActionMessage(null);
    setSavingProfile(true);
    try {
      await updateStudentSelfProfile(profile.uid, {
        fullName: editName,
        phone: editPhone,
        gradeLevel: editGrade,
        guardianName: editGuardian,
      });
      await loadStudentData();
      setActionMessage({ type: 'success', text: 'Student profile updated successfully.' });
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save profile changes.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const copyText = (key: string, value: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedField(key);
    window.setTimeout(() => setCopiedField(null), 1600);
  };

  const tabTitleMap: Record<StudentTab, string> = {
    overview: 'Student Dashboard',
    courses: 'Course Catalog & Enrollment',
    attendance: 'Daily Attendance & History',
    timetable: 'Weekly Class Timetable',
    resources: 'Study Materials & Exam Prep',
    fees: 'Online Fee Payments & Receipts',
    credentials: 'Student Credentials & Profile',
  };

  const enrolledCourseObjects = useMemo(
    () =>
      activeEnrollments
        .map((e) => courses.find((c) => c.id === e.courseId))
        .filter((c): c is Course => Boolean(c)),
    [activeEnrollments, courses],
  );

  return (
    <div className="min-h-screen bg-[#F6F8FB] flex">
      {/* Unified Left Menu Bar */}
      <LeftSidebar
        portalLabel="Student Portal"
        theme="dark"
        activeId={activeTab}
        navItems={navItems}
        portalLinks={portalLinks}
        userCard={
          profile
            ? {
                name: profile.fullName,
                subtitle: profile.rollNumber,
                meta: profile.gradeLevel,
              }
            : {
                name: user.displayName || 'Student',
                subtitle: user.email || '',
              }
        }
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onBrandClick={onGoToGuest}
      />

      {/* Right Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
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
              <span className="text-slate-400 hidden sm:inline">Student Portal</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1 className="font-display font-semibold text-slate-900 truncate">
                {tabTitleMap[activeTab]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {profile && (
              <span className="hidden md:inline-flex items-center gap-1.5 text-xs font-mono text-slate-600">
                <i className="bi bi-person-vcard text-blue-700" aria-hidden="true" />
                <span>{profile.rollNumber}</span>
              </span>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('fees')}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <i className="bi bi-credit-card-2-front" aria-hidden="true" />
              <span>Pay Fees{feeSummary.due > 0 ? ` (${formatLkr(feeSummary.due)})` : ''}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
          {actionMessage && (
            <div
              className={`p-4 rounded-xl border text-sm flex items-start justify-between gap-3 ${
                actionMessage.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <i
                  className={`bi ${
                    actionMessage.type === 'success'
                      ? 'bi-check-circle-fill text-emerald-700'
                      : 'bi-exclamation-triangle-fill text-red-700'
                  } text-base shrink-0 mt-0.5`}
                  aria-hidden="true"
                />
                <span>{actionMessage.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setActionMessage(null)}
                className="text-slate-500 hover:text-slate-800 cursor-pointer"
                aria-label="Dismiss notice"
              >
                <i className="bi bi-x-lg text-xs" aria-hidden="true" />
              </button>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse"
                />
              ))}
            </div>
          ) : (
            <>
              {/* TAB 1: OVERVIEW */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* Welcome Banner */}
                  {profile && (
                    <div className="bg-[#0B162C] text-white bg-academic-grid rounded-xl p-6 sm:p-8 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-6">
                      <div>
                        <p className="text-xs font-mono text-amber-300 mb-1">
                          Roll ID {profile.rollNumber} · {profile.gradeLevel}
                        </p>
                        <h2 className="font-display text-2xl font-bold tracking-tight">
                          Welcome back, {profile.fullName}
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-300 mt-1">
                          Track your enrolled subjects, weekly class schedule, study packets, and
                          tuition fee receipts in one workspace.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 shrink-0">
                        <button
                          type="button"
                          onClick={() => setActiveTab('attendance')}
                          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg cursor-pointer"
                        >
                          <i className="bi bi-calendar2-check" aria-hidden="true" />
                          <span>Mark Today&apos;s Attendance</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('courses')}
                          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg cursor-pointer"
                        >
                          <i className="bi bi-plus-circle" aria-hidden="true" />
                          <span>Enroll in Course</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab('timetable')}
                          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg cursor-pointer"
                        >
                          <i className="bi bi-calendar3-week" aria-hidden="true" />
                          <span>My Timetable</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Pending Fee Action Banner */}
                  {feeSummary.due > 0 && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <i
                          className="bi bi-exclamation-circle-fill text-amber-700 text-lg shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            Tuition balance due: {formatLkr(feeSummary.due)} ({feeSummary.pendingCount}{' '}
                            unpaid invoice{feeSummary.pendingCount > 1 ? 's' : ''})
                          </p>
                          <p className="text-xs text-slate-600">
                            Settle online via card, bank transfer, or wallet for instant digital
                            receipt confirmation.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('fees')}
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-amber-700 hover:bg-amber-800 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <i className="bi bi-credit-card-2-front" aria-hidden="true" />
                        <span>Settle Balance Online</span>
                      </button>
                    </div>
                  )}

                  {/* KPI Grid */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-slate-500 mb-1">Active Courses</p>
                        <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                          {activeEnrollments.length}
                        </p>
                      </div>
                      <span className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                        <i className="bi bi-journal-bookmark-fill" aria-hidden="true" />
                      </span>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-slate-500 mb-1">Avg Attendance</p>
                        <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                          {feeSummary.avgAttendance}%
                        </p>
                      </div>
                      <span className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                        <i className="bi bi-calendar2-check-fill" aria-hidden="true" />
                      </span>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-slate-500 mb-1">Balance Due</p>
                        <p
                          className={`font-mono text-2xl font-bold tabular-nums ${
                            feeSummary.due > 0 ? 'text-amber-700' : 'text-emerald-700'
                          }`}
                        >
                          {formatLkr(feeSummary.due)}
                        </p>
                      </div>
                      <span className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                        <i className="bi bi-wallet2" aria-hidden="true" />
                      </span>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-slate-500 mb-1">Total Paid</p>
                        <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                          {formatLkr(feeSummary.paid)}
                        </p>
                      </div>
                      <span className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                        <i className="bi bi-receipt-cutoff" aria-hidden="true" />
                      </span>
                    </div>
                  </div>

                  {/* Active Enrollments & Institute Notices */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
                      <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
                        <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                          <i className="bi bi-book-half text-blue-700" aria-hidden="true" />
                          <span>My Enrolled Courses</span>
                        </h3>
                        <button
                          type="button"
                          onClick={() => setActiveTab('courses')}
                          className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                        >
                          Browse Catalog
                        </button>
                      </div>

                      {activeEnrollments.length === 0 ? (
                        <div className="p-10 text-center">
                          <i
                            className="bi bi-journal-plus text-3xl text-slate-300 block mb-2"
                            aria-hidden="true"
                          />
                          <p className="text-sm font-semibold text-slate-900 mb-1">
                            No active course enrollments yet
                          </p>
                          <p className="text-xs text-slate-500 mb-5">
                            Enroll in a TutionFirst cohort to unlock your weekly timetable, study
                            packets, and monthly fee invoice.
                          </p>
                          <button
                            type="button"
                            onClick={() => setActiveTab('courses')}
                            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                          >
                            <i className="bi bi-plus-lg" aria-hidden="true" />
                            <span>Enroll in First Course</span>
                          </button>
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-200">
                          {activeEnrollments.map((enr) => {
                            const matchedCourse = courses.find((c) => c.id === enr.courseId);
                            const subjIcon = matchedCourse
                              ? getSubjectIcon(matchedCourse.subject)
                              : 'bi-book';
                            const courseAttendance = attendanceRecords.filter(
                              (r) => r.courseId === enr.courseId,
                            );
                            const liveRate =
                              courseAttendance.length > 0
                                ? computeAttendanceRate(courseAttendance)
                                : enr.attendanceRate;
                            return (
                              <div key={enr.id} className="px-6 py-4 space-y-3">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                  <div className="flex items-start gap-3">
                                    <span className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0 mt-0.5">
                                      <i className={`bi ${subjIcon}`} aria-hidden="true" />
                                    </span>
                                    <div>
                                      <div className="flex items-center gap-2 text-xs text-slate-500 mb-0.5">
                                        <span className="font-mono font-semibold text-slate-800">
                                          {enr.courseCode}
                                        </span>
                                        <span aria-hidden="true">·</span>
                                        <span>{matchedCourse?.schedule || 'Scheduled Class'}</span>
                                      </div>
                                      <p className="text-sm font-bold text-slate-900">
                                        {enr.courseTitle}
                                      </p>
                                      <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                                        {matchedCourse?.instructorName || 'TutionFirst Teacher'} ·
                                        Fee {formatLkr(enr.monthlyFee)}/mo
                                      </p>
                                    </div>
                                  </div>

                                  <button
                                    type="button"
                                    disabled={busyId === enr.id}
                                    onClick={() => handleDropCourse(enr)}
                                    className="text-xs font-medium text-slate-500 hover:text-red-700 self-start sm:self-center cursor-pointer"
                                  >
                                    {busyId === enr.id ? 'Updating...' : 'Withdraw'}
                                  </button>
                                </div>

                                <div>
                                  <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1 tabular-nums">
                                    <span>Attendance Progress</span>
                                    <span className="font-mono font-semibold text-slate-800">
                                      {liveRate}%
                                    </span>
                                  </div>
                                  <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                    <div
                                      className="h-full bg-emerald-600 rounded-full"
                                      style={{ width: `${liveRate}%` }}
                                    />
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
                      <div className="px-6 py-4 border-b border-slate-200">
                        <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                          <i className="bi bi-megaphone-fill text-amber-600" aria-hidden="true" />
                          <span>Institute Notices</span>
                        </h3>
                      </div>
                      {announcements.length === 0 ? (
                        <div className="p-6 text-xs text-slate-500">
                          No notices posted by the Registrar yet.
                        </div>
                      ) : (
                        <div className="divide-y divide-slate-200">
                          {announcements.slice(0, 5).map((ann) => (
                            <div key={ann.id} className="px-6 py-4">
                              <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                                <i className="bi bi-pin-angle text-blue-700" aria-hidden="true" />
                                <span className="font-semibold text-blue-700">{ann.category}</span>
                                <span aria-hidden="true">·</span>
                                <span>{ann.publishedBy}</span>
                              </div>
                              <p className="text-sm font-semibold text-slate-900 mb-1">
                                {ann.title}
                              </p>
                              <p className="text-xs text-slate-600 leading-relaxed">{ann.body}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: COURSE ENROLLMENT */}
              {activeTab === 'courses' && (
                <div className="space-y-6">
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                    <div>
                      <h2 className="font-display text-xl font-bold text-slate-900 mb-1">
                        Available TutionFirst Courses
                      </h2>
                      <p className="text-sm text-slate-600">
                        Enrolling immediately adds the class to your timetable and issues a monthly
                        tuition invoice.
                      </p>
                    </div>
                    <div className="relative min-w-[230px]">
                      <i
                        className="bi bi-search text-slate-400 text-xs absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={courseSearch}
                        onChange={(e) => setCourseSearch(e.target.value)}
                        placeholder="Search course or tutor..."
                        className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                      />
                    </div>
                  </div>

                  {/* Subject Filter */}
                  <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto w-fit max-w-full">
                    {(['All', ...COURSE_SUBJECTS] as const).map((subj) => (
                      <button
                        key={subj}
                        type="button"
                        onClick={() => setCourseSubjectFilter(subj)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          courseSubjectFilter === subj
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {subj === 'All' ? 'All Subjects' : subj}
                      </button>
                    ))}
                  </div>

                  {courses.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
                      <i
                        className="bi bi-journal-x text-3xl text-slate-300 block mb-2"
                        aria-hidden="true"
                      />
                      <p className="text-base font-semibold text-slate-900 mb-2">
                        Course catalog not initialized in Firestore yet
                      </p>
                      <p className="text-sm text-slate-600 mb-5 max-w-md mx-auto">
                        An institute administrator must publish courses in the Admin Portal before
                        students can enroll online.
                      </p>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={onGoToAdmin}
                          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                        >
                          <i className="bi bi-shield-lock" aria-hidden="true" />
                          <span>Open Admin Portal to Initialize Courses</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {filteredCatalog.map((course) => {
                        const isEnrolled = enrolledCourseIds.has(course.id);
                        const isHighlighted = preselectedCourseId === course.id;
                        return (
                          <div
                            key={course.id}
                            className={`bg-white rounded-xl overflow-hidden flex flex-col justify-between border transition-all ${
                              isHighlighted
                                ? 'border-blue-700 ring-2 ring-blue-700/15'
                                : 'border-slate-200 hover:border-blue-300'
                            }`}
                          >
                            <div>
                              <div className="aspect-[16/10] overflow-hidden border-b border-slate-200 bg-slate-100">
                                <ResilientImage
                                  imageKey={course.imageKey}
                                  title={course.title}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="p-5">
                                <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5">
                                  <i
                                    className={`bi ${getSubjectIcon(course.subject)} text-blue-700`}
                                    aria-hidden="true"
                                  />
                                  <span className="font-mono font-semibold text-slate-700">
                                    {course.code}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>{course.mode}</span>
                                </div>
                                <h3 className="font-display text-base font-bold text-slate-900 mb-1.5">
                                  {course.title}
                                </h3>
                                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                                  {course.summary}
                                </p>
                                <p className="text-xs text-slate-500 flex items-center gap-1.5">
                                  <i className="bi bi-clock text-slate-400" aria-hidden="true" />
                                  <span>{course.instructorName} ·</span>
                                  <span className="font-mono text-slate-700">{course.schedule}</span>
                                </p>
                              </div>
                            </div>

                            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
                              <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                                {formatLkr(course.monthlyFee)}
                                <span className="font-sans text-xs font-normal text-slate-500">
                                  /mo
                                </span>
                              </span>

                              {isEnrolled ? (
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                                  <i className="bi bi-check-circle-fill" aria-hidden="true" />
                                  <span>Enrolled</span>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  disabled={busyId === course.id}
                                  onClick={() => handleEnroll(course)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                                >
                                  <i className="bi bi-plus-circle" aria-hidden="true" />
                                  <span>{busyId === course.id ? 'Enrolling...' : 'Enroll Now'}</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2B: DAILY ATTENDANCE */}
              {activeTab === 'attendance' && (
                <StudentAttendanceTab
                  profile={profile}
                  courses={courses}
                  activeEnrollments={activeEnrollments}
                  attendanceRecords={attendanceRecords}
                  onRefresh={loadStudentData}
                  onFeedback={setActionMessage}
                  onGoToCourses={() => setActiveTab('courses')}
                />
              )}

              {/* TAB 3: WEEKLY TIMETABLE */}
              {activeTab === 'timetable' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-900 mb-1">
                      Personal &amp; Institute Weekly Timetable
                    </h2>
                    <p className="text-sm text-slate-600">
                      Sessions highlighted in blue match your currently enrolled TutionFirst
                      courses.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {WEEKLY_TIMETABLE_SLOTS.map((daySlot) => (
                      <div
                        key={daySlot.day}
                        className="bg-white border border-slate-200 rounded-xl overflow-hidden"
                      >
                        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                          <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
                            <i className="bi bi-calendar-day text-blue-700" aria-hidden="true" />
                            <span>{daySlot.day}</span>
                          </h3>
                          <span className="text-xs font-mono text-slate-500">
                            {daySlot.sessions.length} session
                            {daySlot.sessions.length > 1 ? 's' : ''}
                          </span>
                        </div>
                        <div className="divide-y divide-slate-100">
                          {daySlot.sessions.map((sess) => {
                            const isMine = enrolledCodes.has(sess.code);
                            return (
                              <div
                                key={`${daySlot.day}-${sess.code}-${sess.time}`}
                                className={`p-4 ${isMine ? 'bg-blue-50/70' : ''}`}
                              >
                                <div className="flex items-center justify-between gap-2 text-xs mb-1">
                                  <span className="font-mono font-semibold text-blue-700">
                                    {sess.time}
                                  </span>
                                  <span className="font-mono text-slate-600">
                                    {sess.code}
                                    {isMine ? ' · Enrolled' : ''}
                                  </span>
                                </div>
                                <p className="text-sm font-semibold text-slate-900">{sess.title}</p>
                                <p className="text-xs text-slate-500 mt-0.5">
                                  {sess.instructor} · {sess.location}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 4: STUDY RESOURCES */}
              {activeTab === 'resources' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-900 mb-1">
                      Teacher Tutes, Videos, Live Online Classes &amp; Syllabus Checklists
                    </h2>
                    <p className="text-sm text-slate-600">
                      Access live Zoom/Teams sessions, downloadable Tutes, recorded lessons, and
                      curriculum revision guides published by TutionFirst teachers.
                    </p>
                  </div>

                  {/* Live Zoom & Teams Online Classes from Teachers */}
                  {onlineClasses.length > 0 && (
                    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
                          <i className="bi bi-camera-video-fill text-blue-700" aria-hidden="true" />
                          <span>Scheduled Zoom &amp; Microsoft Teams Classes ({onlineClasses.length})</span>
                        </h3>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {onlineClasses.slice(0, 6).map((session) => (
                          <div
                            key={session.id}
                            className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex flex-col justify-between gap-3"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2 text-xs mb-1">
                                <span className="font-semibold text-blue-700">
                                  {session.platform} · {session.sessionType}
                                </span>
                                <span className="font-mono text-slate-500">
                                  {session.sessionDate} · {session.startTime}
                                </span>
                              </div>
                              <p className="text-sm font-bold text-slate-900">{session.title}</p>
                              <p className="text-xs text-slate-600 mt-0.5">
                                {session.teacherName} · {session.subject}
                                {session.courseCode ? ` (${session.courseCode})` : ''}
                              </p>
                              {session.meetingId && (
                                <p className="text-[11px] font-mono text-slate-500 mt-1">
                                  ID: {session.meetingId}
                                  {session.passcode ? ` · Pass: ${session.passcode}` : ''}
                                </p>
                              )}
                            </div>
                            <a
                              href={session.meetingUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
                            >
                              <i className="bi bi-box-arrow-up-right" aria-hidden="true" />
                              <span>Join via {session.platform}</span>
                            </a>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Published Tutes, Past Papers & Video Lessons */}
                  {studyMaterials.length > 0 && (
                    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                      <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
                        <i className="bi bi-collection-play-fill text-blue-700" aria-hidden="true" />
                        <span>Teacher Tutes, Past Papers &amp; Video Lessons ({studyMaterials.length})</span>
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {studyMaterials.slice(0, 8).map((mat) => (
                          <div
                            key={mat.id}
                            className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex flex-col justify-between gap-3"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2 text-xs mb-1">
                                <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700">
                                  <i
                                    className={`bi ${getMaterialTypeIcon(mat.materialType)}`}
                                    aria-hidden="true"
                                  />
                                  <span>{mat.materialType}</span>
                                </span>
                                <span className="font-mono text-slate-500">{mat.subject}</span>
                              </div>
                              <p className="text-sm font-bold text-slate-900">{mat.title}</p>
                              <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                                {mat.description}
                              </p>
                              <p className="text-[11px] text-slate-500 mt-1">
                                {mat.teacherName} · {mat.gradeLevel}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              {mat.resourceUrl && (
                                <a
                                  href={mat.resourceUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md"
                                >
                                  <i className="bi bi-box-arrow-up-right" aria-hidden="true" />
                                  <span>
                                    {mat.materialType === 'Video Lesson' ? 'Watch Video' : 'Open Link'}
                                  </span>
                                </a>
                              )}
                              {mat.tuteContent && (
                                <button
                                  type="button"
                                  onClick={() => downloadTuteAsFile(mat)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md cursor-pointer"
                                >
                                  <i className="bi bi-download" aria-hidden="true" />
                                  <span>Download Tute</span>
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {enrolledCourseObjects.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
                      <i
                        className="bi bi-folder2-open text-3xl text-slate-300 block mb-2"
                        aria-hidden="true"
                      />
                      <p className="text-sm font-semibold text-slate-900 mb-1">
                        Enroll in a course to unlock tailored study packets
                      </p>
                      <p className="text-xs text-slate-500 mb-5">
                        Once enrolled, your curriculum modules, past-paper checklists, and reference
                        guides appear here automatically.
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveTab('courses')}
                        className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                      >
                        Browse Courses
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-5">
                      {enrolledCourseObjects.map((course) => {
                        const detail = getSubjectSyllabus(course.subject);
                        return (
                          <div
                            key={course.id}
                            className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                              <div className="flex items-center gap-3">
                                <span className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
                                  <i
                                    className={`bi ${getSubjectIcon(course.subject)}`}
                                    aria-hidden="true"
                                  />
                                </span>
                                <div>
                                  <p className="text-xs font-mono text-slate-500">
                                    {course.code} · {course.instructorName}
                                  </p>
                                  <h3 className="font-display text-base font-bold text-slate-900">
                                    {course.title}
                                  </h3>
                                </div>
                              </div>
                              <span className="text-xs text-slate-500">{detail.roomOrHall}</span>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                              <div>
                                <p className="text-xs font-semibold text-slate-800 mb-2.5 flex items-center gap-1.5">
                                  <i className="bi bi-list-check text-blue-700" aria-hidden="true" />
                                  <span>Curriculum Progress Checklist</span>
                                </p>
                                <div className="space-y-2">
                                  {detail.modules.map((mod) => {
                                    const key = `${course.id}-${mod}`;
                                    const checked = Boolean(completedResources[key]);
                                    return (
                                      <label
                                        key={key}
                                        className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer"
                                      >
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          onChange={() =>
                                            setCompletedResources((prev) => ({
                                              ...prev,
                                              [key]: !prev[key],
                                            }))
                                          }
                                          className="mt-0.5 rounded border-slate-300"
                                        />
                                        <span
                                          className={checked ? 'line-through text-slate-400' : ''}
                                        >
                                          {mod}
                                        </span>
                                      </label>
                                    );
                                  })}
                                </div>
                              </div>

                              <div>
                                <p className="text-xs font-semibold text-slate-800 mb-2.5 flex items-center gap-1.5">
                                  <i
                                    className="bi bi-file-earmark-pdf text-blue-700"
                                    aria-hidden="true"
                                  />
                                  <span>Course Reference Packets</span>
                                </p>
                                <ul className="space-y-2 text-xs text-slate-600">
                                  {detail.studyMaterials.map((mat) => (
                                    <li
                                      key={mat}
                                      className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between gap-2"
                                    >
                                      <span className="flex items-center gap-2">
                                        <i
                                          className="bi bi-file-earmark-text text-blue-700"
                                          aria-hidden="true"
                                        />
                                        <span>{mat}</span>
                                      </span>
                                      <span className="font-mono text-[11px] text-emerald-700">
                                        Included
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 5: ONLINE FEE PAYMENTS */}
              {activeTab === 'fees' && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div>
                      <h2 className="font-display text-xl font-bold text-slate-900 mb-1">
                        Tuition Fee Ledger &amp; Online Checkout
                      </h2>
                      <p className="text-sm text-slate-600">
                        Settle monthly tuition online via Card, Bank Transfer, or Online Wallet and
                        print official TutionFirst digital receipts.
                      </p>
                    </div>
                    <div className="flex items-center gap-6 text-sm bg-white border border-slate-200 rounded-xl px-5 py-3">
                      <div>
                        <span className="text-[11px] text-slate-500 block">Outstanding</span>
                        <span className="font-mono font-bold text-amber-700 tabular-nums">
                          {formatLkr(feeSummary.due)}
                        </span>
                      </div>
                      <div className="h-7 w-px bg-slate-200" />
                      <div>
                        <span className="text-[11px] text-slate-500 block">Total Paid</span>
                        <span className="font-mono font-bold text-emerald-700 tabular-nums">
                          {formatLkr(feeSummary.paid)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                    {payments.length === 0 ? (
                      <div className="p-10 text-center">
                        <i
                          className="bi bi-receipt text-3xl text-slate-300 block mb-2"
                          aria-hidden="true"
                        />
                        <p className="text-sm font-semibold text-slate-900 mb-1">
                          No fee invoices found
                        </p>
                        <p className="text-xs text-slate-500 mb-5">
                          Enroll in a class to generate your first monthly tuition invoice.
                        </p>
                        <button
                          type="button"
                          onClick={() => setActiveTab('courses')}
                          className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                        >
                          Browse Classes
                        </button>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                              <th className="py-3 px-4">Receipt #</th>
                              <th className="py-3 px-4">Course</th>
                              <th className="py-3 px-4">Billing Month</th>
                              <th className="py-3 px-4 text-right">Amount</th>
                              <th className="py-3 px-4">Status</th>
                              <th className="py-3 px-4 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200 text-sm">
                            {payments.map((pay) => (
                              <tr key={pay.id} className="hover:bg-slate-50/70">
                                <td className="py-3.5 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                                  {pay.receiptNumber}
                                </td>
                                <td className="py-3.5 px-4 font-medium text-slate-900">
                                  {pay.courseTitle}
                                </td>
                                <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                                  {pay.billingMonth}
                                </td>
                                <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                                  {formatLkr(pay.amount)}
                                </td>
                                <td className="py-3.5 px-4 whitespace-nowrap">
                                  {pay.status === 'paid' && (
                                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                                      <i className="bi bi-check-circle-fill" aria-hidden="true" />
                                      <span>Paid ({pay.paymentMethod})</span>
                                    </span>
                                  )}
                                  {pay.status === 'pending' && (
                                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                                      <i className="bi bi-clock-fill" aria-hidden="true" />
                                      <span>Pending</span>
                                    </span>
                                  )}
                                  {pay.status === 'overdue' && (
                                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
                                      <i
                                        className="bi bi-exclamation-octagon-fill"
                                        aria-hidden="true"
                                      />
                                      <span>Overdue</span>
                                    </span>
                                  )}
                                  {pay.status === 'refunded' && (
                                    <span className="text-xs font-semibold text-slate-500">
                                      Refunded
                                    </span>
                                  )}
                                </td>
                                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                                  {pay.status === 'pending' || pay.status === 'overdue' ? (
                                    <button
                                      type="button"
                                      onClick={() => openCheckout(pay)}
                                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors cursor-pointer"
                                    >
                                      <i className="bi bi-credit-card" aria-hidden="true" />
                                      <span>Pay Online</span>
                                    </button>
                                  ) : pay.status === 'paid' ? (
                                    <button
                                      type="button"
                                      onClick={() => setReceiptPayment(pay)}
                                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                                    >
                                      <i className="bi bi-receipt-cutoff" aria-hidden="true" />
                                      <span>View Receipt</span>
                                    </button>
                                  ) : (
                                    <span className="text-xs text-slate-400">—</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 6: CREDENTIALS & PROFILE */}
              {activeTab === 'credentials' && profile && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-5 bg-[#0B162C] text-white bg-academic-grid rounded-xl p-6 space-y-5 border border-slate-800">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-amber-300 mb-1 flex items-center gap-1.5">
                          <i className="bi bi-mortarboard-fill" aria-hidden="true" />
                          <span>Official Student ID Card</span>
                        </p>
                        <h2 className="font-display text-lg font-bold">{profile.fullName}</h2>
                        <p className="text-xs text-slate-300 mt-0.5">
                          {profile.gradeLevel} ·{' '}
                          <span className="capitalize text-emerald-400">{profile.status}</span>
                        </p>
                      </div>
                      <i className="bi bi-person-vcard text-2xl text-blue-400" aria-hidden="true" />
                    </div>

                    <div className="space-y-4 pt-4 border-t border-slate-800">
                      <div>
                        <p className="text-xs text-slate-400 mb-1">Student Roll Number</p>
                        <div className="flex items-center justify-between gap-2 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2">
                          <span className="font-mono text-sm font-semibold text-white">
                            {profile.rollNumber}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyText('roll', profile.rollNumber)}
                            className="text-xs text-blue-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                          >
                            <i
                              className={`bi ${copiedField === 'roll' ? 'bi-check2' : 'bi-clipboard'}`}
                              aria-hidden="true"
                            />
                            <span>{copiedField === 'roll' ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400 mb-1">Portal Access Passcode</p>
                        <div className="flex items-center justify-between gap-2 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2">
                          <span className="font-mono text-sm font-semibold text-white">
                            {profile.portalPasscode}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyText('pass', profile.portalPasscode)}
                            className="text-xs text-blue-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
                          >
                            <i
                              className={`bi ${copiedField === 'pass' ? 'bi-check2' : 'bi-clipboard'}`}
                              aria-hidden="true"
                            />
                            <span>{copiedField === 'pass' ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400 mb-1">Verified Portal Email</p>
                        <p className="font-mono text-xs text-slate-200 break-all">{profile.email}</p>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
                    <h2 className="font-display text-base font-bold text-slate-900 mb-1 flex items-center gap-2">
                      <i className="bi bi-person-lines-fill text-blue-700" aria-hidden="true" />
                      <span>Student Contact &amp; Guardian Details</span>
                    </h2>
                    <p className="text-xs text-slate-500 mb-6">
                      Keep your phone and guardian information updated for exam timetables and fee
                      receipts.
                    </p>

                    <form onSubmit={handleSaveProfile} className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label
                            htmlFor="stu-name"
                            className="block text-xs font-medium text-slate-700 mb-1"
                          >
                            Full Name
                          </label>
                          <input
                            id="stu-name"
                            type="text"
                            required
                            maxLength={100}
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="stu-grade"
                            className="block text-xs font-medium text-slate-700 mb-1"
                          >
                            Grade / Academic Track
                          </label>
                          <input
                            id="stu-grade"
                            type="text"
                            required
                            maxLength={40}
                            value={editGrade}
                            onChange={(e) => setEditGrade(e.target.value)}
                            className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label
                            htmlFor="stu-phone"
                            className="block text-xs font-medium text-slate-700 mb-1"
                          >
                            Phone Number
                          </label>
                          <input
                            id="stu-phone"
                            type="tel"
                            maxLength={30}
                            value={editPhone}
                            onChange={(e) => setEditPhone(e.target.value)}
                            placeholder="+94 77 234 5678"
                            className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="stu-guardian"
                            className="block text-xs font-medium text-slate-700 mb-1"
                          >
                            Parent / Guardian Name
                          </label>
                          <input
                            id="stu-guardian"
                            type="text"
                            maxLength={100}
                            value={editGuardian}
                            onChange={(e) => setEditGuardian(e.target.value)}
                            placeholder="e.g., S. Perera"
                            className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                          />
                        </div>
                      </div>

                      <div className="pt-2">
                        <button
                          type="submit"
                          disabled={savingProfile}
                          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                        >
                          <i className="bi bi-check2-circle" aria-hidden="true" />
                          <span>{savingProfile ? 'Saving...' : 'Save Changes'}</span>
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Online Fee Payment Checkout Modal */}
      {checkoutPayment && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="checkout-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full overflow-hidden">
            <div className="px-6 py-4 bg-[#0B162C] text-white flex items-center justify-between">
              <h2
                id="checkout-title"
                className="font-display text-base font-bold flex items-center gap-2"
              >
                <i className="bi bi-credit-card-2-front text-amber-300" aria-hidden="true" />
                <span>Online Tuition Fee Checkout</span>
              </h2>
              <button
                type="button"
                onClick={() => setCheckoutPayment(null)}
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
                aria-label="Close checkout"
              >
                <i className="bi bi-x-lg text-sm" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleConfirmPayment} className="p-6 space-y-5">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-mono text-slate-500">
                    {checkoutPayment.receiptNumber} · {checkoutPayment.billingMonth}
                  </p>
                  <p className="text-sm font-bold text-slate-900">{checkoutPayment.courseTitle}</p>
                </div>
                <p className="font-mono text-xl font-bold text-slate-900 tabular-nums">
                  {formatLkr(checkoutPayment.amount)}
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-slate-700 mb-2">Payment Method</p>
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-lg">
                  {(
                    [
                      { id: 'Card', icon: 'bi-credit-card' },
                      { id: 'Bank Transfer', icon: 'bi-bank' },
                      { id: 'Online Wallet', icon: 'bi-wallet2' },
                    ] as const
                  ).map((method) => (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => setPaymentMethod(method.id)}
                      className={`inline-flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        paymentMethod === method.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <i className={`bi ${method.icon}`} aria-hidden="true" />
                      <span>{method.id}</span>
                    </button>
                  ))}
                </div>
              </div>

              {paymentMethod === 'Card' ? (
                <div className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="card-holder"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Cardholder Name
                    </label>
                    <input
                      id="card-holder"
                      type="text"
                      required
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                      placeholder="Full name on card"
                      className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="card-num"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Card Number
                    </label>
                    <input
                      id="card-num"
                      type="text"
                      inputMode="numeric"
                      required
                      maxLength={19}
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      placeholder="4242 4242 4242 4242"
                      className="w-full px-3.5 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="card-exp"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Expiry (MM/YY)
                      </label>
                      <input
                        id="card-exp"
                        type="text"
                        required
                        maxLength={5}
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        placeholder="08/29"
                        className="w-full px-3.5 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="card-cvv"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Security Code
                      </label>
                      <input
                        id="card-cvv"
                        type="password"
                        inputMode="numeric"
                        required
                        maxLength={4}
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        placeholder="123"
                        className="w-full px-3.5 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div>
                  <label
                    htmlFor="bank-ref"
                    className="block text-xs font-medium text-slate-700 mb-1"
                  >
                    {paymentMethod === 'Bank Transfer'
                      ? 'Bank Slip / Wire Reference Number'
                      : 'Digital Wallet Transaction Reference'}
                  </label>
                  <input
                    id="bank-ref"
                    type="text"
                    required
                    value={bankRef}
                    onChange={(e) => setBankRef(e.target.value)}
                    placeholder="e.g., TXN-98451203"
                    className="w-full px-3.5 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                  />
                  <p className="text-xs text-slate-500 mt-1.5">
                    Account: TutionFirst Institute · Bank of Ceylon / Commercial Bank · Acct
                    0088-4029-10 (Nugegoda Branch)
                  </p>
                </div>
              )}

              {checkoutError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                  {checkoutError}
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setCheckoutPayment(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={paying}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                >
                  <i className="bi bi-lock-fill text-xs" aria-hidden="true" />
                  <span>
                    {paying
                      ? 'Processing...'
                      : `Confirm Payment (${formatLkr(checkoutPayment.amount)})`}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Official Digital Receipt Modal */}
      {receiptPayment && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="receipt-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full overflow-hidden">
            <div className="px-6 py-5 bg-[#0B162C] text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-lg bg-blue-700 flex items-center justify-center">
                  <i className="bi bi-mortarboard-fill" aria-hidden="true" />
                </span>
                <div>
                  <p className="font-display text-base font-bold">TutionFirst</p>
                  <p className="text-xs text-slate-300">Official Tuition Fee Receipt</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReceiptPayment(null)}
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
                aria-label="Close receipt"
              >
                <i className="bi bi-x-lg text-sm" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex items-center gap-2 text-emerald-700 text-sm font-semibold">
                <i className="bi bi-patch-check-fill text-base" aria-hidden="true" />
                <span id="receipt-title">Payment Verified &amp; Recorded</span>
              </div>

              <dl className="divide-y divide-slate-100 text-sm">
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500">Receipt Number</dt>
                  <dd className="font-mono font-semibold text-slate-900">
                    {receiptPayment.receiptNumber}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500">Student</dt>
                  <dd className="font-medium text-slate-900 text-right">
                    {receiptPayment.studentName}
                  </dd>
                </div>
                {profile && (
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-slate-500">Roll ID</dt>
                    <dd className="font-mono text-slate-800">{profile.rollNumber}</dd>
                  </div>
                )}
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500">Course</dt>
                  <dd className="font-medium text-slate-900 text-right">
                    {receiptPayment.courseTitle}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500">Billing Period</dt>
                  <dd className="text-slate-800">{receiptPayment.billingMonth}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500">Method</dt>
                  <dd className="text-slate-800">
                    {receiptPayment.paymentMethod}
                    {receiptPayment.cardLast4 ? ` (•••• ${receiptPayment.cardLast4})` : ''}
                  </dd>
                </div>
                <div className="py-3 flex justify-between gap-4 text-base">
                  <dt className="font-semibold text-slate-900">Amount Paid</dt>
                  <dd className="font-mono font-bold text-slate-900 tabular-nums">
                    {formatLkr(receiptPayment.amount)}
                  </dd>
                </div>
              </dl>

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                >
                  <i className="bi bi-printer-fill" aria-hidden="true" />
                  <span>Print Receipt</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReceiptPayment(null)}
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
