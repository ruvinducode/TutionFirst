import type { Timestamp } from 'firebase/firestore';

export type CourseSubject =
  | 'Combined Maths'
  | 'Physics'
  | 'Chemistry'
  | 'Biology'
  | 'ICT'
  | 'Accounting'
  | 'Economics'
  | 'O/L Mathematics'
  | 'O/L Science'
  | 'O/L English';

export type CourseMode = 'In-Person' | 'Live Online' | 'Hybrid';
export type CourseImageKey = 'mathematics' | 'physics' | 'chemistry' | 'computer_science' | 'campus';
export type StudentStatus = 'active' | 'suspended' | 'graduated';
export type EnrollmentStatus = 'active' | 'completed' | 'dropped';
export type PaymentStatus = 'pending' | 'paid' | 'overdue' | 'refunded';
export type PaymentMethod = 'Unpaid' | 'Card' | 'Bank Transfer' | 'Online Wallet';
export type AnnouncementCategory = 'Exam Schedule' | 'Fee Notice' | 'Academic Update' | 'Campus Event';
export type AnnouncementAudience = 'all' | 'students';
export type InviteStatus = 'issued' | 'claimed' | 'revoked';
export type InquiryStatus = 'new' | 'contacted' | 'enrolled';
export type AttendanceStatus = 'present' | 'late' | 'absent' | 'excused';
export type AttendanceMarkerRole = 'student' | 'admin';
export type TeacherStatus = 'active' | 'inactive';
export type OnlinePlatform = 'Zoom' | 'Microsoft Teams';
export type OnlineSessionType = 'Theory Class' | 'Revision' | 'Paper Discussion' | 'Q&A Clinic';
export type OnlineSessionStatus = 'scheduled' | 'live' | 'completed' | 'cancelled';
export type ResourceVisibility = 'public' | 'students';
export type MaterialType =
  | 'Tute'
  | 'Video Lesson'
  | 'Past Paper'
  | 'Marking Scheme'
  | 'Short Note'
  | 'Assignment';

export const COURSE_SUBJECTS: CourseSubject[] = [
  'Combined Maths',
  'Physics',
  'Chemistry',
  'Biology',
  'ICT',
  'Accounting',
  'Economics',
  'O/L Mathematics',
  'O/L Science',
  'O/L English',
];

export const COURSE_MODES: CourseMode[] = ['In-Person', 'Live Online', 'Hybrid'];

export const ANNOUNCEMENT_CATEGORIES: AnnouncementCategory[] = [
  'Exam Schedule',
  'Fee Notice',
  'Academic Update',
  'Campus Event',
];

export const ATTENDANCE_STATUSES: AttendanceStatus[] = [
  'present',
  'late',
  'absent',
  'excused',
];

export const ONLINE_PLATFORMS: OnlinePlatform[] = ['Zoom', 'Microsoft Teams'];

export const ONLINE_SESSION_TYPES: OnlineSessionType[] = [
  'Theory Class',
  'Revision',
  'Paper Discussion',
  'Q&A Clinic',
];

export const MATERIAL_TYPES: MaterialType[] = [
  'Tute',
  'Video Lesson',
  'Past Paper',
  'Marking Scheme',
  'Short Note',
  'Assignment',
];

// Validation constants synchronized verbatim with firebase-blueprint.json & firestore.rules
export const SCHEMA_PATTERNS = {
  id: /^[a-zA-Z0-9_\-]+$/,
  courseCode: /^[A-Z]{2,5}-[0-9]{3,4}$/,
  rollNumber: /^TF-[0-9]{4}-[0-9]{4}$/,
  portalPasscode: /^[A-Z0-9\-]+$/,
  teacherInviteCode: /^TCH-[0-9]{4}-[A-Z0-9]{4,8}$/,
  receiptNumber: /^RCP-[0-9]{4}-[A-Z0-9]{4,8}$/,
  cardLast4: /^([0-9]{4})?$/,
  isoDate: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  httpsUrl: /^https:\/\/.*$/,
} as const;

export const SCHEMA_LIMITS = {
  fullNameMax: 100,
  emailMax: 120,
  phoneMax: 30,
  gradeLevelMax: 40,
  guardianNameMax: 100,
  courseCodeMax: 24,
  courseTitleMax: 120,
  instructorNameMax: 80,
  scheduleMax: 100,
  summaryMax: 400,
  announcementTitleMax: 140,
  announcementBodyMax: 800,
  inquiryMessageMax: 600,
  remarksMax: 240,
  qualificationsMax: 200,
  sessionTitleMax: 140,
  meetingUrlMax: 500,
  meetingIdMax: 60,
  meetingPasscodeMax: 40,
  startTimeMax: 40,
  sessionDescriptionMax: 500,
  materialTitleMax: 140,
  unitTopicMax: 100,
  materialDescriptionMax: 600,
  tuteContentMax: 6000,
  fileNameMax: 140,
  durationOrPagesMax: 40,
} as const;

export interface AdminRole {
  id: string;
  uid: string;
  email: string;
  fullName: string;
  designation: string;
  createdAt?: Timestamp | null;
}

export interface TeacherProfile {
  id: string;
  uid: string;
  email: string;
  fullName: string;
  subject: CourseSubject;
  qualifications: string;
  inviteCode: string;
  status: TeacherStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface TeacherInvite {
  id: string;
  inviteCode: string;
  teacherEmail: string;
  teacherName: string;
  subject: CourseSubject;
  status: InviteStatus;
  claimedByUid: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface OnlineClassSession {
  id: string;
  courseId: string;
  courseCode: string;
  subject: CourseSubject;
  title: string;
  teacherUid: string;
  teacherName: string;
  platform: OnlinePlatform;
  meetingUrl: string;
  meetingId: string;
  passcode: string;
  sessionDate: string;
  startTime: string;
  sessionType: OnlineSessionType;
  description: string;
  visibility: ResourceVisibility;
  status: OnlineSessionStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface StudyMaterial {
  id: string;
  courseId: string;
  courseCode: string;
  subject: CourseSubject;
  title: string;
  materialType: MaterialType;
  unitTopic: string;
  gradeLevel: string;
  teacherUid: string;
  teacherName: string;
  description: string;
  resourceUrl: string;
  tuteContent: string;
  fileName: string;
  durationOrPages: string;
  visibility: ResourceVisibility;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Course {
  id: string;
  code: string;
  title: string;
  subject: CourseSubject;
  gradeLevel: string;
  mode: CourseMode;
  instructorName: string;
  schedule: string;
  monthlyFee: number;
  seatsTotal: number;
  seatsEnrolled: number;
  summary: string;
  imageKey: CourseImageKey;
  isActive: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface StudentProfile {
  id: string;
  uid: string;
  rollNumber: string;
  fullName: string;
  email: string;
  phone: string;
  gradeLevel: string;
  guardianName: string;
  portalPasscode: string;
  status: StudentStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Enrollment {
  id: string;
  studentId: string;
  studentName: string;
  courseId: string;
  courseCode: string;
  courseTitle: string;
  monthlyFee: number;
  status: EnrollmentStatus;
  attendanceRate: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface FeePayment {
  id: string;
  receiptNumber: string;
  studentId: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
  billingMonth: string;
  amount: number;
  status: PaymentStatus;
  paymentMethod: PaymentMethod;
  cardLast4: string;
  paidAt: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface Announcement {
  id: string;
  title: string;
  category: AnnouncementCategory;
  body: string;
  audience: AnnouncementAudience;
  publishedBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CredentialInvite {
  id: string;
  rollNumber: string;
  studentEmail: string;
  studentName: string;
  gradeLevel: string;
  portalPasscode: string;
  status: InviteStatus;
  claimedByUid: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface AdmissionInquiry {
  id: string;
  submitterUid: string;
  fullName: string;
  email: string;
  phone: string;
  interestedSubject: string;
  message: string;
  status: InquiryStatus;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface AttendanceRecord {
  id: string;
  date: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  courseId: string;
  courseCode: string;
  courseTitle: string;
  status: AttendanceStatus;
  markedByRole: AttendanceMarkerRole;
  markedByName: string;
  remarks: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export type AppView = 'guest' | 'login' | 'student' | 'teacher' | 'admin';
export type PortalLoginTarget = 'student' | 'teacher' | 'admin';
