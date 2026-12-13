import React, { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CAMPUS_HIGHLIGHTS,
  DEFAULT_ANNOUNCEMENTS,
  DEFAULT_CATALOG_COURSES,
  FACULTY_PROFILES,
  formatLkr,
  getSubjectIcon,
  getSubjectSyllabus,
  STUDENT_TESTIMONIALS,
  SUBJECT_OUTCOMES_DATA,
  WEEKLY_TIMETABLE_SLOTS,
} from '../data/catalogDefaults';
import { submitAdmissionInquiry } from '../lib/instituteService';
import type {
  Announcement,
  Course,
  CourseMode,
  CourseSubject,
  PortalLoginTarget,
} from '../types/institute';
import { COURSE_MODES, COURSE_SUBJECTS } from '../types/institute';
import { ResilientImage } from './ResilientImage';

interface GuestWebsiteProps {
  user: User | null;
  isAdmin: boolean;
  courses: Course[];
  announcements: Announcement[];
  coursesLoading: boolean;
  onOpenLogin: (target: PortalLoginTarget, preselectedCourseId?: string) => void;
  onOpenStudentPortal: (preselectedCourseId?: string) => void;
  onOpenAdminPortal: () => void;
  onQuickGoogleSignIn: () => Promise<User | null>;
}

export function GuestWebsite({
  user,
  isAdmin,
  courses,
  announcements,
  coursesLoading,
  onOpenLogin,
  onOpenStudentPortal,
  onOpenAdminPortal,
  onQuickGoogleSignIn,
}: GuestWebsiteProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('overview');

  const [selectedSubject, setSelectedSubject] = useState<'All' | CourseSubject>('All');
  const [selectedMode, setSelectedMode] = useState<'All' | CourseMode>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCourseModal, setSelectedCourseModal] = useState<Course | null>(null);
  const [selectedDay, setSelectedDay] = useState(WEEKLY_TIMETABLE_SLOTS[0].day);

  // Inquiry form state
  const [fullName, setFullName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState('');
  const [interestedSubject, setInterestedSubject] = useState<string>('Combined Maths');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [inquiryFeedback, setInquiryFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const displayedCourses: Course[] = useMemo(() => {
    if (courses.length > 0) return courses;
    return DEFAULT_CATALOG_COURSES.map((c) => ({ ...c, createdAt: null, updatedAt: null }));
  }, [courses]);

  const displayedAnnouncements = useMemo(() => {
    if (announcements.length > 0) return announcements;
    return DEFAULT_ANNOUNCEMENTS.map((a) => ({ ...a, createdAt: null, updatedAt: null }));
  }, [announcements]);

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return displayedCourses.filter((course) => {
      if (selectedSubject !== 'All' && course.subject !== selectedSubject) return false;
      if (selectedMode !== 'All' && course.mode !== selectedMode) return false;
      if (!q) return true;
      return (
        course.title.toLowerCase().includes(q) ||
        course.code.toLowerCase().includes(q) ||
        course.instructorName.toLowerCase().includes(q) ||
        course.subject.toLowerCase().includes(q)
      );
    });
  }, [displayedCourses, selectedSubject, selectedMode, searchQuery]);

  const activeDaySlot = useMemo(
    () =>
      WEEKLY_TIMETABLE_SLOTS.find((slot) => slot.day === selectedDay) ?? WEEKLY_TIMETABLE_SLOTS[0],
    [selectedDay],
  );

  const topNavItems: { id: string; label: string; icon: string; href: string }[] = [
    { id: 'overview', label: 'Overview', icon: 'bi-house-door', href: '#overview' },
    { id: 'courses', label: 'A/L & O/L Classes', icon: 'bi-journal-bookmark', href: '#courses' },
    { id: 'timetable', label: 'Timetable', icon: 'bi-calendar3-week', href: '#timetable' },
    { id: 'results', label: 'Results', icon: 'bi-trophy', href: '#results' },
    { id: 'faculty', label: 'Teachers', icon: 'bi-person-workspace', href: '#faculty' },
    { id: 'campus', label: 'Campus', icon: 'bi-buildings', href: '#campus' },
    { id: 'admissions', label: 'Admissions', icon: 'bi-envelope-paper', href: '#admissions' },
  ];

  const handleEnrollClick = (courseId: string) => {
    setSelectedCourseModal(null);
    if (user) {
      onOpenStudentPortal(courseId);
    } else {
      onOpenLogin('student', courseId);
    }
  };

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInquiryFeedback(null);

    if (fullName.trim().length < 2) {
      setInquiryFeedback({ type: 'error', text: 'Please enter your full name.' });
      return;
    }
    if (!email.includes('@') || email.trim().length < 5) {
      setInquiryFeedback({ type: 'error', text: 'Please enter a valid email address.' });
      return;
    }
    if (phone.trim().length < 5) {
      setInquiryFeedback({ type: 'error', text: 'Please enter a contact phone number.' });
      return;
    }
    if (message.trim().length < 5) {
      setInquiryFeedback({
        type: 'error',
        text: 'Please share your grade level or study goals in the message.',
      });
      return;
    }

    setSubmitting(true);
    try {
      let activeUser = user;
      if (!activeUser) {
        activeUser = await onQuickGoogleSignIn();
        if (!activeUser) {
          setInquiryFeedback({
            type: 'error',
            text: 'Sign-in was cancelled. Sign in with Google to verify and submit your inquiry.',
          });
          setSubmitting(false);
          return;
        }
      }

      await submitAdmissionInquiry({
        submitterUid: activeUser.uid,
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        interestedSubject,
        message: message.trim(),
      });

      setInquiryFeedback({
        type: 'success',
        text: 'Your admission inquiry has been logged with the TutionFirst Admissions Desk. A counselor will respond within one business day.',
      });
      setMessage('');
      setPhone('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to submit inquiry right now.';
      setInquiryFeedback({ type: 'error', text: msg });
    } finally {
      setSubmitting(false);
    }
  };

  const modalSyllabus = selectedCourseModal
    ? getSubjectSyllabus(selectedCourseModal.subject)
    : null;

  return (
    <div className="min-h-screen bg-[#F6F8FB] text-slate-900 flex flex-col">
      {/* Top Navigation Bar (Guest Website Only) */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Brand */}
          <button
            type="button"
            onClick={() => {
              setActiveSection('overview');
              setMobileMenuOpen(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 text-left shrink-0 cursor-pointer"
          >
            <span className="w-8 h-8 rounded-lg bg-blue-700 text-white flex items-center justify-center shrink-0">
              <i className="bi bi-mortarboard-fill text-base" aria-hidden="true" />
            </span>
            <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
              TutionFirst
            </span>
          </button>

          {/* Horizontal Section Menu Items */}
          <nav
            aria-label="Primary website navigation"
            className="hidden lg:flex items-center gap-1"
          >
            {topNavItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={() => setActiveSection(item.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <i
                    className={`bi ${item.icon} text-[13px] ${
                      isActive ? 'text-blue-700' : 'text-slate-400'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </a>
              );
            })}
          </nav>

          {/* Right Portal Actions + Mobile Menu Button */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => (isAdmin ? onOpenAdminPortal() : onOpenLogin('admin'))}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <i className="bi bi-shield-lock text-blue-700" aria-hidden="true" />
              <span>Admin</span>
            </button>
            <button
              type="button"
              onClick={() => (user ? onOpenStudentPortal() : onOpenLogin('student'))}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <i className="bi bi-person-badge" aria-hidden="true" />
              <span>{user ? 'Student Portal' : 'Portal Login'}</span>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              <i
                className={`bi ${mobileMenuOpen ? 'bi-x-lg' : 'bi-list'} text-lg`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        {/* Mobile Top Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
            <nav aria-label="Mobile website navigation" className="grid grid-cols-2 gap-1.5">
              {topNavItems.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <a
                    key={item.id}
                    href={item.href}
                    onClick={() => {
                      setActiveSection(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex items-center gap-2 px-3 py-2.5 text-xs font-medium rounded-lg ${
                      isActive
                        ? 'bg-blue-50 text-blue-700 font-semibold'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <i className={`bi ${item.icon} text-sm`} aria-hidden="true" />
                    <span>{item.label}</span>
                  </a>
                );
              })}
            </nav>
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (user) onOpenStudentPortal();
                  else onOpenLogin('student');
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
              >
                <i className="bi bi-person-badge" aria-hidden="true" />
                <span>{user ? 'Open Student Portal' : 'Student Portal Login'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (isAdmin) onOpenAdminPortal();
                  else onOpenLogin('admin');
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                <i className="bi bi-shield-lock" aria-hidden="true" />
                <span>{isAdmin ? 'Open Admin Portal' : 'Admin Portal Login'}</span>
              </button>
            </div>
          </div>
        )}
      </header>

        <main id="overview" className="flex-1">
          {/* Hero Section with Deep Architectural Canvas */}
          <section className="bg-[#0B162C] text-white bg-academic-grid border-b border-slate-800">
            <div className="max-w-6xl mx-auto px-6 py-12 lg:py-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
                <div className="lg:col-span-6 flex flex-col justify-between py-1">
                  <div>
                    <p className="inline-flex items-center gap-2 text-xs font-semibold text-amber-300 mb-4">
                      <i className="bi bi-award-fill text-sm" aria-hidden="true" />
                      <span>TutionFirst Sri Lanka · 2026 / 2027 G.C.E. A/L &amp; O/L Admissions</span>
                    </p>
                    <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.1] text-balance mb-5">
                      G.C.E. A/L &amp; O/L tuition built for Island Ranks and 9 As.
                    </h1>
                    <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl mb-8">
                      Structured NIE-syllabus theory classes, weekly timed Paper Classes, and past
                      paper discussions across Combined Maths, Physics, Chemistry, Biology, ICT,
                      Accounting, and O/L subjects—with hall &amp; live Zoom access and online fee
                      cards.
                    </p>
                  </div>

                  <div className="space-y-6">
                    <div className="flex flex-wrap items-center gap-3">
                      <a
                        href="#courses"
                        onClick={() => setActiveSection('courses')}
                        className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
                      >
                        <i className="bi bi-journal-bookmark-fill text-sm" aria-hidden="true" />
                        <span>Explore A/L &amp; O/L Classes</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => (user ? onOpenStudentPortal() : onOpenLogin('student'))}
                        className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <i className="bi bi-person-badge text-sm" aria-hidden="true" />
                        <span>Student Portal</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => (isAdmin ? onOpenAdminPortal() : onOpenLogin('admin'))}
                        className="inline-flex items-center gap-1.5 px-3 py-3 text-sm font-medium text-blue-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <i className="bi bi-shield-lock text-sm" aria-hidden="true" />
                        <span>Admin Portal</span>
                      </button>
                    </div>

                    <div className="pt-5 border-t border-slate-800 grid grid-cols-3 gap-4 text-xs text-slate-300">
                      <div className="flex items-center gap-2">
                        <i className="bi bi-check2-circle text-emerald-400 text-sm shrink-0" aria-hidden="true" />
                        <span>G.C.E. A/L &amp; O/L</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <i className="bi bi-laptop text-blue-400 text-sm shrink-0" aria-hidden="true" />
                        <span>Hall &amp; Live Zoom</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <i className="bi bi-receipt-cutoff text-amber-300 text-sm shrink-0" aria-hidden="true" />
                        <span>Online Fee Receipts</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-6">
                  <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] rounded-xl overflow-hidden border border-slate-700 bg-slate-900">
                    <ResilientImage
                      imageKey="campus"
                      title="TutionFirst Nugegoda Main Hall"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent p-6">
                      <p className="text-xs font-medium text-amber-300 mb-1">
                        Nugegoda Main Hall · Colombo &amp; Islandwide Online
                      </p>
                      <p className="text-sm font-semibold text-white">
                        Focused A/L &amp; O/L group classes with weekly marking-scheme paper clinics
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Full-Width 4-Column Quantitative Proof Strip */}
              <div className="mt-10 pt-8 border-t border-slate-800 grid grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="flex items-start gap-3">
                  <i className="bi bi-trophy-fill text-amber-400 text-xl mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-mono text-2xl font-bold text-white tabular-nums">94.2%</p>
                    <p className="text-xs text-slate-300 mt-0.5">
                      A &amp; B pass rate across 2025 G.C.E. A/L &amp; O/L batches
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <i className="bi bi-people-fill text-blue-400 text-xl mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-mono text-2xl font-bold text-white tabular-nums">2,150+</p>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Active A/L &amp; O/L students across hall &amp; islandwide Zoom
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <i className="bi bi-person-lines-fill text-emerald-400 text-xl mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-mono text-2xl font-bold text-white tabular-nums">205+</p>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Engineering &amp; Medical Faculty selections last year
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <i className="bi bi-patch-check-fill text-blue-300 text-xl mt-0.5 shrink-0" aria-hidden="true" />
                  <div>
                    <p className="font-mono text-2xl font-bold text-white tabular-nums">100%</p>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Verified digital fee receipts &amp; daily attendance logs
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 01. Course Listings Section */}
          <section id="courses" className="max-w-6xl mx-auto px-6 py-16">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
              <div>
                <p className="text-xs font-semibold text-blue-700 mb-2 flex items-center gap-1.5">
                  <i className="bi bi-journal-bookmark-fill" aria-hidden="true" />
                  <span>01. Sri Lanka G.C.E. A/L &amp; O/L Class Catalog</span>
                </p>
                <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 text-balance">
                  A/L &amp; O/L subject classes, NIE syllabi &amp; monthly fees
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative min-w-[230px]">
                  <i
                    className="bi bi-search text-slate-400 text-xs absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search A/L, O/L subject or teacher..."
                    aria-label="Search courses"
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-700"
                  />
                </div>

                <select
                  value={selectedMode}
                  onChange={(e) => setSelectedMode(e.target.value as 'All' | CourseMode)}
                  aria-label="Filter by delivery mode"
                  className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-blue-700"
                >
                  <option value="All">All Modes</option>
                  {COURSE_MODES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Subject Filter Bar */}
            <div className="flex items-center gap-1.5 p-1 bg-slate-200/80 rounded-lg overflow-x-auto mb-8 w-fit max-w-full">
              {(['All', ...COURSE_SUBJECTS] as const).map((subject) => {
                const active = selectedSubject === subject;
                return (
                  <button
                    key={subject}
                    type="button"
                    onClick={() => setSelectedSubject(subject)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {subject !== 'All' && (
                      <i className={`bi ${getSubjectIcon(subject)} text-xs`} aria-hidden="true" />
                    )}
                    <span>{subject === 'All' ? 'All Subjects' : subject}</span>
                  </button>
                );
              })}
            </div>

            {coursesLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="bg-white border border-slate-200 rounded-xl overflow-hidden animate-pulse"
                  >
                    <div className="aspect-[4/3] bg-slate-200" />
                    <div className="p-6 space-y-3">
                      <div className="h-3 w-32 bg-slate-200 rounded" />
                      <div className="h-5 w-4/5 bg-slate-200 rounded" />
                      <div className="h-12 w-full bg-slate-100 rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredCourses.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
                <i className="bi bi-funnel text-3xl text-slate-300 mb-3 block" aria-hidden="true" />
                <p className="text-base font-semibold text-slate-900 mb-1">
                  No classes match your current filter
                </p>
                <p className="text-sm text-slate-600 mb-5">
                  Reset the filters to browse all active G.C.E. A/L &amp; O/L classes.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSubject('All');
                    setSelectedMode('All');
                    setSearchQuery('');
                  }}
                  className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredCourses.map((course) => {
                  const seatsOpen = Math.max(0, course.seatsTotal - course.seatsEnrolled);
                  const fillPercent = Math.min(
                    100,
                    Math.round((course.seatsEnrolled / Math.max(1, course.seatsTotal)) * 100),
                  );
                  const syllabus = getSubjectSyllabus(course.subject);
                  return (
                    <article
                      key={course.id}
                      className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between transition-all duration-200 hover:border-blue-300 hover:shadow-md"
                    >
                      <div>
                        <div className="aspect-[4/3] overflow-hidden bg-slate-100 border-b border-slate-200">
                          <ResilientImage
                            imageKey={course.imageKey}
                            title={course.title}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        <div className="p-6">
                          {/* Clean unboxed metadata */}
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mb-2">
                            <i
                              className={`bi ${getSubjectIcon(course.subject)} text-blue-700`}
                              aria-hidden="true"
                            />
                            <span className="font-mono font-semibold text-slate-800">
                              {course.code}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{course.gradeLevel}</span>
                            <span aria-hidden="true">·</span>
                            <span>{course.mode}</span>
                          </div>

                          <h3 className="font-display text-lg font-bold text-slate-900 leading-snug mb-2">
                            {course.title}
                          </h3>

                          <p className="text-sm text-slate-600 leading-relaxed mb-5">
                            {course.summary}
                          </p>

                          <dl className="space-y-2 text-xs text-slate-600 pt-4 border-t border-slate-100">
                            <div className="flex items-center justify-between gap-3">
                              <dt className="text-slate-500 flex items-center gap-1.5">
                                <i className="bi bi-person-workspace text-slate-400" aria-hidden="true" />
                                <span>Teacher</span>
                              </dt>
                              <dd className="font-medium text-slate-900 text-right">
                                {course.instructorName}
                              </dd>
                            </div>
                            <div className="flex items-center justify-between gap-3">
                              <dt className="text-slate-500 flex items-center gap-1.5">
                                <i className="bi bi-clock text-slate-400" aria-hidden="true" />
                                <span>Schedule</span>
                              </dt>
                              <dd className="font-mono text-slate-800 text-right">
                                {course.schedule}
                              </dd>
                            </div>
                            <div className="flex items-center justify-between gap-3">
                              <dt className="text-slate-500 flex items-center gap-1.5">
                                <i className="bi bi-hourglass-split text-slate-400" aria-hidden="true" />
                                <span>Weekly Load</span>
                              </dt>
                              <dd className="text-slate-800 text-right">{syllabus.weeklyHours}</dd>
                            </div>
                          </dl>

                          {/* Subtle Seat Capacity Bar */}
                          <div className="mt-4 pt-3 border-t border-slate-100">
                            <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5 tabular-nums">
                              <span>
                                {seatsOpen > 0
                                  ? `${seatsOpen} of ${course.seatsTotal} seats remaining`
                                  : 'Class full (Waitlist)'}
                              </span>
                              <span className="font-mono font-medium text-slate-700">
                                {fillPercent}% filled
                              </span>
                            </div>
                            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  fillPercent >= 85 ? 'bg-amber-600' : 'bg-blue-700'
                                }`}
                                style={{ width: `${fillPercent}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                            {formatLkr(course.monthlyFee)}
                            <span className="font-sans text-xs font-normal text-slate-500">
                              {' '}
                              / month
                            </span>
                          </p>
                          <button
                            type="button"
                            onClick={() => setSelectedCourseModal(course)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline mt-0.5 cursor-pointer"
                          >
                            <i className="bi bi-file-earmark-text" aria-hidden="true" />
                            <span>View Syllabus</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleEnrollClick(course.id)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <i className="bi bi-check2-square" aria-hidden="true" />
                          <span>Enroll &amp; Pay</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* 02. Interactive Weekly Timetable */}
          <section id="timetable" className="bg-white border-y border-slate-200">
            <div className="max-w-6xl mx-auto px-6 py-16">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
                <div>
                  <p className="text-xs font-semibold text-blue-700 mb-2 flex items-center gap-1.5">
                    <i className="bi bi-calendar3-week-fill" aria-hidden="true" />
                    <span>02. Live Campus &amp; Online Timetable</span>
                  </p>
                  <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 text-balance">
                    Weekly lecture, lab studio &amp; clinic schedule
                  </h2>
                </div>

                {/* Day Selector Segmented Control */}
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto w-fit max-w-full">
                  {WEEKLY_TIMETABLE_SLOTS.map((slot) => (
                    <button
                      key={slot.day}
                      type="button"
                      onClick={() => setSelectedDay(slot.day)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selectedDay === slot.day
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {slot.short}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-200">
                <div className="px-6 py-3.5 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
                  <span className="font-semibold text-slate-800">
                    {activeDaySlot.day} Schedule ({activeDaySlot.sessions.length} sessions)
                  </span>
                  <span>All times Sri Lanka Standard Time (SLST · GMT+5:30)</span>
                </div>
                {activeDaySlot.sessions.map((sess) => (
                  <div
                    key={`${activeDaySlot.day}-${sess.code}-${sess.time}`}
                    className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                        <i className={`bi ${getSubjectIcon(sess.subject)} text-lg`} aria-hidden="true" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-0.5">
                          <span className="font-mono font-semibold text-slate-800">{sess.code}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-blue-700 font-medium">{sess.time}</span>
                        </div>
                        <h3 className="font-display text-sm font-bold text-slate-900">
                          {sess.title}
                        </h3>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {sess.instructor} · {sess.location}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => (user ? onOpenStudentPortal() : onOpenLogin('student'))}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
                    >
                      <span>Reserve Seat</span>
                      <i className="bi bi-arrow-right" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* 03. Academic Results, Distinction Rates & Official Notices */}
          <section id="results" className="max-w-6xl mx-auto px-6 py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              <div className="lg:col-span-7 space-y-8">
                <div>
                  <p className="text-xs font-semibold text-blue-700 mb-2 flex items-center gap-1.5">
                    <i className="bi bi-trophy-fill" aria-hidden="true" />
                    <span>03. Verified Academic Outcomes</span>
                  </p>
                  <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 text-balance mb-3">
                    Subject distinction benchmarks &amp; alumni placements
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Every enrolled learner completes fortnightly diagnostic scripts benchmarked
                    against official examiner marking schemes.
                  </p>
                </div>

                {/* Subject Pass Rate Visual Bars */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <div className="flex items-center justify-between text-xs text-slate-500 pb-2 border-b border-slate-100">
                    <span className="font-semibold text-slate-800">
                      2025 G.C.E. A/L &amp; O/L A / B Pass Rate by Subject
                    </span>
                    <span className="font-mono">n = 2,150+ candidates</span>
                  </div>
                  {SUBJECT_OUTCOMES_DATA.map((row) => (
                    <div key={row.subject}>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-medium text-slate-800 flex items-center gap-2">
                          <i
                            className={`bi ${getSubjectIcon(row.subject)} text-blue-700`}
                            aria-hidden="true"
                          />
                          <span>{row.subject}</span>
                          <span className="text-slate-400 hidden sm:inline">· {row.topBoard}</span>
                        </span>
                        <span className="font-mono font-semibold text-slate-900 tabular-nums">
                          {row.distinctionRate}% ({row.cohortSize} students)
                        </span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-blue-700 rounded-full"
                          style={{ width: `${row.distinctionRate}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Attributable Testimonials */}
                <div className="space-y-6">
                  {STUDENT_TESTIMONIALS.map((item) => (
                    <blockquote
                      key={item.name}
                      className="bg-white border border-slate-200 rounded-xl p-6"
                    >
                      <i
                        className="bi bi-quote text-2xl text-blue-700/40 block mb-2"
                        aria-hidden="true"
                      />
                      <p className="text-sm sm:text-base text-slate-700 leading-relaxed mb-4">
                        {item.quote}
                      </p>
                      <footer className="text-xs pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">{item.name}</span>
                        <span className="text-slate-500">
                          {item.role} · {item.outcome}
                        </span>
                      </footer>
                    </blockquote>
                  ))}
                </div>
              </div>

              {/* Official Institute Notices */}
              <div className="lg:col-span-5">
                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden sticky top-24">
                  <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
                    <h3 className="font-display text-base font-semibold flex items-center gap-2">
                      <i className="bi bi-megaphone-fill text-amber-400 text-sm" aria-hidden="true" />
                      <span>Official Institute Notices</span>
                    </h3>
                    <span className="text-xs text-slate-400">Academic Office</span>
                  </div>

                  <div className="divide-y divide-slate-200 p-6">
                    {displayedAnnouncements.slice(0, 5).map((notice) => (
                      <div key={notice.id} className="py-4 first:pt-0 last:pb-0">
                        <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                          <i className="bi bi-pin-angle-fill text-blue-700" aria-hidden="true" />
                          <span className="font-semibold text-blue-700">{notice.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{notice.publishedBy}</span>
                        </div>
                        <h4 className="font-display text-sm font-bold text-slate-900 mb-1.5">
                          {notice.title}
                        </h4>
                        <p className="text-xs text-slate-600 leading-relaxed">{notice.body}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 04. Teaching Panel & 05. Campus Facilities */}
          <section id="faculty" className="bg-white border-t border-slate-200">
            <div className="max-w-6xl mx-auto px-6 py-16 space-y-16">
              <div>
                <div className="max-w-2xl mb-10">
                  <p className="text-xs font-semibold text-blue-700 mb-2 flex items-center gap-1.5">
                    <i className="bi bi-person-workspace" aria-hidden="true" />
                    <span>04. A/L &amp; O/L Teaching Panel</span>
                  </p>
                  <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 text-balance">
                    Dedicated Sri Lankan tuition teachers with weekly paper clinics
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {FACULTY_PROFILES.map((faculty) => (
                    <div
                      key={faculty.name}
                      className="bg-slate-50/60 border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-3 mb-3">
                          <span className="text-xs font-semibold text-blue-700 flex items-center gap-1.5">
                            <i className={`bi ${faculty.icon}`} aria-hidden="true" />
                            <span>{faculty.department}</span>
                          </span>
                        </div>
                        <h3 className="font-display text-lg font-bold text-slate-900 mb-1.5">
                          {faculty.name}
                        </h3>
                        <p className="text-sm text-slate-600 mb-3">{faculty.credentials}</p>
                        <p className="font-mono text-xs text-emerald-700 font-semibold mb-4">
                          {faculty.metric}
                        </p>
                      </div>
                      <p className="text-xs text-slate-500 pt-3 border-t border-slate-200 flex items-center gap-2">
                        <i className="bi bi-clock-history text-slate-400" aria-hidden="true" />
                        <span>Q&amp;A Hours: {faculty.officeHours}</span>
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Campus Facilities */}
              <div id="campus" className="pt-8 border-t border-slate-200">
                <div className="max-w-2xl mb-8">
                  <p className="text-xs font-semibold text-blue-700 mb-2 flex items-center gap-1.5">
                    <i className="bi bi-buildings-fill" aria-hidden="true" />
                    <span>05. Campus &amp; Digital Infrastructure</span>
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
                    Purpose-built learning spaces paired with unified online portals
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {CAMPUS_HIGHLIGHTS.map((item) => (
                    <div
                      key={item.title}
                      className="bg-white border border-slate-200 rounded-xl p-5"
                    >
                      <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center mb-4">
                        <i className={`bi ${item.icon} text-lg`} aria-hidden="true" />
                      </div>
                      <h3 className="font-display text-sm font-bold text-slate-900 mb-1.5">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{item.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* 06. Admissions Inquiry & Portal Access Directory */}
          <section id="admissions" className="bg-[#0B162C] text-white border-t border-slate-800">
            <div className="max-w-6xl mx-auto px-6 py-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                {/* Admissions Counseling Form */}
                <div className="lg:col-span-7">
                  <p className="text-xs font-semibold text-amber-300 mb-2 flex items-center gap-1.5">
                    <i className="bi bi-envelope-paper-fill" aria-hidden="true" />
                    <span>06. Admissions &amp; Counseling Desk</span>
                  </p>
                  <h2 className="font-display text-3xl font-bold tracking-tight text-white text-balance mb-3">
                    Request a placement assessment or course consultation
                  </h2>
                  <p className="text-sm text-slate-300 leading-relaxed mb-8 max-w-xl">
                    Verified inquiries are routed immediately to the TutionFirst Admin Admissions
                    Queue with same-day counselor follow-up.
                  </p>

                  <form
                    onSubmit={handleInquirySubmit}
                    className="bg-slate-900/80 border border-slate-700 rounded-xl p-6 sm:p-8 space-y-5"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="inq-name"
                          className="block text-xs font-medium text-slate-200 mb-1.5"
                        >
                          Student or Parent Full Name
                        </label>
                        <input
                          id="inq-name"
                          type="text"
                          required
                          maxLength={100}
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="e.g., Kavindu Silva"
                          className="w-full px-3.5 py-2.5 text-sm bg-slate-950 border border-slate-700 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-400"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="inq-email"
                          className="block text-xs font-medium text-slate-200 mb-1.5"
                        >
                          Email Address
                        </label>
                        <input
                          id="inq-email"
                          type="email"
                          required
                          maxLength={120}
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="name@example.com"
                          className="w-full px-3.5 py-2.5 text-sm bg-slate-950 border border-slate-700 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-400"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="inq-phone"
                          className="block text-xs font-medium text-slate-200 mb-1.5"
                        >
                          Phone / WhatsApp
                        </label>
                        <input
                          id="inq-phone"
                          type="tel"
                          required
                          maxLength={30}
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+94 77 240 1980"
                          className="w-full px-3.5 py-2.5 text-sm bg-slate-950 border border-slate-700 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-400"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="inq-subject"
                          className="block text-xs font-medium text-slate-200 mb-1.5"
                        >
                          Primary A/L or O/L Subject
                        </label>
                        <select
                          id="inq-subject"
                          value={interestedSubject}
                          onChange={(e) => setInterestedSubject(e.target.value)}
                          className="w-full px-3.5 py-2.5 text-sm bg-slate-950 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-blue-400"
                        >
                          {COURSE_SUBJECTS.map((subj) => (
                            <option key={subj} value={subj}>
                              {subj}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="inq-msg"
                        className="block text-xs font-medium text-slate-200 mb-1.5"
                      >
                        Exam Year (A/L or O/L) &amp; Preferred Medium
                      </label>
                      <textarea
                        id="inq-msg"
                        rows={3}
                        required
                        maxLength={600}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="e.g., 2026 A/L Maths stream or Grade 11 O/L student, English/Sinhala medium, Hall or Zoom..."
                        className="w-full px-3.5 py-2.5 text-sm bg-slate-950 border border-slate-700 rounded-lg text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-400"
                      />
                    </div>

                    {inquiryFeedback && (
                      <div
                        className={`p-3.5 rounded-lg text-xs leading-relaxed flex items-start gap-2.5 ${
                          inquiryFeedback.type === 'success'
                            ? 'bg-emerald-950/80 border border-emerald-700 text-emerald-200'
                            : 'bg-red-950/80 border border-red-700 text-red-200'
                        }`}
                      >
                        <i
                          className={`bi ${
                            inquiryFeedback.type === 'success'
                              ? 'bi-check-circle-fill text-emerald-400'
                              : 'bi-exclamation-triangle-fill text-red-400'
                          } text-sm shrink-0 mt-0.5`}
                          aria-hidden="true"
                        />
                        <span>{inquiryFeedback.text}</span>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                      <p className="text-xs text-slate-400">
                        {user
                          ? `Submitting as verified account ${user.email}`
                          : 'Google verification will open once to confirm your inquiry.'}
                      </p>
                      <button
                        type="submit"
                        disabled={submitting}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-500 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <i className="bi bi-send-fill text-xs" aria-hidden="true" />
                        <span>{submitting ? 'Submitting...' : 'Submit Inquiry'}</span>
                      </button>
                    </div>
                  </form>
                </div>

                {/* Portal Access Cards */}
                <div className="lg:col-span-5 flex flex-col justify-between gap-5">
                  <div className="space-y-5">
                    <div className="border border-slate-700 rounded-xl p-6 bg-slate-900/60">
                      <div className="flex items-center gap-2.5 text-blue-300 mb-2">
                        <i className="bi bi-person-badge-fill text-base" aria-hidden="true" />
                        <span className="text-xs font-semibold">Student Portal Access</span>
                      </div>
                      <h3 className="font-display text-lg font-bold text-white mb-2">
                        Courses, Timetable &amp; Online Fee Payments
                      </h3>
                      <p className="text-xs text-slate-300 leading-relaxed mb-5">
                        Sign in with your verified Google account or Admin-issued Roll Number and
                        Portal Passcode to enroll in courses, access study resources, and pay
                        monthly tuition online.
                      </p>
                      <button
                        type="button"
                        onClick={() => (user ? onOpenStudentPortal() : onOpenLogin('student'))}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-900 bg-white rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        <i className="bi bi-box-arrow-in-right" aria-hidden="true" />
                        <span>Open Student Portal Login</span>
                      </button>
                    </div>

                    <div className="border border-slate-700 rounded-xl p-6 bg-slate-900/60">
                      <div className="flex items-center gap-2.5 text-amber-300 mb-2">
                        <i className="bi bi-shield-lock-fill text-base" aria-hidden="true" />
                        <span className="text-xs font-semibold">Administration Console</span>
                      </div>
                      <h3 className="font-display text-lg font-bold text-white mb-2">
                        TutionFirst Admin Portal
                      </h3>
                      <p className="text-xs text-slate-300 leading-relaxed mb-5">
                        Publish and edit courses, issue student login credentials, generate monthly
                        fee invoices, reconcile payments, and manage admission inquiries.
                      </p>
                      <button
                        type="button"
                        onClick={() => (isAdmin ? onOpenAdminPortal() : onOpenLogin('admin'))}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white border border-slate-600 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <i className="bi bi-key-fill" aria-hidden="true" />
                        <span>Open Admin Portal Login</span>
                      </button>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-800 space-y-2 text-xs text-slate-400">
                    <p className="flex items-center gap-2">
                      <i className="bi bi-geo-alt-fill text-slate-500" aria-hidden="true" />
                      <span>No. 42, High Level Road, Nugegoda, Colombo · Hall &amp; Live Zoom</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <i className="bi bi-clock-fill text-slate-500" aria-hidden="true" />
                      <span>Mon–Sun · 08:00–19:30 · Hotline +94 11 281 4590</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <i className="bi bi-envelope-fill text-slate-500" aria-hidden="true" />
                      <span>admissions@tutionfirst.lk · fees@tutionfirst.lk</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>

        {/* Quiet Footer */}
        <footer className="bg-white border-t border-slate-200">
          <div className="max-w-6xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <div className="flex items-center gap-2.5">
              <i className="bi bi-mortarboard-fill text-blue-700 text-sm" aria-hidden="true" />
              <span className="font-display text-sm font-bold text-slate-900">TutionFirst</span>
              <span aria-hidden="true">·</span>
              <span>Official Institute Web Portal</span>
            </div>
            <div className="flex flex-wrap items-center gap-5">
              <a href="#courses" className="hover:text-slate-900 transition-colors">
                Courses
              </a>
              <a href="#timetable" className="hover:text-slate-900 transition-colors">
                Timetable
              </a>
              <button
                type="button"
                onClick={() => onOpenLogin('student')}
                className="hover:text-slate-900 transition-colors cursor-pointer"
              >
                Student Portal
              </button>
              <button
                type="button"
                onClick={() => onOpenLogin('admin')}
                className="hover:text-slate-900 transition-colors cursor-pointer"
              >
                Admin Portal
              </button>
              <span>© {new Date().getFullYear()} TutionFirst Institute</span>
            </div>
          </div>
        </footer>

      {/* Course Syllabus & Fee Breakdown Modal */}
      {selectedCourseModal && modalSyllabus && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="syllabus-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-5 bg-[#0B162C] text-white flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-mono text-amber-300 mb-1">
                  {selectedCourseModal.code} · {selectedCourseModal.subject} ·{' '}
                  {selectedCourseModal.mode}
                </p>
                <h2 id="syllabus-modal-title" className="font-display text-xl font-bold">
                  {selectedCourseModal.title}
                </h2>
                <p className="text-xs text-slate-300 mt-1">
                  {selectedCourseModal.instructorName} · {selectedCourseModal.gradeLevel}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCourseModal(null)}
                aria-label="Close syllabus"
                className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
              >
                <i className="bi bi-x-lg text-sm" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <p className="text-sm text-slate-700 leading-relaxed">
                {selectedCourseModal.summary}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs">
                <div>
                  <p className="text-slate-500 mb-0.5 flex items-center gap-1.5">
                    <i className="bi bi-clock text-blue-700" aria-hidden="true" />
                    <span>Weekly Schedule</span>
                  </p>
                  <p className="font-mono font-semibold text-slate-900">
                    {selectedCourseModal.schedule}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 mb-0.5 flex items-center gap-1.5">
                    <i className="bi bi-geo-alt text-blue-700" aria-hidden="true" />
                    <span>Room / Hall</span>
                  </p>
                  <p className="font-medium text-slate-900">{modalSyllabus.roomOrHall}</p>
                </div>
                <div>
                  <p className="text-slate-500 mb-0.5 flex items-center gap-1.5">
                    <i className="bi bi-cash-coin text-blue-700" aria-hidden="true" />
                    <span>Monthly Tuition</span>
                  </p>
                  <p className="font-mono font-bold text-slate-900 tabular-nums">
                    {formatLkr(selectedCourseModal.monthlyFee)} / month
                  </p>
                </div>
              </div>

              <div>
                <h3 className="font-display text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <i className="bi bi-list-check text-blue-700" aria-hidden="true" />
                  <span>NIE Syllabus Units Covered</span>
                </h3>
                <ul className="space-y-2 text-xs text-slate-700">
                  {modalSyllabus.modules.map((mod) => (
                    <li key={mod} className="flex items-start gap-2">
                      <i className="bi bi-check2 text-emerald-700 text-sm shrink-0" aria-hidden="true" />
                      <span>{mod}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200 text-xs">
                <div>
                  <p className="font-semibold text-slate-900 mb-1.5">Included Monthly Tutes</p>
                  <ul className="space-y-1.5 text-slate-600">
                    {modalSyllabus.studyMaterials.map((mat) => (
                      <li key={mat} className="flex items-start gap-1.5">
                        <i className="bi bi-file-earmark-pdf text-blue-700 shrink-0" aria-hidden="true" />
                        <span>{mat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-slate-900 mb-1.5">Assessment &amp; Paper Class</p>
                  <p className="text-slate-600 leading-relaxed mb-2">
                    {modalSyllabus.assessmentSplit}
                  </p>
                  <p className="text-slate-500">
                    Weekly Schedule: <strong className="text-slate-800">{modalSyllabus.weeklyHours}</strong>
                  </p>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedCourseModal(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => handleEnrollClick(selectedCourseModal.id)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                >
                  <i className="bi bi-credit-card-2-front" aria-hidden="true" />
                  <span>Enroll &amp; Pay ({formatLkr(selectedCourseModal.monthlyFee)}/mo)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
