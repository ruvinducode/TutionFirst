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

// Validation constants synchronized verbatim with firebase-blueprint.json & firestore.rules
export const SCHEMA_PATTERNS = {
  id: /^[a-zA-Z0-9_\-]+$/,
  courseCode: /^[A-Z]{2,5}-[0-9]{3,4}$/,
  rollNumber: /^TF-[0-9]{4}-[0-9]{4}$/,
  portalPasscode: /^[A-Z0-9\-]+$/,
  receiptNumber: /^RCP-[0-9]{4}-[A-Z0-9]{4,8}$/,
  cardLast4: /^([0-9]{4})?$/,
  isoDate: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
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
} as const;

export interface AdminRole {
  id: string;
  uid: string;
  email: string;
  fullName: string;
  designation: string;
  createdAt?: Timestamp | null;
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

export type AppView = 'guest' | 'login' | 'student' | 'admin';
export type PortalLoginTarget = 'student' | 'admin';
