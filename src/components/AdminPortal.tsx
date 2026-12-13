import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { formatLkr, getSubjectIcon } from '../data/catalogDefaults';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../lib/firebase';
import {
  addAdminRole,
  createCredentialInviteAdmin,
  createTeacherInviteAdmin,
  deleteAnnouncementAdmin,
  deleteCourseAdmin,
  fetchAdminsList,
  fetchAllAnnouncementsSignedIn,
  fetchAllAttendanceAdmin,
  fetchAllCoursesAdmin,
  fetchAllEnrollmentsAdmin,
  fetchAllInquiriesAdmin,
  fetchAllPaymentsAdmin,
  fetchAllStudentsAdmin,
  fetchAllTeachersAdmin,
  fetchCredentialInvitesAdmin,
  fetchTeacherInvitesAdmin,
  generatePasscode,
  generateRollNumber,
  generateTeacherInviteCode,
  getCurrentBillingMonth,
  initializeInstituteCatalogAdmin,
  issueFeeInvoiceAdmin,
  publishAnnouncementAdmin,
  removeAdminRole,
  revokeCredentialInviteAdmin,
  revokeTeacherInviteAdmin,
  saveCourseAdmin,
  updateInquiryStatusAdmin,
  updatePaymentStatusAdmin,
  updateStudentStatusAdmin,
  updateTeacherStatusAdmin,
} from '../lib/instituteService';
import type {
  AdminRole,
  AdmissionInquiry,
  Announcement,
  AnnouncementAudience,
  AnnouncementCategory,
  AttendanceRecord,
  Course,
  CourseImageKey,
  CourseMode,
  CourseSubject,
  CredentialInvite,
  Enrollment,
  FeePayment,
  PaymentStatus,
  StudentProfile,
  StudentStatus,
  TeacherInvite,
  TeacherProfile,
  TeacherStatus,
} from '../types/institute';
import {
  ANNOUNCEMENT_CATEGORIES,
  COURSE_MODES,
  COURSE_SUBJECTS,
} from '../types/institute';
import { AdminAttendanceTab } from './AdminAttendanceTab';
import { LeftSidebar, type SidebarActionItem, type SidebarNavItem } from './LeftSidebar';

type AdminTab = 'overview' | 'courses' | 'attendance' | 'credentials' | 'fees' | 'notices';

interface AdminPortalProps {
  user: User;
  onCoursesMutated: () => Promise<void>;
  onGoToGuest: () => void;
  onGoToStudent: () => void;
  onGoToTeacher: () => void;
  onSignOut: () => Promise<void>;
}

const EMPTY_COURSE_FORM = {
  code: '',
  title: '',
  subject: 'Combined Maths' as CourseSubject,
  gradeLevel: 'G.C.E. A/L (Grade 12–13)',
  mode: 'Hybrid' as CourseMode,
  instructorName: '',
  schedule: '',
  monthlyFee: 4000,
  seatsTotal: 40,
  seatsEnrolled: 0,
  summary: '',
  imageKey: 'mathematics' as CourseImageKey,
  isActive: true,
};

export function AdminPortal({
  user,
  onCoursesMutated,
  onGoToGuest,
  onGoToStudent,
  onGoToTeacher,
  onSignOut,
}: AdminPortalProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState<Course[]>([]);
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [invites, setInvites] = useState<CredentialInvite[]>([]);
  const [teachers, setTeachers] = useState<TeacherProfile[]>([]);
  const [teacherInvites, setTeacherInvites] = useState<TeacherInvite[]>([]);
  const [admins, setAdmins] = useState<AdminRole[]>([]);
  const [payments, setPayments] = useState<FeePayment[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [inquiries, setInquiries] = useState<AdmissionInquiry[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );
  const [initializing, setInitializing] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Live search inputs
  const [courseSearch, setCourseSearch] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [feeSearch, setFeeSearch] = useState('');

  // Course editor form
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [courseForm, setCourseForm] = useState(EMPTY_COURSE_FORM);
  const [savingCourse, setSavingCourse] = useState(false);

  // Issue Student Credential Invite Form
  const [invName, setInvName] = useState('');
  const [invEmail, setInvEmail] = useState('');
  const [invGrade, setInvGrade] = useState('G.C.E. A/L (Grade 12–13)');
  const [invRoll, setInvRoll] = useState(() => generateRollNumber());
  const [invPass, setInvPass] = useState(() => generatePasscode());
  const [issuingInvite, setIssuingInvite] = useState(false);

  // Issue Teacher Portal Invite Form
  const [teacherInvName, setTeacherInvName] = useState('');
  const [teacherInvEmail, setTeacherInvEmail] = useState('');
  const [teacherInvSubject, setTeacherInvSubject] = useState<CourseSubject>('Combined Maths');
  const [teacherInvCode, setTeacherInvCode] = useState(() => generateTeacherInviteCode());
  const [issuingTeacherInvite, setIssuingTeacherInvite] = useState(false);

  // Add Admin Form
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminRole, setNewAdminRole] = useState('Academic Coordinator');

  // Issue Invoice Form
  const [feeStudentId, setFeeStudentId] = useState('');
  const [feeCourseId, setFeeCourseId] = useState('');
  const [feeMonth, setFeeMonth] = useState(() => getCurrentBillingMonth());
  const [feeAmount, setFeeAmount] = useState('4000');
  const [feeFilter, setFeeFilter] = useState<'all' | PaymentStatus>('all');

  // Publish Announcement Form
  const [annTitle, setAnnTitle] = useState('');
  const [annCategory, setAnnCategory] = useState<AnnouncementCategory>('Academic Update');
  const [annAudience, setAnnAudience] = useState<AnnouncementAudience>('all');
  const [annBody, setAnnBody] = useState('');

  const loadAllAdminData = async () => {
    setLoading(true);
    try {
      const [
        courseList,
        studentList,
        inviteList,
        teacherList,
        teacherInviteList,
        adminList,
        paymentList,
        announcementList,
        inquiryList,
        enrollmentList,
        attendanceList,
      ] = await Promise.all([
        fetchAllCoursesAdmin(),
        fetchAllStudentsAdmin(),
        fetchCredentialInvitesAdmin(),
        fetchAllTeachersAdmin().catch(() => []),
        fetchTeacherInvitesAdmin().catch(() => []),
        fetchAdminsList(),
        fetchAllPaymentsAdmin(),
        fetchAllAnnouncementsSignedIn().catch(() => []),
        fetchAllInquiriesAdmin(),
        fetchAllEnrollmentsAdmin().catch(() => []),
        fetchAllAttendanceAdmin().catch(() => []),
      ]);

      setCourses(courseList);
      setStudents(studentList);
      setInvites(inviteList);
      setTeachers(teacherList);
      setTeacherInvites(teacherInviteList);
      setAdmins(adminList);
      setPayments(paymentList);
      setAnnouncements(announcementList);
      setInquiries(inquiryList);
      setEnrollments(enrollmentList);
      setAttendanceRecords(attendanceList);

      if (studentList.length > 0 && !feeStudentId) {
        setFeeStudentId(studentList[0].uid);
      }
      if (courseList.length > 0 && !feeCourseId) {
        setFeeCourseId(courseList[0].id);
        setFeeAmount(String(courseList[0].monthlyFee));
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to load administration records.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllAdminData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stats = useMemo(() => {
    const collected = payments
      .filter((p) => p.status === 'paid')
      .reduce((acc, p) => acc + p.amount, 0);
    const pending = payments
      .filter((p) => p.status === 'pending' || p.status === 'overdue')
      .reduce((acc, p) => acc + p.amount, 0);
    const totalBilled = collected + pending;
    const collectionRate = totalBilled > 0 ? Math.round((collected / totalBilled) * 100) : 100;
    return {
      activeCourses: courses.filter((c) => c.isActive).length,
      totalStudents: students.length,
      collected,
      pending,
      collectionRate,
      openInquiries: inquiries.filter((i) => i.status === 'new').length,
    };
  }, [courses, students, payments, inquiries]);

  const filteredCourses = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.instructorName.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q),
    );
  }, [courses, courseSearch]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.rollNumber.toLowerCase().includes(q),
    );
  }, [students, studentSearch]);

  const filteredPayments = useMemo(() => {
    const q = feeSearch.trim().toLowerCase();
    return payments.filter((p) => {
      if (feeFilter !== 'all' && p.status !== feeFilter) return false;
      if (!q) return true;
      return (
        p.receiptNumber.toLowerCase().includes(q) ||
        p.studentName.toLowerCase().includes(q) ||
        p.courseTitle.toLowerCase().includes(q) ||
        p.billingMonth.toLowerCase().includes(q)
      );
    });
  }, [payments, feeFilter, feeSearch]);

  const navItems: SidebarNavItem[] = [
    {
      id: 'overview',
      label: 'Executive Overview',
      icon: 'bi-speedometer2',
      onClick: () => setActiveTab('overview'),
    },
    {
      id: 'courses',
      label: 'Course Catalog',
      icon: 'bi-journal-bookmark',
      count: courses.length,
      onClick: () => setActiveTab('courses'),
    },
    {
      id: 'attendance',
      label: 'Daily Attendance',
      icon: 'bi-calendar2-check',
      count: attendanceRecords.length > 0 ? attendanceRecords.length : undefined,
      onClick: () => setActiveTab('attendance'),
    },
    {
      id: 'credentials',
      label: 'Students & Credentials',
      icon: 'bi-person-vcard',
      count: students.length,
      onClick: () => setActiveTab('credentials'),
    },
    {
      id: 'fees',
      label: 'Fee Ledger & Invoices',
      icon: 'bi-cash-stack',
      count: payments.length,
      onClick: () => setActiveTab('fees'),
    },
    {
      id: 'notices',
      label: 'Notices & Admissions',
      icon: 'bi-megaphone',
      count: stats.openInquiries > 0 ? stats.openInquiries : undefined,
      onClick: () => setActiveTab('notices'),
    },
  ];

  const portalLinks: SidebarActionItem[] = [
    {
      id: 'teacher-view',
      label: 'Teacher Dashboard',
      icon: 'bi-easel2',
      tone: 'primary',
      onClick: onGoToTeacher,
    },
    {
      id: 'student-view',
      label: 'Student Portal View',
      icon: 'bi-person-badge',
      onClick: onGoToStudent,
    },
    {
      id: 'guest-view',
      label: 'Official Guest Page',
      icon: 'bi-globe2',
      onClick: onGoToGuest,
    },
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

  const handleInitializeCatalog = async () => {
    setFeedback(null);
    setInitializing(true);
    try {
      const count = await initializeInstituteCatalogAdmin();
      await Promise.all([loadAllAdminData(), onCoursesMutated()]);
      setFeedback({
        type: 'success',
        text: `Initialized ${count} TutionFirst catalog courses and official announcements in Firestore.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Catalog initialization failed.',
      });
    } finally {
      setInitializing(false);
    }
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSavingCourse(true);
    try {
      await saveCourseAdmin(editingCourseId, courseForm);
      setEditingCourseId(null);
      setCourseForm(EMPTY_COURSE_FORM);
      await Promise.all([loadAllAdminData(), onCoursesMutated()]);
      setFeedback({
        type: 'success',
        text: editingCourseId ? 'Course updated successfully.' : 'New course published to catalog.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save course.',
      });
    } finally {
      setSavingCourse(false);
    }
  };

  const handleEditCourse = (c: Course) => {
    setEditingCourseId(c.id);
    setCourseForm({
      code: c.code,
      title: c.title,
      subject: c.subject,
      gradeLevel: c.gradeLevel,
      mode: c.mode,
      instructorName: c.instructorName,
      schedule: c.schedule,
      monthlyFee: c.monthlyFee,
      seatsTotal: c.seatsTotal,
      seatsEnrolled: c.seatsEnrolled,
      summary: c.summary,
      imageKey: c.imageKey,
      isActive: c.isActive,
    });
    setActiveTab('courses');
  };

  const handleDeleteCourse = async (courseId: string) => {
    setFeedback(null);
    try {
      await deleteCourseAdmin(courseId);
      await Promise.all([loadAllAdminData(), onCoursesMutated()]);
      setFeedback({ type: 'success', text: 'Course deleted from catalog.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to delete course.',
      });
    }
  };

  const handleIssueCredential = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setIssuingInvite(true);
    try {
      const created = await createCredentialInviteAdmin({
        studentName: invName,
        studentEmail: invEmail,
        gradeLevel: invGrade,
        rollNumber: invRoll,
        portalPasscode: invPass,
      });
      setInvName('');
      setInvEmail('');
      setInvRoll(generateRollNumber());
      setInvPass(generatePasscode());
      await loadAllAdminData();
      setFeedback({
        type: 'success',
        text: `Issued Student Portal credentials (${created.rollNumber} / ${created.portalPasscode}) for ${created.studentEmail}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to issue student credentials.',
      });
    } finally {
      setIssuingInvite(false);
    }
  };

  const handleIssueTeacherInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setIssuingTeacherInvite(true);
    try {
      const created = await createTeacherInviteAdmin({
        teacherName: teacherInvName,
        teacherEmail: teacherInvEmail,
        subject: teacherInvSubject,
        inviteCode: teacherInvCode,
      });
      setTeacherInvName('');
      setTeacherInvEmail('');
      setTeacherInvCode(generateTeacherInviteCode());
      await loadAllAdminData();
      setFeedback({
        type: 'success',
        text: `Issued Teacher Dashboard invite code (${created.inviteCode}) for ${created.teacherName} (${created.teacherEmail}).`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to issue teacher invite code.',
      });
    } finally {
      setIssuingTeacherInvite(false);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await addAdminRole({
        uid: newAdminUid,
        email: newAdminEmail,
        fullName: newAdminName,
        designation: newAdminRole,
      });
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminName('');
      await loadAllAdminData();
      setFeedback({ type: 'success', text: 'New administrator added to authorized registry.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to authorize admin.',
      });
    }
  };

  const handleIssueInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const stu = students.find((s) => s.uid === feeStudentId);
    const crs = courses.find((c) => c.id === feeCourseId);
    if (!stu || !crs) {
      setFeedback({ type: 'error', text: 'Select both a registered student and a course.' });
      return;
    }
    try {
      await issueFeeInvoiceAdmin({
        student: stu,
        course: crs,
        billingMonth: feeMonth,
        amount: Number(feeAmount),
      });
      await loadAllAdminData();
      setFeedback({
        type: 'success',
        text: `Monthly invoice (${formatLkr(Number(feeAmount))}) issued to ${stu.fullName} for ${crs.title}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to issue fee invoice.',
      });
    }
  };

  const handlePublishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await publishAnnouncementAdmin({
        title: annTitle,
        category: annCategory,
        audience: annAudience,
        body: annBody,
        publishedBy: user.displayName || 'TutionFirst Administration',
      });
      setAnnTitle('');
      setAnnBody('');
      await Promise.all([loadAllAdminData(), onCoursesMutated()]);
      setFeedback({ type: 'success', text: 'Institute notice published.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to publish announcement.',
      });
    }
  };

  const copyCredentials = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  const sectionTitle: Record<AdminTab, string> = {
    overview: 'Executive Institute Overview',
    courses: 'Course Catalog Management',
    attendance: 'Daily Attendance & Roll Call',
    credentials: 'Students & Portal Credentials',
    fees: 'Tuition Fee Ledger & Invoicing',
    notices: 'Notices & Admissions Desk',
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB] flex">
      {/* Unified Collapsible Left Sidebar */}
      <LeftSidebar
        portalLabel="Admin Console"
        theme="dark"
        activeId={activeTab}
        navItems={navItems}
        portalLinks={portalLinks}
        userCard={{
          name: user.displayName || 'Institute Administrator',
          subtitle: user.email || '',
          meta: 'Full RBAC Control',
        }}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onBrandClick={onGoToGuest}
      />

      {/* Right Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 -ml-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              <i className="bi bi-list text-xl" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline">Admin Portal</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1 className="font-display font-semibold text-slate-900 truncate">
                {sectionTitle[activeTab]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('attendance')}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg whitespace-nowrap cursor-pointer"
            >
              <i className="bi bi-calendar2-check" aria-hidden="true" />
              <span>Daily Roll Call</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('credentials')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap cursor-pointer"
            >
              <i className="bi bi-key" aria-hidden="true" />
              <span>Issue Credentials</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingCourseId(null);
                setCourseForm(EMPTY_COURSE_FORM);
                setActiveTab('courses');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap cursor-pointer"
            >
              <i className="bi bi-plus-lg" aria-hidden="true" />
              <span>New Course</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-6xl w-full mx-auto space-y-6">
          {feedback && (
            <div
              className={`p-4 rounded-xl border text-sm flex items-start justify-between gap-3 ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <i
                  className={`bi ${
                    feedback.type === 'success'
                      ? 'bi-check-circle-fill text-emerald-700'
                      : 'bi-exclamation-triangle-fill text-red-700'
                  } text-base shrink-0 mt-0.5`}
                  aria-hidden="true"
                />
                <span>{feedback.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="text-slate-500 hover:text-slate-800 cursor-pointer"
                aria-label="Dismiss message"
              >
                <i className="bi bi-x-lg text-xs" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* One-time catalog initializer banner if Firestore courses empty */}
          {!loading && courses.length === 0 && (
            <div className="bg-[#0B162C] text-white border border-slate-800 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-lg bg-blue-600/20 text-blue-300 flex items-center justify-center shrink-0">
                  <i className="bi bi-database-add text-lg" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-base font-bold text-white mb-1">
                    Initialize Sri Lanka G.C.E. A/L &amp; O/L Class Catalog
                  </h2>
                  <p className="text-xs text-slate-300 max-w-xl">
                    Populate Firestore with 9 core Sri Lankan A/L &amp; O/L classes (Combined
                    Maths, Physics, Chemistry, Biology, ICT, Accounting, O/L Maths, O/L Science,
                    O/L English) and official notices.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={initializing}
                onClick={handleInitializeCatalog}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-60 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                <i className="bi bi-lightning-charge-fill" aria-hidden="true" />
                <span>{initializing ? 'Loading...' : 'Load 9 A/L & O/L Classes'}</span>
              </button>
            </div>
          )}

          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Executive KPI Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Active Courses</p>
                    <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                      {stats.activeCourses}
                    </p>
                  </div>
                  <span className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                    <i className="bi bi-journal-bookmark-fill" aria-hidden="true" />
                  </span>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Registered Students</p>
                    <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                      {stats.totalStudents}
                    </p>
                  </div>
                  <span className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                    <i className="bi bi-people-fill" aria-hidden="true" />
                  </span>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Fees Collected</p>
                    <p className="font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                      {formatLkr(stats.collected)}
                    </p>
                  </div>
                  <span className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                    <i className="bi bi-cash-coin" aria-hidden="true" />
                  </span>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Outstanding Balance</p>
                    <p className="font-mono text-2xl font-bold text-amber-700 tabular-nums">
                      {formatLkr(stats.pending)}
                    </p>
                  </div>
                  <span className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                    <i className="bi bi-hourglass-split" aria-hidden="true" />
                  </span>
                </div>
              </div>

              {/* Fee Collection Health + Quick Actions */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                        <i className="bi bi-bar-chart-line-fill text-blue-700" aria-hidden="true" />
                        <span>Tuition Fee Collection Rate</span>
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Ratio of settled invoices vs. total monthly tuition billed
                      </p>
                    </div>
                    <span className="font-mono text-xl font-bold text-slate-900 tabular-nums">
                      {stats.collectionRate}%
                    </span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 rounded-full transition-all"
                      style={{ width: `${stats.collectionRate}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-4 pt-3 border-t border-slate-100 text-xs">
                    <div>
                      <span className="text-slate-500 block">Settled Invoices</span>
                      <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                        {payments.filter((p) => p.status === 'paid').length} paid
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Pending / Overdue</span>
                      <span className="font-mono font-semibold text-amber-700 tabular-nums">
                        {
                          payments.filter((p) => p.status === 'pending' || p.status === 'overdue')
                            .length
                        }{' '}
                        open
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Issued Credentials</span>
                      <span className="font-mono font-semibold text-slate-800 tabular-nums">
                        {invites.length} invites
                      </span>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
                  <h2 className="font-display text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
                    <i className="bi bi-lightning-fill text-amber-600" aria-hidden="true" />
                    <span>Quick Administration Actions</span>
                  </h2>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveTab('attendance')}
                      className="p-3.5 text-left border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/40 rounded-lg transition-colors cursor-pointer"
                    >
                      <i className="bi bi-calendar2-check text-emerald-700 text-base block mb-1.5" aria-hidden="true" />
                      <span className="text-xs font-semibold text-slate-900 block">
                        Mark Attendance
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('credentials')}
                      className="p-3.5 text-left border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 rounded-lg transition-colors cursor-pointer"
                    >
                      <i className="bi bi-person-plus text-blue-700 text-base block mb-1.5" aria-hidden="true" />
                      <span className="text-xs font-semibold text-slate-900 block">
                        Issue Login ID
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('fees')}
                      className="p-3.5 text-left border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 rounded-lg transition-colors cursor-pointer"
                    >
                      <i className="bi bi-receipt-cutoff text-blue-700 text-base block mb-1.5" aria-hidden="true" />
                      <span className="text-xs font-semibold text-slate-900 block">
                        Create Invoice
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('notices')}
                      className="p-3.5 text-left border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 rounded-lg transition-colors cursor-pointer"
                    >
                      <i className="bi bi-megaphone text-blue-700 text-base block mb-1.5" aria-hidden="true" />
                      <span className="text-xs font-semibold text-slate-900 block">Post Notice</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Recent Activity Row */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                    <h2 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
                      <i className="bi bi-receipt text-blue-700" aria-hidden="true" />
                      <span>Recent Fee Activity</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('fees')}
                      className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                    >
                      Open Ledger
                    </button>
                  </div>
                  {payments.length === 0 ? (
                    <p className="p-6 text-xs text-slate-500">
                      No invoices or payments recorded yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-200">
                      {payments.slice(0, 5).map((p) => (
                        <div
                          key={p.id}
                          className="px-6 py-3.5 flex items-center justify-between gap-4"
                        >
                          <div>
                            <p className="text-sm font-semibold text-slate-900">{p.studentName}</p>
                            <p className="text-xs text-slate-500">
                              {p.courseTitle} · {p.billingMonth}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                              {formatLkr(p.amount)}
                            </p>
                            <p className="text-xs capitalize text-slate-500">{p.status}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
                    <h2 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
                      <i className="bi bi-envelope-paper text-blue-700" aria-hidden="true" />
                      <span>Admissions Inquiries ({stats.openInquiries} new)</span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('notices')}
                      className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                    >
                      Manage Queue
                    </button>
                  </div>
                  {inquiries.length === 0 ? (
                    <p className="p-6 text-xs text-slate-500">
                      Inquiries submitted from the Official Guest Web Page will appear here.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-200">
                      {inquiries.slice(0, 5).map((inq) => (
                        <div
                          key={inq.id}
                          className="px-6 py-3.5 flex items-center justify-between gap-4"
                        >
                          <div>
                            <p className="text-sm font-semibold text-slate-900">{inq.fullName}</p>
                            <p className="text-xs text-slate-500">
                              {inq.interestedSubject} · {inq.email}
                            </p>
                          </div>
                          <span className="text-xs font-semibold capitalize text-blue-700">
                            {inq.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: COURSES */}
          {activeTab === 'courses' && (
            <div className="space-y-8">
              <form
                onSubmit={handleSaveCourse}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                    <i className="bi bi-journal-plus text-blue-700" aria-hidden="true" />
                    <span>
                      {editingCourseId ? `Edit Course (${courseForm.code})` : 'Publish New Course'}
                    </span>
                  </h2>
                  {editingCourseId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCourseId(null);
                        setCourseForm(EMPTY_COURSE_FORM);
                      }}
                      className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Course Code
                    </label>
                    <input
                      type="text"
                      required
                      value={courseForm.code}
                      onChange={(e) =>
                        setCourseForm({ ...courseForm, code: e.target.value.toUpperCase() })
                      }
                      placeholder="CMT-2026"
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Class Title
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={courseForm.title}
                      onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                      placeholder="G.C.E. A/L Combined Mathematics (Theory & Paper Class)"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Subject</label>
                    <select
                      value={courseForm.subject}
                      onChange={(e) =>
                        setCourseForm({ ...courseForm, subject: e.target.value as CourseSubject })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                    >
                      {COURSE_SUBJECTS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Mode</label>
                    <select
                      value={courseForm.mode}
                      onChange={(e) =>
                        setCourseForm({ ...courseForm, mode: e.target.value as CourseMode })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                    >
                      {COURSE_MODES.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Monthly Fee (Rs.)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={100000}
                      required
                      value={courseForm.monthlyFee}
                      onChange={(e) =>
                        setCourseForm({ ...courseForm, monthlyFee: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Seat Capacity
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={500}
                      required
                      value={courseForm.seatsTotal}
                      onChange={(e) =>
                        setCourseForm({ ...courseForm, seatsTotal: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Teacher Name
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={courseForm.instructorName}
                      onChange={(e) =>
                        setCourseForm({ ...courseForm, instructorName: e.target.value })
                      }
                      placeholder="Mr. Aravinda Perera"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Grade Level
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={40}
                      value={courseForm.gradeLevel}
                      onChange={(e) => setCourseForm({ ...courseForm, gradeLevel: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Schedule
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={courseForm.schedule}
                      onChange={(e) => setCourseForm({ ...courseForm, schedule: e.target.value })}
                      placeholder="Tue & Thu · 16:30–18:30"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Course Summary
                    </label>
                    <input
                      type="text"
                      required
                      minLength={10}
                      maxLength={400}
                      value={courseForm.summary}
                      onChange={(e) => setCourseForm({ ...courseForm, summary: e.target.value })}
                      placeholder="Concise syllabus description displayed on the official catalog..."
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Cover Photography
                    </label>
                    <select
                      value={courseForm.imageKey}
                      onChange={(e) =>
                        setCourseForm({ ...courseForm, imageKey: e.target.value as CourseImageKey })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="mathematics">Mathematics Studio</option>
                      <option value="physics">Physics Lab</option>
                      <option value="chemistry">Chemistry Lab</option>
                      <option value="computer_science">Computer Science Desk</option>
                      <option value="campus">Campus Seminar Hall</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={courseForm.isActive}
                      onChange={(e) => setCourseForm({ ...courseForm, isActive: e.target.checked })}
                      className="rounded border-slate-300"
                    />
                    Visible on Official Guest Web Page &amp; Student Enrollment Catalog
                  </label>
                  <button
                    type="submit"
                    disabled={savingCourse}
                    className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg cursor-pointer"
                  >
                    <i className="bi bi-check2-circle" aria-hidden="true" />
                    <span>
                      {savingCourse
                        ? 'Saving...'
                        : editingCourseId
                          ? 'Update Course'
                          : 'Publish Course'}
                    </span>
                  </button>
                </div>
              </form>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    Published A/L &amp; O/L Class Catalog ({filteredCourses.length})
                  </h3>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      disabled={initializing}
                      onClick={handleInitializeCatalog}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg whitespace-nowrap cursor-pointer disabled:opacity-60"
                    >
                      <i className="bi bi-cloud-download" aria-hidden="true" />
                      <span>{initializing ? 'Syncing...' : 'Load Sri Lanka A/L & O/L Catalog'}</span>
                    </button>
                    <div className="relative min-w-[200px]">
                      <i
                        className="bi bi-search text-slate-400 text-xs absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={courseSearch}
                        onChange={(e) => setCourseSearch(e.target.value)}
                        placeholder="Filter classes..."
                        className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                      />
                    </div>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                        <th className="py-3 px-4">Code</th>
                        <th className="py-3 px-4">Class &amp; Teacher</th>
                        <th className="py-3 px-4">Schedule</th>
                        <th className="py-3 px-4 text-right">Fee</th>
                        <th className="py-3 px-4">Visibility</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-sm">
                      {filteredCourses.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-800 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1.5">
                              <i
                                className={`bi ${getSubjectIcon(c.subject)} text-blue-700`}
                                aria-hidden="true"
                              />
                              <span>{c.code}</span>
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-slate-900">{c.title}</p>
                            <p className="text-xs text-slate-500">
                              {c.subject} · {c.instructorName}
                            </p>
                          </td>
                          <td className="py-3 px-4 text-xs font-mono text-slate-600 whitespace-nowrap">
                            {c.schedule}
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                            {formatLkr(c.monthlyFee)}
                          </td>
                          <td className="py-3 px-4 text-xs">
                            {c.isActive ? (
                              <span className="text-emerald-700 font-semibold">Active</span>
                            ) : (
                              <span className="text-slate-500">Hidden</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap space-x-3">
                            <button
                              type="button"
                              onClick={() => handleEditCourse(c)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                            >
                              <i className="bi bi-pencil-square" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCourse(c.id)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline cursor-pointer"
                            >
                              <i className="bi bi-trash3" aria-hidden="true" />
                              <span>Delete</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: STUDENTS & PORTAL CREDENTIALS */}
          {activeTab === 'credentials' && (
            <div className="space-y-8">
              {/* Issue Student Portal Login Credentials */}
              <form
                onSubmit={handleIssueCredential}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                    <i className="bi bi-person-plus-fill text-blue-700" aria-hidden="true" />
                    <span>Issue Student Portal Login Credentials</span>
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Pre-assign a TutionFirst Roll Number and Portal Passcode to a student’s email.
                    When they sign into the Student Portal, these credentials link automatically.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Student Full Name
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={invName}
                      onChange={(e) => setInvName(e.target.value)}
                      placeholder="Aanya Fernando"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Student Email
                    </label>
                    <input
                      type="email"
                      required
                      maxLength={120}
                      value={invEmail}
                      onChange={(e) => setInvEmail(e.target.value)}
                      placeholder="student@example.com"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Grade / Track
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={40}
                      value={invGrade}
                      onChange={(e) => setInvGrade(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Roll Number
                    </label>
                    <input
                      type="text"
                      required
                      value={invRoll}
                      onChange={(e) => setInvRoll(e.target.value.toUpperCase())}
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Portal Passcode
                    </label>
                    <input
                      type="text"
                      required
                      value={invPass}
                      onChange={(e) => setInvPass(e.target.value.toUpperCase())}
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={issuingInvite}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg cursor-pointer"
                  >
                    <i className="bi bi-key-fill" aria-hidden="true" />
                    <span>{issuingInvite ? 'Issuing...' : 'Issue Credentials'}</span>
                  </button>
                </div>
              </form>

              {/* Issued Credential Invites Table */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200">
                  <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
                    <i className="bi bi-key text-blue-700" aria-hidden="true" />
                    <span>Issued Student Login Credentials ({invites.length})</span>
                  </h3>
                </div>
                {invites.length === 0 ? (
                  <p className="p-6 text-xs text-slate-500">
                    No credential invites issued yet. Use the form above to generate student login
                    credentials.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                          <th className="py-3 px-4">Roll ID</th>
                          <th className="py-3 px-4">Student</th>
                          <th className="py-3 px-4">Passcode</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 text-sm">
                        {invites.map((inv) => (
                          <tr key={inv.id}>
                            <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-900">
                              {inv.rollNumber}
                            </td>
                            <td className="py-3 px-4">
                              <p className="font-semibold text-slate-900">{inv.studentName}</p>
                              <p className="text-xs text-slate-500">{inv.studentEmail}</p>
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-slate-700">
                              {inv.portalPasscode}
                            </td>
                            <td className="py-3 px-4 text-xs capitalize text-slate-700">
                              {inv.status}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap space-x-3">
                              <button
                                type="button"
                                onClick={() =>
                                  copyCredentials(
                                    inv.id,
                                    `TutionFirst Student Portal\nEmail: ${inv.studentEmail}\nRoll ID: ${inv.rollNumber}\nPasscode: ${inv.portalPasscode}`,
                                  )
                                }
                                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                              >
                                <i
                                  className={`bi ${copiedId === inv.id ? 'bi-check2' : 'bi-clipboard'}`}
                                  aria-hidden="true"
                                />
                                <span>{copiedId === inv.id ? 'Copied' : 'Copy'}</span>
                              </button>
                              {inv.status === 'issued' && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await revokeCredentialInviteAdmin(inv.id);
                                    await loadAllAdminData();
                                  }}
                                  className="text-xs font-medium text-red-700 hover:underline cursor-pointer"
                                >
                                  Revoke
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Registered Student Roster */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
                    <i className="bi bi-people-fill text-blue-700" aria-hidden="true" />
                    <span>Registered Student Roster ({filteredStudents.length})</span>
                  </h3>
                  <div className="relative min-w-[220px]">
                    <i
                      className="bi bi-search text-slate-400 text-xs absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      placeholder="Search roll ID, name, email..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                    />
                  </div>
                </div>
                {filteredStudents.length === 0 ? (
                  <p className="p-6 text-xs text-slate-500">
                    Students appear automatically once they sign into the Student Portal.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                          <th className="py-3 px-4">Roll ID</th>
                          <th className="py-3 px-4">Student</th>
                          <th className="py-3 px-4">Passcode</th>
                          <th className="py-3 px-4">Grade</th>
                          <th className="py-3 px-4">Account Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 text-sm">
                        {filteredStudents.map((stu) => (
                          <tr key={stu.uid}>
                            <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-900">
                              {stu.rollNumber}
                            </td>
                            <td className="py-3 px-4">
                              <p className="font-semibold text-slate-900">{stu.fullName}</p>
                              <p className="text-xs text-slate-500">{stu.email}</p>
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-slate-600">
                              {stu.portalPasscode}
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-600">{stu.gradeLevel}</td>
                            <td className="py-3 px-4">
                              <select
                                value={stu.status}
                                aria-label={`Status for ${stu.fullName}`}
                                onChange={async (e) => {
                                  await updateStudentStatusAdmin(
                                    stu.uid,
                                    e.target.value as StudentStatus,
                                  );
                                  await loadAllAdminData();
                                }}
                                className="px-2.5 py-1 text-xs border border-slate-200 rounded-md bg-white"
                              >
                                <option value="active">Active</option>
                                <option value="suspended">Suspended</option>
                                <option value="graduated">Graduated</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Teacher Dashboard Invites & Authorized Teachers */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
                      <i className="bi bi-easel2-fill text-emerald-700" aria-hidden="true" />
                      <span>Teacher Dashboard Access &amp; Invite Codes</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Invite A/L &amp; O/L teachers so they can update courses, schedule Zoom &amp;
                      Teams classes, and publish Tutes &amp; videos directly to the Guest Page.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onGoToTeacher}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
                  >
                    <i className="bi bi-easel2" aria-hidden="true" />
                    <span>Open Teacher Dashboard</span>
                  </button>
                </div>

                <form
                  onSubmit={handleIssueTeacherInvite}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end p-4 bg-slate-50 border border-slate-200 rounded-lg"
                >
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Teacher Name
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={100}
                      value={teacherInvName}
                      onChange={(e) => setTeacherInvName(e.target.value)}
                      placeholder="Mr. Kasun Perera"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Teacher Email
                    </label>
                    <input
                      type="email"
                      required
                      maxLength={120}
                      value={teacherInvEmail}
                      onChange={(e) => setTeacherInvEmail(e.target.value)}
                      placeholder="teacher@gmail.com"
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      A/L or O/L Subject
                    </label>
                    <select
                      value={teacherInvSubject}
                      onChange={(e) => setTeacherInvSubject(e.target.value as CourseSubject)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                    >
                      {COURSE_SUBJECTS.map((subj) => (
                        <option key={subj} value={subj}>
                          {subj}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Teacher Code
                    </label>
                    <input
                      type="text"
                      required
                      value={teacherInvCode}
                      onChange={(e) => setTeacherInvCode(e.target.value.toUpperCase())}
                      className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={issuingTeacherInvite}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 rounded-lg cursor-pointer"
                  >
                    <i className="bi bi-person-plus" aria-hidden="true" />
                    <span>{issuingTeacherInvite ? 'Issuing...' : 'Invite Teacher'}</span>
                  </button>
                </form>

                {teacherInvites.length > 0 && (
                  <div className="overflow-x-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                          <th className="py-2.5 px-4">Invite Code</th>
                          <th className="py-2.5 px-4">Teacher</th>
                          <th className="py-2.5 px-4">Subject</th>
                          <th className="py-2.5 px-4">Status</th>
                          <th className="py-2.5 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 text-xs">
                        {teacherInvites.map((ti) => (
                          <tr key={ti.id}>
                            <td className="py-2.5 px-4 font-mono font-semibold text-slate-900">
                              {ti.inviteCode}
                            </td>
                            <td className="py-2.5 px-4">
                              <p className="font-semibold text-slate-900">{ti.teacherName}</p>
                              <p className="text-slate-500">{ti.teacherEmail}</p>
                            </td>
                            <td className="py-2.5 px-4 text-slate-700">{ti.subject}</td>
                            <td className="py-2.5 px-4 capitalize text-slate-700">{ti.status}</td>
                            <td className="py-2.5 px-4 text-right whitespace-nowrap space-x-3">
                              <button
                                type="button"
                                onClick={() =>
                                  copyCredentials(
                                    `ti-${ti.id}`,
                                    `TutionFirst Teacher Dashboard\nEmail: ${ti.teacherEmail}\nTeacher Code: ${ti.inviteCode}\nSubject: ${ti.subject}`,
                                  )
                                }
                                className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline cursor-pointer"
                              >
                                <i
                                  className={`bi ${copiedId === `ti-${ti.id}` ? 'bi-check2' : 'bi-clipboard'}`}
                                  aria-hidden="true"
                                />
                                <span>{copiedId === `ti-${ti.id}` ? 'Copied' : 'Copy'}</span>
                              </button>
                              {ti.status === 'issued' && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await revokeTeacherInviteAdmin(ti.id);
                                    await loadAllAdminData();
                                  }}
                                  className="font-medium text-red-700 hover:underline cursor-pointer"
                                >
                                  Revoke
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {teachers.length > 0 && (
                  <div className="divide-y divide-slate-200 border-t border-slate-200 pt-2">
                    <p className="text-xs font-semibold text-slate-700 pb-2">
                      Active Teacher Accounts ({teachers.length})
                    </p>
                    {teachers.map((t) => (
                      <div
                        key={t.uid}
                        className="py-2.5 flex flex-wrap items-center justify-between gap-4 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-slate-900">
                            {t.fullName} · {t.subject}
                          </p>
                          <p className="text-slate-500">
                            {t.email}
                            {t.qualifications ? ` · ${t.qualifications}` : ''}
                          </p>
                        </div>
                        <select
                          value={t.status}
                          aria-label={`Teacher status for ${t.fullName}`}
                          onChange={async (e) => {
                            await updateTeacherStatusAdmin(t.uid, e.target.value as TeacherStatus);
                            await loadAllAdminData();
                          }}
                          className="px-2.5 py-1 text-xs border border-slate-200 rounded-md bg-white"
                        >
                          <option value="active">Active</option>
                          <option value="inactive">Inactive</option>
                        </select>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Admin Portal Authorized Accounts */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
                    <i className="bi bi-shield-lock-fill text-blue-700" aria-hidden="true" />
                    <span>Admin Portal Authorized Credentials</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Primary Institute Administrator (bootstrapped):{' '}
                    <span className="font-mono text-slate-800">{BOOTSTRAPPED_ADMIN_EMAIL}</span>
                  </p>
                </div>

                <form onSubmit={handleAddAdmin} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input
                    type="text"
                    required
                    value={newAdminUid}
                    onChange={(e) => setNewAdminUid(e.target.value)}
                    placeholder="Firebase User UID"
                    className="px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg"
                  />
                  <input
                    type="email"
                    required
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    placeholder="Admin Email"
                    className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                  <input
                    type="text"
                    required
                    value={newAdminName}
                    onChange={(e) => setNewAdminName(e.target.value)}
                    placeholder="Full Name"
                    className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
                  >
                    <i className="bi bi-shield-plus" aria-hidden="true" />
                    <span>Authorize Admin</span>
                  </button>
                </form>

                {admins.length > 0 && (
                  <div className="divide-y divide-slate-200 border-t border-slate-200">
                    {admins.map((adm) => (
                      <div
                        key={adm.id}
                        className="py-3 flex items-center justify-between gap-4 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-slate-900">
                            {adm.fullName} · {adm.designation}
                          </p>
                          <p className="font-mono text-slate-500">
                            {adm.email} ({adm.uid})
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await removeAdminRole(adm.uid);
                            await loadAllAdminData();
                          }}
                          className="text-red-700 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: FEE LEDGER & INVOICING */}
          {activeTab === 'fees' && (
            <div className="space-y-6">
              <form
                onSubmit={handleIssueInvoice}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                  <i className="bi bi-receipt-cutoff text-blue-700" aria-hidden="true" />
                  <span>Issue Monthly Tuition Invoice</span>
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Student</label>
                    <select
                      value={feeStudentId}
                      onChange={(e) => setFeeStudentId(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                    >
                      {students.length === 0 && (
                        <option value="">No registered students yet</option>
                      )}
                      {students.map((s) => (
                        <option key={s.uid} value={s.uid}>
                          {s.fullName} ({s.rollNumber})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Course</label>
                    <select
                      value={feeCourseId}
                      onChange={(e) => {
                        setFeeCourseId(e.target.value);
                        const match = courses.find((c) => c.id === e.target.value);
                        if (match) setFeeAmount(String(match.monthlyFee));
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                    >
                      {courses.length === 0 && <option value="">No courses available</option>}
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.code} · {c.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Billing Month &amp; Amount (Rs.)
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        required
                        value={feeMonth}
                        onChange={(e) => setFeeMonth(e.target.value)}
                        className="px-2.5 py-2 text-xs border border-slate-200 rounded-lg"
                      />
                      <input
                        type="number"
                        min={1}
                        required
                        value={feeAmount}
                        onChange={(e) => setFeeAmount(e.target.value)}
                        className="px-2.5 py-2 text-xs font-mono border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={students.length === 0 || courses.length === 0}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg cursor-pointer"
                  >
                    <i className="bi bi-plus-circle" aria-hidden="true" />
                    <span>Issue Invoice</span>
                  </button>
                </div>
              </form>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-display text-sm font-bold text-slate-900">
                    Institute Fee Ledger ({filteredPayments.length})
                  </h3>
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="relative min-w-[200px]">
                      <i
                        className="bi bi-search text-slate-400 text-xs absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        type="search"
                        value={feeSearch}
                        onChange={(e) => setFeeSearch(e.target.value)}
                        placeholder="Search receipt or student..."
                        className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                      />
                    </div>
                    <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                      {(['all', 'pending', 'paid', 'overdue', 'refunded'] as const).map((status) => (
                        <button
                          key={status}
                          type="button"
                          onClick={() => setFeeFilter(status)}
                          className={`px-2.5 py-1 text-xs font-semibold rounded-md capitalize cursor-pointer ${
                            feeFilter === status
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {filteredPayments.length === 0 ? (
                  <p className="p-8 text-xs text-slate-500 text-center">
                    No fee records match this filter.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                          <th className="py-3 px-4">Receipt</th>
                          <th className="py-3 px-4">Student &amp; Course</th>
                          <th className="py-3 px-4">Month</th>
                          <th className="py-3 px-4 text-right">Amount</th>
                          <th className="py-3 px-4">Method</th>
                          <th className="py-3 px-4">Status Control</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 text-sm">
                        {filteredPayments.map((pay) => (
                          <tr key={pay.id}>
                            <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                              {pay.receiptNumber}
                            </td>
                            <td className="py-3 px-4">
                              <p className="font-semibold text-slate-900">{pay.studentName}</p>
                              <p className="text-xs text-slate-500">{pay.courseTitle}</p>
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                              {pay.billingMonth}
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                              {formatLkr(pay.amount)}
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                              {pay.paymentMethod}
                              {pay.cardLast4 ? ` ••${pay.cardLast4}` : ''}
                            </td>
                            <td className="py-3 px-4">
                              <select
                                value={pay.status}
                                aria-label={`Payment status for ${pay.receiptNumber}`}
                                onChange={async (e) => {
                                  await updatePaymentStatusAdmin(
                                    pay.id,
                                    e.target.value as PaymentStatus,
                                  );
                                  await loadAllAdminData();
                                }}
                                className="px-2.5 py-1 text-xs border border-slate-200 rounded-md bg-white"
                              >
                                <option value="pending">Pending</option>
                                <option value="paid">Paid</option>
                                <option value="overdue">Overdue</option>
                                <option value="refunded">Refunded</option>
                              </select>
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

          {/* TAB 5: NOTICES & ADMISSIONS */}
          {activeTab === 'notices' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-6 space-y-6">
                <form
                  onSubmit={handlePublishAnnouncement}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                    <i className="bi bi-megaphone-fill text-blue-700" aria-hidden="true" />
                    <span>Publish Official Notice</span>
                  </h2>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Title</label>
                    <input
                      type="text"
                      required
                      minLength={3}
                      maxLength={140}
                      value={annTitle}
                      onChange={(e) => setAnnTitle(e.target.value)}
                      placeholder="e.g., Mid-Term Mathematics Clinic Schedule"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Category
                      </label>
                      <select
                        value={annCategory}
                        onChange={(e) => setAnnCategory(e.target.value as AnnouncementCategory)}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                      >
                        {ANNOUNCEMENT_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Audience
                      </label>
                      <select
                        value={annAudience}
                        onChange={(e) => setAnnAudience(e.target.value as AnnouncementAudience)}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                      >
                        <option value="all">Official Guest Page &amp; Students</option>
                        <option value="students">Student Portal Only</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Notice Body
                    </label>
                    <textarea
                      rows={3}
                      required
                      minLength={10}
                      maxLength={800}
                      value={annBody}
                      onChange={(e) => setAnnBody(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                  >
                    <i className="bi bi-send-fill text-xs" aria-hidden="true" />
                    <span>Publish Notice</span>
                  </button>
                </form>

                <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
                  {announcements.map((ann) => (
                    <div key={ann.id} className="p-5 flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs text-slate-500 mb-1">
                          <span className="font-semibold text-blue-700">{ann.category}</span> ·{' '}
                          {ann.audience === 'all' ? 'Public' : 'Students Only'}
                        </p>
                        <p className="text-sm font-bold text-slate-900">{ann.title}</p>
                        <p className="text-xs text-slate-600 mt-1">{ann.body}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteAnnouncementAdmin(ann.id);
                          await Promise.all([loadAllAdminData(), onCoursesMutated()]);
                        }}
                        className="p-1.5 text-slate-400 hover:text-red-700 cursor-pointer"
                        aria-label="Delete announcement"
                      >
                        <i className="bi bi-trash3 text-sm" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Admissions Inquiry Queue */}
              <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden h-fit">
                <div className="px-6 py-4 border-b border-slate-200">
                  <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                    <i className="bi bi-envelope-paper-fill text-blue-700" aria-hidden="true" />
                    <span>Admissions Inquiry Queue ({inquiries.length})</span>
                  </h2>
                </div>
                {inquiries.length === 0 ? (
                  <p className="p-6 text-xs text-slate-500">
                    No admissions inquiries submitted yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {inquiries.map((inq) => (
                      <div key={inq.id} className="p-5 space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-bold text-slate-900">{inq.fullName}</p>
                            <p className="text-xs text-slate-500">
                              {inq.email} · {inq.phone} · {inq.interestedSubject}
                            </p>
                          </div>
                          <select
                            value={inq.status}
                            aria-label={`Inquiry status for ${inq.fullName}`}
                            onChange={async (e) => {
                              await updateInquiryStatusAdmin(
                                inq.id,
                                e.target.value as AdmissionInquiry['status'],
                              );
                              await loadAllAdminData();
                            }}
                            className="px-2.5 py-1 text-xs border border-slate-200 rounded-md bg-white"
                          >
                            <option value="new">New</option>
                            <option value="contacted">Contacted</option>
                            <option value="enrolled">Enrolled</option>
                          </select>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">{inq.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 6: DAILY ATTENDANCE */}
          {activeTab === 'attendance' && (
            <AdminAttendanceTab
              adminName={user.displayName || user.email || 'TutionFirst Admin'}
              courses={courses}
              students={students}
              enrollments={enrollments}
              attendanceRecords={attendanceRecords}
              onRefresh={loadAllAdminData}
              onFeedback={setFeedback}
            />
          )}
        </main>
      </div>
    </div>
  );
}
