/**
 * Security Rules Verification Suite for TutionFirst (Dirty Dozen Adversarial Payloads)
 * Documents and validates every invariant specified in security_spec.md against firestore.rules.
 */

export interface AdversarialTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  actor: {
    uid: string | null;
    email?: string;
    email_verified?: boolean;
  };
  payload?: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
  enforcingRule: string;
}

export const dirtyDozenPayloads: AdversarialTestCase[] = [
  {
    id: 1,
    name: 'Self-Assigned Admin Privilege Escalation',
    operation: 'create',
    path: '/admins/student_1',
    actor: { uid: 'student_1', email: 'student1@example.com', email_verified: true },
    payload: {
      uid: 'student_1',
      email: 'student1@example.com',
      fullName: 'Attacker',
      designation: 'Dean',
      createdAt: 'SERVER_TIMESTAMP',
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingRule: 'admins.create requires isAdmin()',
  },
  {
    id: 2,
    name: 'Unverified Admin Email Spoof',
    operation: 'create',
    path: '/courses/mth_101',
    actor: { uid: 'spoof_uid', email: 'ruvindunavodya8@gmail.com', email_verified: false },
    payload: { code: 'MTH-101', title: 'Spoofed Course', isActive: true },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingRule: 'isBootstrappedAdmin() mandates email_verified == true',
  },
  {
    id: 3,
    name: 'Cross-Student PII Read',
    operation: 'get',
    path: '/students/student_2',
    actor: { uid: 'student_1', email: 'student1@example.com', email_verified: true },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingRule: 'students.get restricts to isOwner(studentId) || isAdmin()',
  },
  {
    id: 4,
    name: 'Shadow Field Injection on Student Profile',
    operation: 'update',
    path: '/students/student_1',
    actor: { uid: 'student_1', email: 'student1@example.com', email_verified: true },
    payload: { fullName: 'Student One', isVerifiedAdmin: true, updatedAt: 'SERVER_TIMESTAMP' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingRule: 'isValidStudent() hasOnly() + affectedKeys().hasOnly()',
  },
  {
    id: 5,
    name: 'Student Status & Roll Number Tampering',
    operation: 'update',
    path: '/students/student_1',
    actor: { uid: 'student_1', email: 'student1@example.com', email_verified: true },
    payload: { status: 'active', rollNumber: 'TF-2026-9999', updatedAt: 'SERVER_TIMESTAMP' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingRule: 'Tiered student update requires existing().status == active and excludes status/rollNumber',
  },
  {
    id: 6,
    name: 'Orphaned Enrollment Creation',
    operation: 'create',
    path: '/enrollments/enr_orphan',
    actor: { uid: 'student_1', email: 'student1@example.com', email_verified: true },
    payload: { studentId: 'student_1', courseId: 'nonexistent_course', status: 'active' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingRule: 'enrollments.create enforces exists(/courses/$(courseId)) and exists(/students/$(studentId))',
  },
  {
    id: 7,
    name: 'Fee Amount Tampering on Payment Update',
    operation: 'update',
    path: '/payments/pay_1',
    actor: { uid: 'student_1', email: 'student1@example.com', email_verified: true },
    payload: { amount: 1, status: 'paid', paymentMethod: 'Card', cardLast4: '4242', paidAt: '2026-12-12T10:00:00Z' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingRule: 'payments.update locks incoming().amount == existing().amount and excludes amount from affectedKeys',
  },
  {
    id: 8,
    name: 'Terminal Paid Receipt Mutation',
    operation: 'update',
    path: '/payments/pay_already_paid',
    actor: { uid: 'student_1', email: 'student1@example.com', email_verified: true },
    payload: { status: 'refunded', paymentMethod: 'Card', cardLast4: '0000' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingRule: 'payments.update terminal lock requires existing().status in [pending, overdue]',
  },
  {
    id: 9,
    name: 'Client Timestamp Forgery',
    operation: 'create',
    path: '/inquiries/inq_1',
    actor: { uid: 'student_1', email: 'student1@example.com', email_verified: true },
    payload: { submitterUid: 'student_1', createdAt: '2020-01-01T00:00:00Z', status: 'new' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingRule: 'inquiries.create requires incoming().createdAt == request.time',
  },
  {
    id: 10,
    name: 'Document ID Poisoning Attack',
    operation: 'create',
    path: `/students/${'a'.repeat(150)}`,
    actor: { uid: 'student_1', email: 'student1@example.com', email_verified: true },
    payload: { uid: 'student_1' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingRule: 'isValidId() limits ID to <= 128 chars matching ^[a-zA-Z0-9_\\-]+$',
  },
  {
    id: 11,
    name: 'Unauthorized Blanket List Scrape on Payments',
    operation: 'list',
    path: '/payments',
    actor: { uid: 'student_1', email: 'student1@example.com', email_verified: true },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingRule: 'payments.list mandates existing().studentId == request.auth.uid for non-admins',
  },
  {
    id: 12,
    name: 'Credential Invite Hijack by Another Student',
    operation: 'update',
    path: '/credentialInvites/inv_1',
    actor: { uid: 'student_2', email: 'student2@example.com', email_verified: true },
    payload: { status: 'claimed', claimedByUid: 'student_2' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingRule: 'credentialInvites.update requires existing().studentEmail == request.auth.token.email',
  },
  {
    id: 13,
    name: 'Admin-Verified Attendance Overwrite by Student',
    operation: 'update',
    path: '/attendance/att_2026-12-12_student_1_mth_1201',
    actor: { uid: 'student_1', email: 'student1@example.com', email_verified: true },
    payload: { status: 'present', markedByRole: 'student', updatedAt: 'SERVER_TIMESTAMP' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingRule: 'attendance.update locks records where existing().markedByRole == admin from student edits',
  },
  {
    id: 14,
    name: 'Cross-Student Attendance Forgery',
    operation: 'create',
    path: '/attendance/att_2026-12-12_student_2_mth_1201',
    actor: { uid: 'student_1', email: 'student1@example.com', email_verified: true },
    payload: { studentId: 'student_2', courseId: 'mth_1201', status: 'present', markedByRole: 'admin' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcingRule: 'attendance.create restricts students to own studentId, markedByRole == student, and present/late statuses',
  },
];
