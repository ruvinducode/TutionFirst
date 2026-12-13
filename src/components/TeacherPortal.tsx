import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  downloadTuteAsFile,
  extractYouTubeEmbedUrl,
  formatLkr,
  getMaterialTypeIcon,
  getSubjectIcon,
} from '../data/catalogDefaults';
import {
  deleteOnlineClassSession,
  deleteStudyMaterial,
  ensureTeacherProfile,
  fetchAllAnnouncementsSignedIn,
  fetchAllCoursesAdmin,
  fetchAllOnlineClassesSignedIn,
  fetchAllStudyMaterialsSignedIn,
  getTodayIsoDate,
  publishAnnouncementAdmin,
  saveCourseAdmin,
  saveOnlineClassSession,
  saveStudyMaterial,
  seedTeacherStarterResources,
  updateTeacherSelfProfile,
} from '../lib/instituteService';
import type {
  Announcement,
  AnnouncementAudience,
  AnnouncementCategory,
  Course,
  CourseImageKey,
  CourseMode,
  CourseSubject,
  MaterialType,
  OnlineClassSession,
  OnlinePlatform,
  OnlineSessionStatus,
  OnlineSessionType,
  ResourceVisibility,
  StudyMaterial,
  TeacherProfile,
} from '../types/institute';
import {
  ANNOUNCEMENT_CATEGORIES,
  COURSE_MODES,
  COURSE_SUBJECTS,
  MATERIAL_TYPES,
  ONLINE_PLATFORMS,
  ONLINE_SESSION_TYPES,
} from '../types/institute';
import { LeftSidebar, type SidebarActionItem, type SidebarNavItem } from './LeftSidebar';

type TeacherTab =
  | 'overview'
  | 'courses'
  | 'online-classes'
  | 'materials'
  | 'notices'
  | 'profile';

interface TeacherPortalProps {
  user: User;
  isAdmin: boolean;
  pendingInviteCode?: string;
  onPublicContentMutated: () => Promise<void>;
  onGoToGuest: () => void;
  onGoToStudent: () => void;
  onGoToAdmin: () => void;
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
  seatsTotal: 45,
  seatsEnrolled: 0,
  summary: '',
  imageKey: 'mathematics' as CourseImageKey,
  isActive: true,
};

export function TeacherPortal({
  user,
  isAdmin,
  pendingInviteCode,
  onPublicContentMutated,
  onGoToGuest,
  onGoToStudent,
  onGoToAdmin,
  onSignOut,
}: TeacherPortalProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<TeacherTab>('overview');
  const [loading, setLoading] = useState(true);
  const [teacherProfile, setTeacherProfile] = useState<TeacherProfile | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [onlineClasses, setOnlineClasses] = useState<OnlineClassSession[]>([]);
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );
  const [seeding, setSeeding] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Course Editor State
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [courseForm, setCourseForm] = useState(EMPTY_COURSE_FORM);
  const [courseSearch, setCourseSearch] = useState('');
  const [savingCourse, setSavingCourse] = useState(false);

  // Online Class (Zoom / Microsoft Teams) Form State
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [sessionCourseId, setSessionCourseId] = useState('');
  const [sessionTitle, setSessionTitle] = useState('');
  const [sessionPlatform, setSessionPlatform] = useState<OnlinePlatform>('Zoom');
  const [sessionUrl, setSessionUrl] = useState('');
  const [sessionMeetingId, setSessionMeetingId] = useState('');
  const [sessionPasscode, setSessionPasscode] = useState('');
  const [sessionDate, setSessionDate] = useState(() => getTodayIsoDate());
  const [sessionTime, setSessionTime] = useState('06:30 PM – 08:30 PM SLST');
  const [sessionType, setSessionType] = useState<OnlineSessionType>('Theory Class');
  const [sessionDescription, setSessionDescription] = useState('');
  const [sessionVisibility, setSessionVisibility] = useState<ResourceVisibility>('public');
  const [sessionStatus, setSessionStatus] = useState<OnlineSessionStatus>('scheduled');
  const [savingSession, setSavingSession] = useState(false);
  const [platformFilter, setPlatformFilter] = useState<'All' | OnlinePlatform>('All');

  // Study Materials (Tutes / Videos / Past Papers) Form State
  const [editingMaterialId, setEditingMaterialId] = useState<string | null>(null);
  const [matCourseId, setMatCourseId] = useState('');
  const [matTitle, setMatTitle] = useState('');
  const [matType, setMatType] = useState<MaterialType>('Tute');
  const [matUnit, setMatUnit] = useState('');
  const [matDescription, setMatDescription] = useState('');
  const [matUrl, setMatUrl] = useState('');
  const [matContent, setMatContent] = useState('');
  const [matFileName, setMatFileName] = useState('');
  const [matDurationOrPages, setMatDurationOrPages] = useState('');
  const [matVisibility, setMatVisibility] = useState<ResourceVisibility>('public');
  const [savingMaterial, setSavingMaterial] = useState(false);
  const [materialTypeFilter, setMaterialTypeFilter] = useState<'All' | MaterialType>('All');
  const [materialSearch, setMaterialSearch] = useState('');

  // Preview Modal for Materials/Videos
  const [previewMaterial, setPreviewMaterial] = useState<StudyMaterial | null>(null);

  // Notice Form State
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeCategory, setNoticeCategory] = useState<AnnouncementCategory>('Academic Update');
  const [noticeAudience, setNoticeAudience] = useState<AnnouncementAudience>('all');
  const [noticeBody, setNoticeBody] = useState('');
  const [publishingNotice, setPublishingNotice] = useState(false);

  // Teacher Profile Form State
  const [profileName, setProfileName] = useState('');
  const [profileSubject, setProfileSubject] = useState<CourseSubject>('Combined Maths');
  const [profileQualifications, setProfileQualifications] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const loadTeacherWorkspace = async () => {
    setLoading(true);
    try {
      const profile = await ensureTeacherProfile({
        uid: user.uid,
        email: user.email || '',
        fullName: user.displayName || 'TutionFirst Teacher',
        isAdmin,
        inviteCode: pendingInviteCode,
      });

      setTeacherProfile(profile);
      if (profile) {
        setProfileName(profile.fullName);
        setProfileSubject(profile.subject);
        setProfileQualifications(profile.qualifications);
      }

      const [courseList, sessionList, materialList, noticeList] = await Promise.all([
        fetchAllCoursesAdmin().catch(() => []),
        fetchAllOnlineClassesSignedIn().catch(() => []),
        fetchAllStudyMaterialsSignedIn().catch(() => []),
        fetchAllAnnouncementsSignedIn().catch(() => []),
      ]);

      setCourses(courseList);
      setOnlineClasses(sessionList);
      setMaterials(materialList);
      setAnnouncements(noticeList);

      if (courseList.length > 0) {
        if (!sessionCourseId) setSessionCourseId(courseList[0].id);
        if (!matCourseId) setMatCourseId(courseList[0].id);
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to load Teacher Dashboard data.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTeacherWorkspace();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.uid]);

  const effectiveTeacherName =
    teacherProfile?.fullName || user.displayName || 'TutionFirst Teacher';

  const stats = useMemo(() => {
    const activeCourses = courses.filter((c) => c.isActive).length;
    const upcomingSessions = onlineClasses.filter(
      (s) => s.status === 'scheduled' || s.status === 'live',
    ).length;
    const tutesCount = materials.filter((m) => m.materialType !== 'Video Lesson').length;
    const videosCount = materials.filter((m) => m.materialType === 'Video Lesson').length;
    const publicMaterialsCount = materials.filter((m) => m.visibility === 'public').length;
    const publicSessionsCount = onlineClasses.filter((s) => s.visibility === 'public').length;
    return {
      activeCourses,
      upcomingSessions,
      tutesCount,
      videosCount,
      publicMaterialsCount,
      publicSessionsCount,
    };
  }, [courses, onlineClasses, materials]);

  const filteredCourses = useMemo(() => {
    const q = courseSearch.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q) ||
        c.instructorName.toLowerCase().includes(q),
    );
  }, [courses, courseSearch]);

  const filteredSessions = useMemo(() => {
    if (platformFilter === 'All') return onlineClasses;
    return onlineClasses.filter((s) => s.platform === platformFilter);
  }, [onlineClasses, platformFilter]);

  const filteredMaterials = useMemo(() => {
    const q = materialSearch.trim().toLowerCase();
    return materials.filter((m) => {
      if (materialTypeFilter !== 'All' && m.materialType !== materialTypeFilter) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.subject.toLowerCase().includes(q) ||
        m.unitTopic.toLowerCase().includes(q) ||
        m.courseCode.toLowerCase().includes(q)
      );
    });
  }, [materials, materialTypeFilter, materialSearch]);

  const copyText = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  // --- Handlers: Courses ---
  const handleEditCourse = (course: Course) => {
    setEditingCourseId(course.id);
    setCourseForm({
      code: course.code,
      title: course.title,
      subject: course.subject,
      gradeLevel: course.gradeLevel,
      mode: course.mode,
      instructorName: course.instructorName,
      schedule: course.schedule,
      monthlyFee: course.monthlyFee,
      seatsTotal: course.seatsTotal,
      seatsEnrolled: course.seatsEnrolled,
      summary: course.summary,
      imageKey: course.imageKey,
      isActive: course.isActive,
    });
    setActiveTab('courses');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSavingCourse(true);
    try {
      await saveCourseAdmin(editingCourseId, {
        ...courseForm,
        instructorName: courseForm.instructorName.trim() || effectiveTeacherName,
      });
      await Promise.all([loadTeacherWorkspace(), onPublicContentMutated()]);
      setFeedback({
        type: 'success',
        text: editingCourseId
          ? `Course ${courseForm.code.toUpperCase()} updated and synced with the Guest Website.`
          : `New course ${courseForm.code.toUpperCase()} published to the Guest Website.`,
      });
      setEditingCourseId(null);
      setCourseForm({ ...EMPTY_COURSE_FORM, instructorName: effectiveTeacherName });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save course.',
      });
    } finally {
      setSavingCourse(false);
    }
  };

  // --- Handlers: Online Classes (Zoom / Microsoft Teams) ---
  const resetSessionForm = () => {
    setEditingSessionId(null);
    setSessionTitle('');
    setSessionPlatform('Zoom');
    setSessionUrl('');
    setSessionMeetingId('');
    setSessionPasscode('');
    setSessionDate(getTodayIsoDate());
    setSessionTime('06:30 PM – 08:30 PM SLST');
    setSessionType('Theory Class');
    setSessionDescription('');
    setSessionVisibility('public');
    setSessionStatus('scheduled');
  };

  const handleEditSession = (session: OnlineClassSession) => {
    setEditingSessionId(session.id);
    setSessionCourseId(session.courseId);
    setSessionTitle(session.title);
    setSessionPlatform(session.platform);
    setSessionUrl(session.meetingUrl);
    setSessionMeetingId(session.meetingId);
    setSessionPasscode(session.passcode);
    setSessionDate(session.sessionDate);
    setSessionTime(session.startTime);
    setSessionType(session.sessionType);
    setSessionDescription(session.description);
    setSessionVisibility(session.visibility);
    setSessionStatus(session.status);
    setActiveTab('online-classes');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveOnlineClass = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const linkedCourse = courses.find((c) => c.id === sessionCourseId);
    const courseCode = linkedCourse?.code || 'CMT-2026';
    const subject = linkedCourse?.subject || teacherProfile?.subject || 'Combined Maths';
    const courseId = linkedCourse?.id || 'cmt_2026';

    setSavingSession(true);
    try {
      await saveOnlineClassSession(editingSessionId, {
        courseId,
        courseCode,
        subject,
        title: sessionTitle,
        teacherUid: user.uid,
        teacherName: effectiveTeacherName,
        platform: sessionPlatform,
        meetingUrl: sessionUrl,
        meetingId: sessionMeetingId,
        passcode: sessionPasscode,
        sessionDate,
        startTime: sessionTime,
        sessionType,
        description: sessionDescription,
        visibility: sessionVisibility,
        status: sessionStatus,
      });
      await Promise.all([loadTeacherWorkspace(), onPublicContentMutated()]);
      setFeedback({
        type: 'success',
        text: `${sessionPlatform} class "${sessionTitle.trim()}" ${editingSessionId ? 'updated' : 'scheduled'} and ${sessionVisibility === 'public' ? 'published to the Guest Page' : 'shared with enrolled students'}.`,
      });
      resetSessionForm();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save online class session.',
      });
    } finally {
      setSavingSession(false);
    }
  };

  const handleQuickSessionStatus = async (
    session: OnlineClassSession,
    nextStatus: OnlineSessionStatus,
  ) => {
    setFeedback(null);
    try {
      await saveOnlineClassSession(session.id, {
        courseId: session.courseId,
        courseCode: session.courseCode,
        subject: session.subject,
        title: session.title,
        teacherUid: session.teacherUid,
        teacherName: session.teacherName,
        platform: session.platform,
        meetingUrl: session.meetingUrl,
        meetingId: session.meetingId,
        passcode: session.passcode,
        sessionDate: session.sessionDate,
        startTime: session.startTime,
        sessionType: session.sessionType,
        description: session.description,
        visibility: session.visibility,
        status: nextStatus,
      });
      await Promise.all([loadTeacherWorkspace(), onPublicContentMutated()]);
      setFeedback({
        type: 'success',
        text: `"${session.title}" status updated to ${nextStatus}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update session status.',
      });
    }
  };

  const handleDeleteSession = async (session: OnlineClassSession) => {
    setFeedback(null);
    try {
      await deleteOnlineClassSession(session.id);
      await Promise.all([loadTeacherWorkspace(), onPublicContentMutated()]);
      setFeedback({ type: 'success', text: `Removed online class "${session.title}".` });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to remove online class.',
      });
    }
  };

  // --- Handlers: Study Materials (Tutes & Videos) ---
  const resetMaterialForm = () => {
    setEditingMaterialId(null);
    setMatTitle('');
    setMatType('Tute');
    setMatUnit('');
    setMatDescription('');
    setMatUrl('');
    setMatContent('');
    setMatFileName('');
    setMatDurationOrPages('');
    setMatVisibility('public');
  };

  const handleEditMaterial = (mat: StudyMaterial) => {
    setEditingMaterialId(mat.id);
    setMatCourseId(mat.courseId);
    setMatTitle(mat.title);
    setMatType(mat.materialType);
    setMatUnit(mat.unitTopic);
    setMatDescription(mat.description);
    setMatUrl(mat.resourceUrl);
    setMatContent(mat.tuteContent);
    setMatFileName(mat.fileName);
    setMatDurationOrPages(mat.durationOrPages);
    setMatVisibility(mat.visibility);
    setActiveTab('materials');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImportTextFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMatFileName(file.name.slice(0, 140));
    if (
      file.type.startsWith('text/') ||
      file.name.endsWith('.txt') ||
      file.name.endsWith('.md') ||
      file.name.endsWith('.csv')
    ) {
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        setMatContent(text.slice(0, 6000));
        setFeedback({
          type: 'success',
          text: `Imported text content from ${file.name} (${Math.min(text.length, 6000)} characters ready to publish).`,
        });
      };
      reader.readAsText(file);
    } else {
      setFeedback({
        type: 'success',
        text: `Attached file label "${file.name}". Add your Google Drive / OneDrive / PDF https:// link above or paste tute notes below so students can access it instantly.`,
      });
    }
  };

  const handleSaveMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!matUrl.trim() && !matContent.trim()) {
      setFeedback({
        type: 'error',
        text: 'Please provide either a Video / PDF Drive URL (https://...) or Tute Study Notes content so guests and students can access this material.',
      });
      return;
    }

    const linkedCourse = courses.find((c) => c.id === matCourseId);
    const courseId = linkedCourse?.id || 'cmt_2026';
    const courseCode = linkedCourse?.code || 'CMT-2026';
    const subject = linkedCourse?.subject || teacherProfile?.subject || 'Combined Maths';
    const gradeLevel = linkedCourse?.gradeLevel || 'G.C.E. A/L (Grade 12–13)';

    setSavingMaterial(true);
    try {
      await saveStudyMaterial(editingMaterialId, {
        courseId,
        courseCode,
        subject,
        title: matTitle,
        materialType: matType,
        unitTopic: matUnit,
        gradeLevel,
        teacherUid: user.uid,
        teacherName: effectiveTeacherName,
        description: matDescription,
        resourceUrl: matUrl,
        tuteContent: matContent,
        fileName: matFileName,
        durationOrPages: matDurationOrPages,
        visibility: matVisibility,
      });
      await Promise.all([loadTeacherWorkspace(), onPublicContentMutated()]);
      setFeedback({
        type: 'success',
        text: `${matType} "${matTitle.trim()}" ${editingMaterialId ? 'updated' : 'published'} and ${matVisibility === 'public' ? 'linked directly to the Guest Website' : 'saved for enrolled students'}.`,
      });
      resetMaterialForm();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to publish study material.',
      });
    } finally {
      setSavingMaterial(false);
    }
  };

  const handleToggleMaterialVisibility = async (mat: StudyMaterial) => {
    const nextVis: ResourceVisibility = mat.visibility === 'public' ? 'students' : 'public';
    try {
      await saveStudyMaterial(mat.id, {
        courseId: mat.courseId,
        courseCode: mat.courseCode,
        subject: mat.subject,
        title: mat.title,
        materialType: mat.materialType,
        unitTopic: mat.unitTopic,
        gradeLevel: mat.gradeLevel,
        teacherUid: mat.teacherUid,
        teacherName: mat.teacherName,
        description: mat.description,
        resourceUrl: mat.resourceUrl,
        tuteContent: mat.tuteContent,
        fileName: mat.fileName,
        durationOrPages: mat.durationOrPages,
        visibility: nextVis,
      });
      await Promise.all([loadTeacherWorkspace(), onPublicContentMutated()]);
      setFeedback({
        type: 'success',
        text:
          nextVis === 'public'
            ? `"${mat.title}" is now visible on the Guest Website.`
            : `"${mat.title}" is now restricted to signed-in students.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update material visibility.',
      });
    }
  };

  const handleDeleteMaterial = async (mat: StudyMaterial) => {
    try {
      await deleteStudyMaterial(mat.id);
      await Promise.all([loadTeacherWorkspace(), onPublicContentMutated()]);
      setFeedback({ type: 'success', text: `Deleted "${mat.title}".` });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to delete material.',
      });
    }
  };

  const handleSeedStarterResources = async () => {
    setSeeding(true);
    setFeedback(null);
    try {
      const count = await seedTeacherStarterResources(user.uid, effectiveTeacherName);
      await Promise.all([loadTeacherWorkspace(), onPublicContentMutated()]);
      setFeedback({
        type: 'success',
        text: `Published ${count} Sri Lankan G.C.E. A/L & O/L Zoom/Teams classes, Tutes, and Video Lessons to Firestore and linked them to the Guest Page.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to publish starter materials.',
      });
    } finally {
      setSeeding(false);
    }
  };

  const handlePublishNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    setPublishingNotice(true);
    setFeedback(null);
    try {
      await publishAnnouncementAdmin({
        title: noticeTitle,
        category: noticeCategory,
        body: noticeBody,
        audience: noticeAudience,
        publishedBy: effectiveTeacherName,
      });
      await Promise.all([loadTeacherWorkspace(), onPublicContentMutated()]);
      setFeedback({
        type: 'success',
        text: `Notice "${noticeTitle.trim()}" published ${noticeAudience === 'all' ? 'to the Guest Page & Student Portal' : 'to Students Only'}.`,
      });
      setNoticeTitle('');
      setNoticeBody('');
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to publish notice.',
      });
    } finally {
      setPublishingNotice(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setFeedback(null);
    try {
      await updateTeacherSelfProfile(user.uid, {
        fullName: profileName,
        subject: profileSubject,
        qualifications: profileQualifications,
      });
      await loadTeacherWorkspace();
      setFeedback({ type: 'success', text: 'Teacher profile updated successfully.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update teacher profile.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const navItems: SidebarNavItem[] = [
    {
      id: 'overview',
      label: 'Teacher Overview',
      icon: 'bi-grid-1x2',
      onClick: () => setActiveTab('overview'),
    },
    {
      id: 'courses',
      label: 'My Courses',
      icon: 'bi-journal-bookmark',
      count: courses.length,
      onClick: () => setActiveTab('courses'),
    },
    {
      id: 'online-classes',
      label: 'Zoom & Teams Classes',
      icon: 'bi-camera-video',
      count: stats.upcomingSessions,
      onClick: () => setActiveTab('online-classes'),
    },
    {
      id: 'materials',
      label: 'Tutes & Videos',
      icon: 'bi-collection-play',
      count: materials.length,
      onClick: () => setActiveTab('materials'),
    },
    {
      id: 'notices',
      label: 'Class Notices',
      icon: 'bi-megaphone',
      count: announcements.length,
      onClick: () => setActiveTab('notices'),
    },
    {
      id: 'profile',
      label: 'Teacher Profile',
      icon: 'bi-person-vcard',
      onClick: () => setActiveTab('profile'),
    },
  ];

  const portalLinks: SidebarActionItem[] = [
    {
      id: 'guest',
      label: 'Preview Guest Page',
      icon: 'bi-globe2',
      tone: 'primary',
      onClick: onGoToGuest,
    },
    {
      id: 'student',
      label: 'Student Portal',
      icon: 'bi-person-badge',
      onClick: onGoToStudent,
    },
    ...(isAdmin
      ? [
          {
            id: 'admin',
            label: 'Admin Portal',
            icon: 'bi-shield-lock',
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

  const tabTitles: Record<TeacherTab, string> = {
    overview: 'Teacher Workspace Overview',
    courses: 'Manage & Update A/L & O/L Courses',
    'online-classes': 'Schedule Zoom & Microsoft Teams Classes',
    materials: 'Upload Tutes, Videos & Past Papers',
    notices: 'Publish Class Announcements',
    profile: 'Teacher Profile & Subject Info',
  };

  const youtubePreviewUrl = extractYouTubeEmbedUrl(matUrl);
  const modalEmbedUrl = previewMaterial ? extractYouTubeEmbedUrl(previewMaterial.resourceUrl) : null;

  return (
    <div className="min-h-screen bg-[#F6F8FB] flex">
      {/* Left Sidebar Navigation */}
      <LeftSidebar
        portalLabel="Teacher Dashboard"
        theme="dark"
        activeId={activeTab}
        navItems={navItems}
        portalLinks={portalLinks}
        userCard={{
          name: effectiveTeacherName,
          subtitle: teacherProfile?.subject || 'G.C.E. A/L & O/L',
          meta: isAdmin ? 'Teacher & Admin Access' : 'Verified Teacher',
        }}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onBrandClick={onGoToGuest}
      />

      {/* Main Right Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open teacher menu"
              className="lg:hidden p-2 -ml-1 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              <i className="bi bi-list text-xl" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline">Teacher Portal</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1 className="font-display font-semibold text-slate-900 truncate">
                {tabTitles[activeTab]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('materials')}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <i className="bi bi-cloud-arrow-up" aria-hidden="true" />
              <span>Upload Tute / Video</span>
            </button>
            <button
              type="button"
              onClick={onGoToGuest}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <i className="bi bi-globe2" aria-hidden="true" />
              <span>View on Guest Page</span>
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 space-y-6">
          {feedback && (
            <div
              className={`p-4 rounded-xl border text-xs flex items-start justify-between gap-4 ${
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
                  } text-sm mt-0.5 shrink-0`}
                  aria-hidden="true"
                />
                <span className="leading-relaxed">{feedback.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                aria-label="Dismiss message"
                className="text-slate-500 hover:text-slate-900 cursor-pointer shrink-0"
              >
                <i className="bi bi-x-lg" aria-hidden="true" />
              </button>
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="bg-white border border-slate-200 rounded-xl p-5 animate-pulse space-y-3"
                >
                  <div className="h-3 w-24 bg-slate-200 rounded" />
                  <div className="h-7 w-16 bg-slate-200 rounded" />
                </div>
              ))}
            </div>
          ) : (
            <>
              {/* ============================================================ */}
              {/* TAB 1: OVERVIEW */}
              {/* ============================================================ */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* KPI Strip */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white border border-slate-200 rounded-xl p-5">
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                        <span>Active A/L &amp; O/L Classes</span>
                        <i className="bi bi-journal-bookmark text-blue-700 text-base" aria-hidden="true" />
                      </div>
                      <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                        {stats.activeCourses}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">Synced with Guest Page catalog</p>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-5">
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                        <span>Scheduled Zoom / Teams</span>
                        <i className="bi bi-camera-video text-blue-700 text-base" aria-hidden="true" />
                      </div>
                      <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                        {stats.upcomingSessions}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        {stats.publicSessionsCount} visible on Guest Page
                      </p>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-5">
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                        <span>Tutes &amp; Past Papers</span>
                        <i className="bi bi-file-earmark-richtext text-emerald-700 text-base" aria-hidden="true" />
                      </div>
                      <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                        {stats.tutesCount}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">Downloadable &amp; readable online</p>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-5">
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                        <span>Recorded Video Lessons</span>
                        <i className="bi bi-play-btn-fill text-amber-600 text-base" aria-hidden="true" />
                      </div>
                      <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                        {stats.videosCount}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        {stats.publicMaterialsCount} total items live on Guest Page
                      </p>
                    </div>
                  </div>

                  {/* Quick Actions + Guest Sync Banner */}
                  <div className="bg-[#0B162C] text-white rounded-xl p-6 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div className="max-w-2xl">
                      <p className="text-xs font-semibold text-amber-300 mb-1 flex items-center gap-1.5">
                        <i className="bi bi-broadcast" aria-hidden="true" />
                        <span>Connected Live to the Official Guest Website</span>
                      </p>
                      <h2 className="font-display text-xl font-bold text-white mb-1.5">
                        Welcome, {effectiveTeacherName}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        Every public Tute, Video Lesson, Course update, and Zoom / Microsoft Teams
                        class you publish here appears automatically in the{' '}
                        <strong className="text-white">Tutes, Videos &amp; Live Classes</strong>{' '}
                        section on the TutionFirst Guest Page.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setActiveTab('online-classes')}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <i className="bi bi-camera-video-fill" aria-hidden="true" />
                        <span>Schedule Zoom / Teams</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('materials')}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-slate-900 bg-white hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <i className="bi bi-cloud-arrow-up-fill" aria-hidden="true" />
                        <span>Publish Tute / Video</span>
                      </button>
                      <button
                        type="button"
                        disabled={seeding}
                        onClick={handleSeedStarterResources}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-amber-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
                      >
                        <i className="bi bi-database-add" aria-hidden="true" />
                        <span>{seeding ? 'Publishing...' : 'Load Sample Tutes & Classes'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Two-Column Overview Summary */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Upcoming Zoom/Teams Classes */}
                    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                        <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
                          <i className="bi bi-camera-video text-blue-700" aria-hidden="true" />
                          <span>Upcoming Zoom &amp; Teams Classes</span>
                        </h3>
                        <button
                          type="button"
                          onClick={() => setActiveTab('online-classes')}
                          className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                        >
                          Manage All
                        </button>
                      </div>
                      <div className="divide-y divide-slate-100">
                        {onlineClasses.length === 0 ? (
                          <div className="p-8 text-center">
                            <p className="text-sm font-medium text-slate-800 mb-1">
                              No live online classes scheduled yet
                            </p>
                            <p className="text-xs text-slate-500 mb-4">
                              Schedule your first Zoom or Microsoft Teams session or load sample
                              Sri Lankan A/L &amp; O/L sessions.
                            </p>
                            <button
                              type="button"
                              onClick={() => setActiveTab('online-classes')}
                              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
                            >
                              Schedule First Class
                            </button>
                          </div>
                        ) : (
                          onlineClasses.slice(0, 4).map((sess) => (
                            <div key={sess.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                                  <span className="font-mono font-semibold text-slate-800">
                                    {sess.courseCode}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-semibold text-blue-700">
                                    {sess.platform}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono tabular-nums">{sess.sessionDate}</span>
                                </p>
                                <p className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                                  {sess.title}
                                </p>
                                <p className="text-xs text-slate-500 mt-0.5">
                                  {sess.startTime} ·{' '}
                                  {sess.visibility === 'public' ? 'Visible on Guest Page' : 'Students Only'}
                                </p>
                              </div>
                              <a
                                href={sess.meetingUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg whitespace-nowrap shrink-0"
                              >
                                <i className="bi bi-box-arrow-up-right" aria-hidden="true" />
                                <span>Launch</span>
                              </a>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    {/* Recently Published Tutes & Videos */}
                    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                        <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
                          <i className="bi bi-collection-play text-emerald-700" aria-hidden="true" />
                          <span>Published Tutes &amp; Videos</span>
                        </h3>
                        <button
                          type="button"
                          onClick={() => setActiveTab('materials')}
                          className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                        >
                          Upload New
                        </button>
                      </div>
                      <div className="divide-y divide-slate-100">
                        {materials.length === 0 ? (
                          <div className="p-8 text-center">
                            <p className="text-sm font-medium text-slate-800 mb-1">
                              No tutes or recorded videos uploaded yet
                            </p>
                            <p className="text-xs text-slate-500 mb-4">
                              Upload NIE-aligned tutes, past papers, or YouTube video lessons to
                              feature them on the Guest Page.
                            </p>
                            <button
                              type="button"
                              onClick={() => setActiveTab('materials')}
                              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
                            >
                              Upload First Material
                            </button>
                          </div>
                        ) : (
                          materials.slice(0, 4).map((mat) => (
                            <div key={mat.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                                  <i
                                    className={`bi ${getMaterialTypeIcon(mat.materialType)} text-blue-700`}
                                    aria-hidden="true"
                                  />
                                  <span className="font-semibold text-slate-800">
                                    {mat.materialType}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>{mat.subject}</span>
                                  <span aria-hidden="true">·</span>
                                  <span>
                                    {mat.visibility === 'public' ? 'Guest Page' : 'Students Only'}
                                  </span>
                                </p>
                                <p className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                                  {mat.title}
                                </p>
                                <p className="text-xs text-slate-500 mt-0.5">{mat.unitTopic}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => setPreviewMaterial(mat)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <i className="bi bi-eye" aria-hidden="true" />
                                <span>Preview</span>
                              </button>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ============================================================ */}
              {/* TAB 2: MY COURSES (CREATE & UPDATE COURSES) */}
              {/* ============================================================ */}
              {activeTab === 'courses' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* Left: Course Update / Create Form */}
                  <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
                    <div className="flex items-center justify-between mb-5">
                      <div>
                        <h2 className="font-display text-base font-bold text-slate-900">
                          {editingCourseId ? 'Update Course Details' : 'Publish New A/L or O/L Class'}
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Changes sync immediately with the Official Guest Website.
                        </p>
                      </div>
                      {editingCourseId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCourseId(null);
                            setCourseForm({
                              ...EMPTY_COURSE_FORM,
                              instructorName: effectiveTeacherName,
                            });
                          }}
                          className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          Cancel Edit
                        </button>
                      )}
                    </div>

                    <form onSubmit={handleSaveCourse} className="space-y-4">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Course Code
                          </label>
                          <input
                            type="text"
                            required
                            value={courseForm.code}
                            onChange={(e) =>
                              setCourseForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))
                            }
                            placeholder="CMT-2026"
                            className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            A/L or O/L Subject
                          </label>
                          <select
                            value={courseForm.subject}
                            onChange={(e) =>
                              setCourseForm((f) => ({
                                ...f,
                                subject: e.target.value as CourseSubject,
                              }))
                            }
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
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
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Class Title
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={120}
                          value={courseForm.title}
                          onChange={(e) => setCourseForm((f) => ({ ...f, title: e.target.value }))}
                          placeholder="e.g., 2026 A/L Combined Maths Theory & Paper Class"
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Grade / Exam Level
                          </label>
                          <input
                            type="text"
                            required
                            maxLength={40}
                            value={courseForm.gradeLevel}
                            onChange={(e) =>
                              setCourseForm((f) => ({ ...f, gradeLevel: e.target.value }))
                            }
                            placeholder="G.C.E. A/L (Grade 12–13)"
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Delivery Mode
                          </label>
                          <select
                            value={courseForm.mode}
                            onChange={(e) =>
                              setCourseForm((f) => ({ ...f, mode: e.target.value as CourseMode }))
                            }
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                          >
                            {COURSE_MODES.map((m) => (
                              <option key={m} value={m}>
                                {m}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Teacher Name (Mr. / Ms.)
                          </label>
                          <input
                            type="text"
                            required
                            maxLength={80}
                            value={courseForm.instructorName}
                            onChange={(e) =>
                              setCourseForm((f) => ({ ...f, instructorName: e.target.value }))
                            }
                            placeholder={effectiveTeacherName}
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Monthly Fee (Rs.)
                          </label>
                          <input
                            type="number"
                            required
                            min={100}
                            max={100000}
                            value={courseForm.monthlyFee}
                            onChange={(e) =>
                              setCourseForm((f) => ({
                                ...f,
                                monthlyFee: Number(e.target.value),
                              }))
                            }
                            className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Weekly Class Schedule
                          </label>
                          <input
                            type="text"
                            required
                            maxLength={100}
                            value={courseForm.schedule}
                            onChange={(e) =>
                              setCourseForm((f) => ({ ...f, schedule: e.target.value }))
                            }
                            placeholder="Tue & Thu · 15:30–17:30"
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Max Seats
                          </label>
                          <input
                            type="number"
                            required
                            min={1}
                            max={500}
                            value={courseForm.seatsTotal}
                            onChange={(e) =>
                              setCourseForm((f) => ({
                                ...f,
                                seatsTotal: Number(e.target.value),
                              }))
                            }
                            className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Syllabus &amp; Class Summary
                        </label>
                        <textarea
                          rows={3}
                          required
                          minLength={10}
                          maxLength={400}
                          value={courseForm.summary}
                          onChange={(e) =>
                            setCourseForm((f) => ({ ...f, summary: e.target.value }))
                          }
                          placeholder="Describe NIE syllabus coverage, paper discussions, and tutes included..."
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                        />
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={courseForm.isActive}
                            onChange={(e) =>
                              setCourseForm((f) => ({ ...f, isActive: e.target.checked }))
                            }
                            className="rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                          />
                          <span>Active &amp; visible on Guest Page</span>
                        </label>

                        <button
                          type="submit"
                          disabled={savingCourse}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
                        >
                          <i className="bi bi-check2-circle" aria-hidden="true" />
                          <span>
                            {savingCourse
                              ? 'Saving...'
                              : editingCourseId
                                ? 'Save Course Changes'
                                : 'Publish Class'}
                          </span>
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* Right: Published Course List */}
                  <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <h3 className="font-display text-sm font-bold text-slate-900">
                        Institute A/L &amp; O/L Classes ({filteredCourses.length})
                      </h3>
                      <div className="relative sm:w-64">
                        <i
                          className="bi bi-search text-slate-400 text-xs absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                        <input
                          type="search"
                          value={courseSearch}
                          onChange={(e) => setCourseSearch(e.target.value)}
                          placeholder="Search class or teacher..."
                          className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                        />
                      </div>
                    </div>

                    <div className="divide-y divide-slate-100">
                      {filteredCourses.length === 0 ? (
                        <div className="p-8 text-center text-xs text-slate-500">
                          No courses found. Publish a new class using the form on the left.
                        </div>
                      ) : (
                        filteredCourses.map((course) => (
                          <div
                            key={course.id}
                            className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mb-1">
                                <i
                                  className={`bi ${getSubjectIcon(course.subject)} text-blue-700`}
                                  aria-hidden="true"
                                />
                                <span className="font-mono font-semibold text-slate-900">
                                  {course.code}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{course.subject}</span>
                                <span aria-hidden="true">·</span>
                                <span>{course.mode}</span>
                                <span aria-hidden="true">·</span>
                                <span
                                  className={
                                    course.isActive
                                      ? 'text-emerald-700 font-medium'
                                      : 'text-amber-700 font-medium'
                                  }
                                >
                                  {course.isActive ? 'Live on Guest Page' : 'Hidden'}
                                </span>
                              </div>
                              <p className="font-display text-sm font-bold text-slate-900">
                                {course.title}
                              </p>
                              <p className="text-xs text-slate-600 mt-1">
                                {course.instructorName} · {course.schedule} ·{' '}
                                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                                  {formatLkr(course.monthlyFee)}/mo
                                </span>
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleEditCourse(course)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <i className="bi bi-pencil-square" aria-hidden="true" />
                              <span>Edit Course</span>
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ============================================================ */}
              {/* TAB 3: ZOOM & MICROSOFT TEAMS ONLINE CLASS SCHEDULER */}
              {/* ============================================================ */}
              {activeTab === 'online-classes' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* Left: Schedule Form */}
                  <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
                    <div className="flex items-center justify-between mb-5">
                      <div>
                        <h2 className="font-display text-base font-bold text-slate-900">
                          {editingSessionId
                            ? 'Update Online Class Session'
                            : 'Schedule Zoom or Microsoft Teams Class'}
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Public sessions display live join buttons on the Guest Website.
                        </p>
                      </div>
                      {editingSessionId && (
                        <button
                          type="button"
                          onClick={resetSessionForm}
                          className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>

                    <form onSubmit={handleSaveOnlineClass} className="space-y-4">
                      {/* Platform Segmented Selector */}
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1.5">
                          Meeting Platform
                        </label>
                        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg">
                          {ONLINE_PLATFORMS.map((plat) => (
                            <button
                              key={plat}
                              type="button"
                              onClick={() => setSessionPlatform(plat)}
                              className={`inline-flex items-center justify-center gap-2 py-2 px-3 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                                sessionPlatform === plat
                                  ? 'bg-white text-slate-900 shadow-xs'
                                  : 'text-slate-600 hover:text-slate-900'
                              }`}
                            >
                              <i
                                className={`bi ${
                                  plat === 'Zoom' ? 'bi-camera-video-fill text-blue-600' : 'bi-microsoft-teams text-indigo-600'
                                }`}
                                aria-hidden="true"
                              />
                              <span>{plat}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Linked A/L or O/L Class
                          </label>
                          <select
                            value={sessionCourseId}
                            onChange={(e) => setSessionCourseId(e.target.value)}
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                          >
                            {courses.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.code} · {c.subject}
                              </option>
                            ))}
                            {courses.length === 0 && (
                              <option value="cmt_2026">CMT-2026 · Combined Maths</option>
                            )}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Session Type
                          </label>
                          <select
                            value={sessionType}
                            onChange={(e) => setSessionType(e.target.value as OnlineSessionType)}
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                          >
                            {ONLINE_SESSION_TYPES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Lesson / Topic Title
                        </label>
                        <input
                          type="text"
                          required
                          minLength={3}
                          maxLength={140}
                          value={sessionTitle}
                          onChange={(e) => setSessionTitle(e.target.value)}
                          placeholder="e.g., 2026 A/L Physics — Rotational Motion Paper Clinic"
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Session Date
                          </label>
                          <input
                            type="date"
                            required
                            value={sessionDate}
                            onChange={(e) => setSessionDate(e.target.value)}
                            className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Time Window (SLST)
                          </label>
                          <input
                            type="text"
                            required
                            maxLength={40}
                            value={sessionTime}
                            onChange={(e) => setSessionTime(e.target.value)}
                            placeholder="06:30 PM – 08:30 PM SLST"
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          {sessionPlatform} Meeting Join Link (https://)
                        </label>
                        <input
                          type="url"
                          required
                          maxLength={500}
                          value={sessionUrl}
                          onChange={(e) => setSessionUrl(e.target.value)}
                          placeholder={
                            sessionPlatform === 'Zoom'
                              ? 'https://zoom.us/j/84291045512'
                              : 'https://teams.microsoft.com/l/meetup-join/...'
                          }
                          className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Meeting ID (Optional)
                          </label>
                          <input
                            type="text"
                            maxLength={60}
                            value={sessionMeetingId}
                            onChange={(e) => setSessionMeetingId(e.target.value)}
                            placeholder="842 9104 5512"
                            className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Passcode (Optional)
                          </label>
                          <input
                            type="text"
                            maxLength={40}
                            value={sessionPasscode}
                            onChange={(e) => setSessionPasscode(e.target.value)}
                            placeholder="TF2026"
                            className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Visibility
                          </label>
                          <select
                            value={sessionVisibility}
                            onChange={(e) =>
                              setSessionVisibility(e.target.value as ResourceVisibility)
                            }
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                          >
                            <option value="public">Public (Show on Guest Page)</option>
                            <option value="students">Signed-in Students Only</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Session Status
                          </label>
                          <select
                            value={sessionStatus}
                            onChange={(e) =>
                              setSessionStatus(e.target.value as OnlineSessionStatus)
                            }
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                          >
                            <option value="scheduled">Scheduled</option>
                            <option value="live">Live Now</option>
                            <option value="completed">Completed</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Lesson Notes / Preparation Instructions
                        </label>
                        <textarea
                          rows={2}
                          maxLength={500}
                          value={sessionDescription}
                          onChange={(e) => setSessionDescription(e.target.value)}
                          placeholder="e.g., Bring 2022–2024 past paper booklet and scientific calculator..."
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={savingSession}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
                      >
                        <i className="bi bi-calendar-plus" aria-hidden="true" />
                        <span>
                          {savingSession
                            ? 'Saving Session...'
                            : editingSessionId
                              ? 'Update Online Class'
                              : `Schedule ${sessionPlatform} Class`}
                        </span>
                      </button>
                    </form>
                  </div>

                  {/* Right: Scheduled Online Classes List */}
                  <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                      <h3 className="font-display text-sm font-bold text-slate-900">
                        Scheduled Online Classes ({filteredSessions.length})
                      </h3>
                      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                        {(['All', ...ONLINE_PLATFORMS] as const).map((plat) => (
                          <button
                            key={plat}
                            type="button"
                            onClick={() => setPlatformFilter(plat)}
                            className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                              platformFilter === plat
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {plat}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="divide-y divide-slate-100">
                      {filteredSessions.length === 0 ? (
                        <div className="p-10 text-center">
                          <i
                            className="bi bi-camera-video text-3xl text-slate-300 mb-2 block"
                            aria-hidden="true"
                          />
                          <p className="text-sm font-semibold text-slate-800 mb-1">
                            No online classes scheduled for this filter
                          </p>
                          <p className="text-xs text-slate-500">
                            Create a Zoom or Microsoft Teams session on the left to publish it live.
                          </p>
                        </div>
                      ) : (
                        filteredSessions.map((sess) => {
                          const canModify = isAdmin || sess.teacherUid === user.uid;
                          return (
                            <div key={sess.id} className="p-5 space-y-3">
                              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mb-1">
                                    <i
                                      className={`bi ${
                                        sess.platform === 'Zoom'
                                          ? 'bi-camera-video-fill text-blue-600'
                                          : 'bi-microsoft-teams text-indigo-600'
                                      }`}
                                      aria-hidden="true"
                                    />
                                    <span className="font-semibold text-slate-900">
                                      {sess.platform}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono">{sess.courseCode}</span>
                                    <span aria-hidden="true">·</span>
                                    <span>{sess.sessionType}</span>
                                    <span aria-hidden="true">·</span>
                                    <span
                                      className={
                                        sess.status === 'live'
                                          ? 'text-red-700 font-semibold'
                                          : sess.status === 'completed'
                                            ? 'text-emerald-700 font-medium'
                                            : 'text-blue-700 font-medium'
                                      }
                                    >
                                      {sess.status === 'live'
                                        ? 'Live Now'
                                        : sess.status.charAt(0).toUpperCase() + sess.status.slice(1)}
                                    </span>
                                  </div>

                                  <h4 className="font-display text-sm font-bold text-slate-900">
                                    {sess.title}
                                  </h4>
                                  <p className="text-xs text-slate-600 mt-1">
                                    {sess.teacherName} ·{' '}
                                    <span className="font-mono tabular-nums">
                                      {sess.sessionDate}
                                    </span>{' '}
                                    · {sess.startTime}
                                  </p>
                                  {sess.description && (
                                    <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                                      {sess.description}
                                    </p>
                                  )}
                                </div>

                                <a
                                  href={sess.meetingUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap shrink-0"
                                >
                                  <i className="bi bi-box-arrow-up-right" aria-hidden="true" />
                                  <span>Join {sess.platform === 'Zoom' ? 'Zoom' : 'Teams'}</span>
                                </a>
                              </div>

                              <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-500 font-mono">
                                  {sess.meetingId && <span>ID: {sess.meetingId}</span>}
                                  {sess.passcode && <span>Pass: {sess.passcode}</span>}
                                  <span className="font-sans">
                                    {sess.visibility === 'public'
                                      ? 'Guest Page: Visible'
                                      : 'Students Only'}
                                  </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      copyText(
                                        sess.id,
                                        `${sess.title}\nPlatform: ${sess.platform}\nDate: ${sess.sessionDate} (${sess.startTime})\nJoin Link: ${sess.meetingUrl}${sess.meetingId ? `\nMeeting ID: ${sess.meetingId}` : ''}${sess.passcode ? `\nPasscode: ${sess.passcode}` : ''}`,
                                      )
                                    }
                                    className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 font-medium cursor-pointer"
                                  >
                                    <i className="bi bi-clipboard" aria-hidden="true" />
                                    <span>{copiedId === sess.id ? 'Copied' : 'Copy Invite'}</span>
                                  </button>

                                  {canModify && (
                                    <>
                                      {sess.status !== 'live' && (
                                        <button
                                          type="button"
                                          onClick={() => handleQuickSessionStatus(sess, 'live')}
                                          className="text-red-700 hover:underline font-medium cursor-pointer"
                                        >
                                          Go Live
                                        </button>
                                      )}
                                      {sess.status !== 'completed' && (
                                        <button
                                          type="button"
                                          onClick={() => handleQuickSessionStatus(sess, 'completed')}
                                          className="text-emerald-700 hover:underline font-medium cursor-pointer"
                                        >
                                          Mark Done
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => handleEditSession(sess)}
                                        className="text-blue-700 hover:underline font-medium cursor-pointer"
                                      >
                                        Edit
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteSession(sess)}
                                        className="text-slate-500 hover:text-red-700 font-medium cursor-pointer"
                                      >
                                        Delete
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ============================================================ */}
              {/* TAB 4: TUTES, RECORDED VIDEOS & PAST PAPERS */}
              {/* ============================================================ */}
              {activeTab === 'materials' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  {/* Left: Upload / Publish Tute & Video Form */}
                  <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
                    <div className="flex items-center justify-between mb-5">
                      <div>
                        <h2 className="font-display text-base font-bold text-slate-900">
                          {editingMaterialId
                            ? 'Update Study Material'
                            : 'Upload Tute, Video or Past Paper'}
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Public materials &amp; videos appear directly on the Official Guest Page.
                        </p>
                      </div>
                      {editingMaterialId && (
                        <button
                          type="button"
                          onClick={resetMaterialForm}
                          className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                    </div>

                    <form onSubmit={handleSaveMaterial} className="space-y-4">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Material Type
                          </label>
                          <select
                            value={matType}
                            onChange={(e) => setMatType(e.target.value as MaterialType)}
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                          >
                            {MATERIAL_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Linked Class
                          </label>
                          <select
                            value={matCourseId}
                            onChange={(e) => setMatCourseId(e.target.value)}
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                          >
                            {courses.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.code} · {c.subject}
                              </option>
                            ))}
                            {courses.length === 0 && (
                              <option value="cmt_2026">CMT-2026 · Combined Maths</option>
                            )}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Title
                        </label>
                        <input
                          type="text"
                          required
                          minLength={3}
                          maxLength={140}
                          value={matTitle}
                          onChange={(e) => setMatTitle(e.target.value)}
                          placeholder={
                            matType === 'Video Lesson'
                              ? 'e.g., Video Lesson: Organic Chemistry Conversions'
                              : 'e.g., Unit 05 Tute: Newton Laws & Pulley Systems'
                          }
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Syllabus Unit / Topic
                          </label>
                          <input
                            type="text"
                            required
                            minLength={2}
                            maxLength={100}
                            value={matUnit}
                            onChange={(e) => setMatUnit(e.target.value)}
                            placeholder="Unit 04 · Mechanics"
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            {matType === 'Video Lesson' ? 'Video Duration' : 'Pages / Pack Size'}
                          </label>
                          <input
                            type="text"
                            maxLength={40}
                            value={matDurationOrPages}
                            onChange={(e) => setMatDurationOrPages(e.target.value)}
                            placeholder={matType === 'Video Lesson' ? '45 min' : '16 pages'}
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Short Description
                        </label>
                        <textarea
                          rows={2}
                          required
                          minLength={5}
                          maxLength={600}
                          value={matDescription}
                          onChange={(e) => setMatDescription(e.target.value)}
                          placeholder="Summarize what students learn from this tute, past paper, or video lesson..."
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          {matType === 'Video Lesson'
                            ? 'YouTube / Video URL (https://)'
                            : 'Google Drive / PDF Link (Optional, https://)'}
                        </label>
                        <input
                          type="url"
                          maxLength={500}
                          value={matUrl}
                          onChange={(e) => setMatUrl(e.target.value)}
                          placeholder={
                            matType === 'Video Lesson'
                              ? 'https://www.youtube.com/watch?v=...'
                              : 'https://drive.google.com/file/d/...'
                          }
                          className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                        />
                        {youtubePreviewUrl && (
                          <p className="text-[11px] text-emerald-700 mt-1 flex items-center gap-1">
                            <i className="bi bi-check-circle-fill" aria-hidden="true" />
                            <span>YouTube video detected — will play inline on the Guest Page.</span>
                          </p>
                        )}
                      </div>

                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <label className="text-xs font-medium text-slate-700">
                            Tute Notes / Questions (Readable &amp; Downloadable)
                          </label>
                          <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline cursor-pointer">
                            <i className="bi bi-upload" aria-hidden="true" />
                            <span>Import .txt / .md</span>
                            <input
                              type="file"
                              accept=".txt,.md,.csv,.pdf"
                              onChange={handleImportTextFile}
                              className="hidden"
                            />
                          </label>
                        </div>
                        <textarea
                          rows={5}
                          maxLength={6000}
                          value={matContent}
                          onChange={(e) => setMatContent(e.target.value)}
                          placeholder="Paste key formulas, NIE syllabus definitions, past paper questions, or marking scheme points..."
                          className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                        />
                        {matFileName && (
                          <p className="text-[11px] text-slate-500 mt-1 font-mono truncate">
                            File name: {matFileName}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-3 pt-1">
                        <select
                          value={matVisibility}
                          onChange={(e) => setMatVisibility(e.target.value as ResourceVisibility)}
                          aria-label="Material visibility"
                          className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                        >
                          <option value="public">Show on Guest Page (Public)</option>
                          <option value="students">Signed-in Students Only</option>
                        </select>

                        <button
                          type="submit"
                          disabled={savingMaterial}
                          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
                        >
                          <i className="bi bi-cloud-arrow-up-fill" aria-hidden="true" />
                          <span>
                            {savingMaterial
                              ? 'Publishing...'
                              : editingMaterialId
                                ? 'Save Material'
                                : `Publish ${matType}`}
                          </span>
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* Right: Published Materials & Videos Library */}
                  <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-200 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <h3 className="font-display text-sm font-bold text-slate-900">
                          Published Tutes &amp; Video Lessons ({filteredMaterials.length})
                        </h3>
                        <div className="relative sm:w-60">
                          <i
                            className="bi bi-search text-slate-400 text-xs absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            type="search"
                            value={materialSearch}
                            onChange={(e) => setMaterialSearch(e.target.value)}
                            placeholder="Search tute, video, unit..."
                            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto w-fit max-w-full">
                        {(['All', ...MATERIAL_TYPES] as const).map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setMaterialTypeFilter(t)}
                            className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                              materialTypeFilter === t
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="divide-y divide-slate-100">
                      {filteredMaterials.length === 0 ? (
                        <div className="p-10 text-center">
                          <i
                            className="bi bi-collection-play text-3xl text-slate-300 mb-2 block"
                            aria-hidden="true"
                          />
                          <p className="text-sm font-semibold text-slate-800 mb-1">
                            No study materials match this filter
                          </p>
                          <p className="text-xs text-slate-500">
                            Upload a Tute, Past Paper, or Video Lesson on the left to share it with
                            guests and students.
                          </p>
                        </div>
                      ) : (
                        filteredMaterials.map((mat) => {
                          const canModify = isAdmin || mat.teacherUid === user.uid;
                          return (
                            <div key={mat.id} className="p-5 space-y-2.5">
                              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mb-1">
                                    <i
                                      className={`bi ${getMaterialTypeIcon(mat.materialType)} text-blue-700`}
                                      aria-hidden="true"
                                    />
                                    <span className="font-semibold text-slate-900">
                                      {mat.materialType}
                                    </span>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono">{mat.courseCode}</span>
                                    <span aria-hidden="true">·</span>
                                    <span>{mat.subject}</span>
                                    {mat.durationOrPages && (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="font-mono">{mat.durationOrPages}</span>
                                      </>
                                    )}
                                  </div>
                                  <h4 className="font-display text-sm font-bold text-slate-900">
                                    {mat.title}
                                  </h4>
                                  <p className="text-xs text-slate-500 mt-0.5">
                                    {mat.unitTopic} · {mat.teacherName}
                                  </p>
                                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                                    {mat.description}
                                  </p>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => setPreviewMaterial(mat)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  <i
                                    className={`bi ${
                                      mat.materialType === 'Video Lesson'
                                        ? 'bi-play-fill'
                                        : 'bi-book'
                                    }`}
                                    aria-hidden="true"
                                  />
                                  <span>
                                    {mat.materialType === 'Video Lesson' ? 'Watch' : 'Read Tute'}
                                  </span>
                                </button>
                              </div>

                              <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                                <span
                                  className={
                                    mat.visibility === 'public'
                                      ? 'text-emerald-700 font-medium flex items-center gap-1'
                                      : 'text-slate-500 flex items-center gap-1'
                                  }
                                >
                                  <i
                                    className={`bi ${
                                      mat.visibility === 'public' ? 'bi-globe2' : 'bi-lock'
                                    }`}
                                    aria-hidden="true"
                                  />
                                  <span>
                                    {mat.visibility === 'public'
                                      ? 'Live on Guest Website'
                                      : 'Students Only'}
                                  </span>
                                </span>

                                <div className="flex flex-wrap items-center gap-3">
                                  {mat.tuteContent && (
                                    <button
                                      type="button"
                                      onClick={() => downloadTuteAsFile(mat)}
                                      className="text-slate-600 hover:text-slate-900 font-medium cursor-pointer"
                                    >
                                      Download Tute
                                    </button>
                                  )}
                                  {canModify && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => handleToggleMaterialVisibility(mat)}
                                        className="text-blue-700 hover:underline font-medium cursor-pointer"
                                      >
                                        {mat.visibility === 'public'
                                          ? 'Restrict to Students'
                                          : 'Publish to Guest Page'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleEditMaterial(mat)}
                                        className="text-slate-700 hover:underline font-medium cursor-pointer"
                                      >
                                        Edit
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteMaterial(mat)}
                                        className="text-slate-500 hover:text-red-700 font-medium cursor-pointer"
                                      >
                                        Delete
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ============================================================ */}
              {/* TAB 5: CLASS NOTICES */}
              {/* ============================================================ */}
              {activeTab === 'notices' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
                    <h2 className="font-display text-base font-bold text-slate-900 mb-1">
                      Post Class Notice
                    </h2>
                    <p className="text-xs text-slate-500 mb-5">
                      Announce extra seminars, paper class timings, or tute distribution updates.
                    </p>
                    <form onSubmit={handlePublishNotice} className="space-y-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Notice Title
                        </label>
                        <input
                          type="text"
                          required
                          minLength={3}
                          maxLength={140}
                          value={noticeTitle}
                          onChange={(e) => setNoticeTitle(e.target.value)}
                          placeholder="e.g., Extra A/L Physics Paper Discussion This Sunday"
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Category
                          </label>
                          <select
                            value={noticeCategory}
                            onChange={(e) =>
                              setNoticeCategory(e.target.value as AnnouncementCategory)
                            }
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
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
                            value={noticeAudience}
                            onChange={(e) =>
                              setNoticeAudience(e.target.value as AnnouncementAudience)
                            }
                            className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                          >
                            <option value="all">Public (Guest Page &amp; Students)</option>
                            <option value="students">Students Only</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Message
                        </label>
                        <textarea
                          rows={4}
                          required
                          minLength={10}
                          maxLength={800}
                          value={noticeBody}
                          onChange={(e) => setNoticeBody(e.target.value)}
                          placeholder="Share date, Zoom/Hall details, or syllabus units to prepare..."
                          className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={publishingNotice}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
                      >
                        <i className="bi bi-megaphone-fill" aria-hidden="true" />
                        <span>{publishingNotice ? 'Publishing...' : 'Publish Class Notice'}</span>
                      </button>
                    </form>
                  </div>

                  <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-200">
                      <h3 className="font-display text-sm font-bold text-slate-900">
                        Recent Institute &amp; Class Notices ({announcements.length})
                      </h3>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {announcements.length === 0 ? (
                        <div className="p-8 text-center text-xs text-slate-500">
                          No announcements published yet.
                        </div>
                      ) : (
                        announcements.map((ann) => (
                          <div key={ann.id} className="p-5">
                            <p className="text-xs text-slate-500 mb-1">
                              <span className="font-semibold text-blue-700">{ann.category}</span> ·{' '}
                              {ann.publishedBy} ·{' '}
                              {ann.audience === 'all' ? 'Public Guest Page' : 'Students Only'}
                            </p>
                            <h4 className="font-display text-sm font-bold text-slate-900 mb-1">
                              {ann.title}
                            </h4>
                            <p className="text-xs text-slate-600 leading-relaxed">{ann.body}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ============================================================ */}
              {/* TAB 6: TEACHER PROFILE */}
              {/* ============================================================ */}
              {activeTab === 'profile' && (
                <div className="max-w-2xl bg-white border border-slate-200 rounded-xl p-6">
                  <h2 className="font-display text-base font-bold text-slate-900 mb-1">
                    Teacher Profile Details
                  </h2>
                  <p className="text-xs text-slate-500 mb-6">
                    Your teacher name appears alongside the courses, Zoom/Teams sessions, tutes,
                    and videos you publish.
                  </p>
                  <form onSubmit={handleSaveProfile} className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Display Name (Use Mr. / Ms.)
                      </label>
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={100}
                        value={profileName}
                        onChange={(e) => setProfileName(e.target.value)}
                        placeholder="e.g., Mr. Aravinda Perera"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Primary A/L or O/L Subject
                      </label>
                      <select
                        value={profileSubject}
                        onChange={(e) => setProfileSubject(e.target.value as CourseSubject)}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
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
                        Qualifications &amp; Teaching Bio
                      </label>
                      <textarea
                        rows={3}
                        maxLength={200}
                        value={profileQualifications}
                        onChange={(e) => setProfileQualifications(e.target.value)}
                        placeholder="e.g., B.Sc. (Hons) Mathematics, University of Colombo · 12 years A/L Combined Maths"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
                      />
                    </div>

                    <div className="pt-2 flex items-center justify-between">
                      <p className="text-xs font-mono text-slate-500">{user.email}</p>
                      <button
                        type="submit"
                        disabled={savingProfile}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
                      >
                        <i className="bi bi-check2-circle" aria-hidden="true" />
                        <span>{savingProfile ? 'Saving...' : 'Save Teacher Profile'}</span>
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Preview Modal for Tutes & Videos */}
      {previewMaterial && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="teacher-preview-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 bg-[#0B162C] text-white flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-mono text-amber-300 mb-1">
                  {previewMaterial.materialType} · {previewMaterial.courseCode} ·{' '}
                  {previewMaterial.subject}
                </p>
                <h2 id="teacher-preview-title" className="font-display text-lg font-bold">
                  {previewMaterial.title}
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  {previewMaterial.teacherName} · {previewMaterial.unitTopic}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewMaterial(null)}
                aria-label="Close preview"
                className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
              >
                <i className="bi bi-x-lg text-sm" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {modalEmbedUrl && (
                <div className="aspect-video rounded-lg overflow-hidden bg-slate-950 border border-slate-200">
                  <iframe
                    src={modalEmbedUrl}
                    title={previewMaterial.title}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              )}

              <p className="text-sm text-slate-700 leading-relaxed">
                {previewMaterial.description}
              </p>

              {previewMaterial.tuteContent && (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-5">
                  <p className="text-xs font-semibold text-slate-700 mb-2 flex items-center gap-1.5">
                    <i className="bi bi-file-earmark-text text-blue-700" aria-hidden="true" />
                    <span>Tute / Lesson Study Notes</span>
                  </p>
                  <pre className="text-xs font-mono text-slate-800 whitespace-pre-wrap leading-relaxed">
                    {previewMaterial.tuteContent}
                  </pre>
                </div>
              )}

              <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {previewMaterial.tuteContent && (
                    <button
                      type="button"
                      onClick={() => downloadTuteAsFile(previewMaterial)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                    >
                      <i className="bi bi-download" aria-hidden="true" />
                      <span>Download Tute Sheet</span>
                    </button>
                  )}
                  {previewMaterial.resourceUrl && (
                    <a
                      href={previewMaterial.resourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg"
                    >
                      <i className="bi bi-box-arrow-up-right" aria-hidden="true" />
                      <span>Open External Resource</span>
                    </a>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setPreviewMaterial(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
