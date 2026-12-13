import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  DEFAULT_ANNOUNCEMENTS,
  DEFAULT_CATALOG_COURSES,
  DEFAULT_ONLINE_CLASSES,
  DEFAULT_STUDY_MATERIALS,
} from '../data/catalogDefaults';
import type {
  AdminRole,
  AdmissionInquiry,
  Announcement,
  AttendanceRecord,
  AttendanceStatus,
  Course,
  CourseSubject,
  CredentialInvite,
  Enrollment,
  FeePayment,
  InquiryStatus,
  OnlineClassSession,
  PaymentMethod,
  PaymentStatus,
  StudentProfile,
  StudentStatus,
  StudyMaterial,
  TeacherInvite,
  TeacherProfile,
  TeacherStatus,
} from '../types/institute';
import { SCHEMA_LIMITS, SCHEMA_PATTERNS } from '../types/institute';

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 64);
  return cleaned || `doc_${Date.now()}`;
}

export function generateRollNumber(): string {
  const year = new Date().getFullYear();
  const suffix = String(Math.floor(1000 + Math.random() * 9000));
  return `TF-${year}-${suffix}`;
}

export function generatePasscode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let part = '';
  for (let i = 0; i < 6; i += 1) {
    part += chars[Math.floor(Math.random() * chars.length)];
  }
  return `TF-${part}`;
}

export function generateReceiptNumber(): string {
  const year = new Date().getFullYear();
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `RCP-${year}-${suffix}`;
}

export function getCurrentBillingMonth(): string {
  return new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

// ============================================================================
// Courses (Public Catalog & Admin Management)
// ============================================================================

export async function fetchActiveCourses(): Promise<Course[]> {
  const path = 'courses';
  try {
    const q = query(collection(db, path), where('isActive', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Course, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllCoursesAdmin(): Promise<Course[]> {
  const path = 'courses';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Course, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveCourseAdmin(
  courseId: string | null,
  input: Omit<Course, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const code = input.code.trim().toUpperCase().slice(0, SCHEMA_LIMITS.courseCodeMax);
  if (!SCHEMA_PATTERNS.courseCode.test(code)) {
    throw new Error('Course code must follow format like MTH-1201 (2–5 uppercase letters, hyphen, 3–4 digits).');
  }
  const id = courseId ? sanitizeId(courseId) : sanitizeId(code.toLowerCase());
  const path = `courses/${id}`;
  const docRef = doc(db, 'courses', id);

  try {
    const existing = courseId ? await getDoc(docRef) : null;
    const basePayload = {
      code,
      title: input.title.trim().slice(0, SCHEMA_LIMITS.courseTitleMax),
      subject: input.subject,
      gradeLevel: input.gradeLevel.trim().slice(0, SCHEMA_LIMITS.gradeLevelMax),
      mode: input.mode,
      instructorName: input.instructorName.trim().slice(0, SCHEMA_LIMITS.instructorNameMax),
      schedule: input.schedule.trim().slice(0, SCHEMA_LIMITS.scheduleMax),
      monthlyFee: Math.max(1, Math.min(100000, Number(input.monthlyFee))),
      seatsTotal: Math.max(1, Math.min(500, Math.round(Number(input.seatsTotal)))),
      seatsEnrolled: Math.max(
        0,
        Math.min(
          Math.round(Number(input.seatsTotal)),
          Math.round(Number(input.seatsEnrolled)),
        ),
      ),
      summary: input.summary.trim().slice(0, SCHEMA_LIMITS.summaryMax),
      imageKey: input.imageKey,
      isActive: Boolean(input.isActive),
      updatedAt: serverTimestamp(),
    };

    if (existing && existing.exists()) {
      await updateDoc(docRef, basePayload);
    } else {
      await setDoc(docRef, {
        ...basePayload,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingOrWriteOp(Boolean(courseId)), path);
  }
}

function existingOrWriteOp(isUpdate: boolean): OperationType {
  return isUpdate ? OperationType.UPDATE : OperationType.CREATE;
}

export async function deleteCourseAdmin(courseId: string): Promise<void> {
  const path = `courses/${courseId}`;
  try {
    await deleteDoc(doc(db, 'courses', courseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function initializeInstituteCatalogAdmin(): Promise<number> {
  const path = 'courses';
  try {
    const batch = writeBatch(db);
    let count = 0;

    for (const c of DEFAULT_CATALOG_COURSES) {
      const ref = doc(db, 'courses', c.id);
      batch.set(ref, {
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
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count += 1;
    }

    for (const ann of DEFAULT_ANNOUNCEMENTS) {
      const ref = doc(db, 'announcements', ann.id);
      batch.set(ref, {
        title: ann.title,
        category: ann.category,
        body: ann.body,
        audience: ann.audience,
        publishedBy: ann.publishedBy,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count += 1;
    }

    await batch.commit();
    return count;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ============================================================================
// Admin Registry
// ============================================================================

export async function checkIsAdminUser(uid: string): Promise<boolean> {
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchAdminsList(): Promise<AdminRole[]> {
  const path = 'admins';
  try {
    const snap = await getDocs(query(collection(db, path), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdminRole, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addAdminRole(input: {
  uid: string;
  email: string;
  fullName: string;
  designation: string;
}): Promise<void> {
  const uid = sanitizeId(input.uid.trim());
  const path = `admins/${uid}`;
  try {
    await setDoc(doc(db, 'admins', uid), {
      uid,
      email: input.email.trim().toLowerCase().slice(0, SCHEMA_LIMITS.emailMax),
      fullName: input.fullName.trim().slice(0, SCHEMA_LIMITS.fullNameMax),
      designation: input.designation.trim().slice(0, 80),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminRole(adminUid: string): Promise<void> {
  const path = `admins/${adminUid}`;
  try {
    await deleteDoc(doc(db, 'admins', adminUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// Students & Credential Invites
// ============================================================================

export async function fetchStudentProfile(uid: string): Promise<StudentProfile | null> {
  const path = `students/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'students', uid));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<StudentProfile, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function ensureStudentProfile(params: {
  uid: string;
  email: string;
  fullName: string;
  gradeLevel?: string;
  rollNumber?: string;
  portalPasscode?: string;
}): Promise<StudentProfile> {
  const existing = await fetchStudentProfile(params.uid);
  if (existing) return existing;

  // Check if an Admin issued a credential invite for this email
  const validPassedRoll =
    params.rollNumber && SCHEMA_PATTERNS.rollNumber.test(params.rollNumber.trim().toUpperCase())
      ? params.rollNumber.trim().toUpperCase()
      : null;
  const validPassedCode =
    params.portalPasscode &&
    params.portalPasscode.trim().length >= 6 &&
    SCHEMA_PATTERNS.portalPasscode.test(params.portalPasscode.trim().toUpperCase())
      ? params.portalPasscode.trim().toUpperCase()
      : null;

  let rollNumber = validPassedRoll ?? generateRollNumber();
  let portalPasscode = validPassedCode ?? generatePasscode();
  let gradeLevel = params.gradeLevel ?? 'G.C.E. A/L (Grade 12–13)';
  let fullName = params.fullName.trim() || params.email.split('@')[0] || 'TutionFirst Student';
  let matchedInviteId: string | null = null;

  try {
    const inviteQ = query(
      collection(db, 'credentialInvites'),
      where('studentEmail', '==', params.email.toLowerCase()),
      limit(5),
    );
    const inviteSnap = await getDocs(inviteQ);
    const issuedDoc = inviteSnap.docs.find((d) => d.data().status === 'issued');
    if (issuedDoc) {
      const data = issuedDoc.data() as Omit<CredentialInvite, 'id'>;
      rollNumber = data.rollNumber;
      portalPasscode = data.portalPasscode;
      gradeLevel = data.gradeLevel;
      fullName = data.studentName || fullName;
      matchedInviteId = issuedDoc.id;
    }
  } catch {
    // Non-fatal if invite query returns empty or unavailable
  }

  const path = `students/${params.uid}`;
  try {
    const safeName = fullName.length >= 2 ? fullName.slice(0, SCHEMA_LIMITS.fullNameMax) : 'TutionFirst Student';
    const payload = {
      uid: params.uid,
      rollNumber,
      fullName: safeName,
      email: params.email.trim().toLowerCase().slice(0, SCHEMA_LIMITS.emailMax),
      phone: '',
      gradeLevel: gradeLevel.slice(0, SCHEMA_LIMITS.gradeLevelMax),
      guardianName: '',
      portalPasscode,
      status: 'active' as StudentStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'students', params.uid), payload);

    if (matchedInviteId) {
      await updateDoc(doc(db, 'credentialInvites', matchedInviteId), {
        status: 'claimed',
        claimedByUid: params.uid,
        updatedAt: serverTimestamp(),
      });
    }

    const created = await fetchStudentProfile(params.uid);
    if (!created) throw new Error('Unable to load created student profile.');
    return created;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateStudentSelfProfile(
  uid: string,
  updates: { fullName: string; phone: string; gradeLevel: string; guardianName: string },
): Promise<void> {
  const path = `students/${uid}`;
  try {
    await updateDoc(doc(db, 'students', uid), {
      fullName: updates.fullName.trim().slice(0, SCHEMA_LIMITS.fullNameMax),
      phone: updates.phone.trim().slice(0, SCHEMA_LIMITS.phoneMax),
      gradeLevel: updates.gradeLevel.trim().slice(0, SCHEMA_LIMITS.gradeLevelMax),
      guardianName: updates.guardianName.trim().slice(0, SCHEMA_LIMITS.guardianNameMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAllStudentsAdmin(): Promise<StudentProfile[]> {
  const path = 'students';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudentProfile, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateStudentStatusAdmin(uid: string, status: StudentStatus): Promise<void> {
  const path = `students/${uid}`;
  try {
    await updateDoc(doc(db, 'students', uid), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchCredentialInvitesAdmin(): Promise<CredentialInvite[]> {
  const path = 'credentialInvites';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CredentialInvite, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCredentialInviteAdmin(input: {
  studentName: string;
  studentEmail: string;
  gradeLevel: string;
  rollNumber?: string;
  portalPasscode?: string;
}): Promise<CredentialInvite> {
  const rollNumber = (input.rollNumber?.trim().toUpperCase() || generateRollNumber()).slice(0, 32);
  const portalPasscode = (input.portalPasscode?.trim().toUpperCase() || generatePasscode()).slice(0, 32);
  if (!SCHEMA_PATTERNS.rollNumber.test(rollNumber)) {
    throw new Error('Roll number must follow format TF-2026-1042.');
  }
  if (!SCHEMA_PATTERNS.portalPasscode.test(portalPasscode) || portalPasscode.length < 6) {
    throw new Error('Portal passcode must be at least 6 uppercase letters, digits, or hyphens.');
  }

  const id = sanitizeId(`inv_${rollNumber.toLowerCase()}`);
  const path = `credentialInvites/${id}`;
  try {
    const payload = {
      rollNumber,
      studentEmail: input.studentEmail.trim().toLowerCase().slice(0, SCHEMA_LIMITS.emailMax),
      studentName: input.studentName.trim().slice(0, SCHEMA_LIMITS.fullNameMax),
      gradeLevel: input.gradeLevel.trim().slice(0, SCHEMA_LIMITS.gradeLevelMax),
      portalPasscode,
      status: 'issued' as const,
      claimedByUid: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'credentialInvites', id), payload);
    return {
      id,
      ...payload,
      createdAt: null,
      updatedAt: null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function revokeCredentialInviteAdmin(inviteId: string): Promise<void> {
  const path = `credentialInvites/${inviteId}`;
  try {
    await updateDoc(doc(db, 'credentialInvites', inviteId), {
      status: 'revoked',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ============================================================================
// Enrollments
// ============================================================================

export async function fetchStudentEnrollments(studentId: string): Promise<Enrollment[]> {
  const path = 'enrollments';
  try {
    const q = query(collection(db, path), where('studentId', '==', studentId), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Enrollment, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllEnrollmentsAdmin(): Promise<Enrollment[]> {
  const path = 'enrollments';
  try {
    const snap = await getDocs(query(collection(db, path), limit(150)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Enrollment, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function enrollInCourse(params: {
  student: StudentProfile;
  course: Course;
}): Promise<{ enrollmentId: string; paymentId: string }> {
  const enrollmentId = sanitizeId(`enr_${params.student.uid.slice(0, 12)}_${params.course.id}`);
  const paymentId = sanitizeId(`pay_${params.student.uid.slice(0, 12)}_${params.course.id}_${Date.now()}`);
  const path = `enrollments/${enrollmentId}`;

  try {
    await setDoc(doc(db, 'enrollments', enrollmentId), {
      studentId: params.student.uid,
      studentName: params.student.fullName.slice(0, SCHEMA_LIMITS.fullNameMax),
      courseId: params.course.id,
      courseCode: params.course.code,
      courseTitle: params.course.title.slice(0, SCHEMA_LIMITS.courseTitleMax),
      monthlyFee: params.course.monthlyFee,
      status: 'active',
      attendanceRate: 100,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'payments', paymentId), {
      receiptNumber: generateReceiptNumber(),
      studentId: params.student.uid,
      studentName: params.student.fullName.slice(0, SCHEMA_LIMITS.fullNameMax),
      courseId: params.course.id,
      courseTitle: params.course.title.slice(0, SCHEMA_LIMITS.courseTitleMax),
      billingMonth: getCurrentBillingMonth(),
      amount: params.course.monthlyFee,
      status: 'pending',
      paymentMethod: 'Unpaid',
      cardLast4: '',
      paidAt: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return { enrollmentId, paymentId };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function dropEnrollmentStudent(enrollmentId: string): Promise<void> {
  const path = `enrollments/${enrollmentId}`;
  try {
    await updateDoc(doc(db, 'enrollments', enrollmentId), {
      status: 'dropped',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateEnrollmentAttendanceRateAdmin(
  enrollmentId: string,
  attendanceRate: number,
): Promise<void> {
  const path = `enrollments/${enrollmentId}`;
  const clamped = Math.max(0, Math.min(100, Math.round(attendanceRate)));
  try {
    await updateDoc(doc(db, 'enrollments', enrollmentId), {
      attendanceRate: clamped,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ============================================================================
// Online Fee Payments & Invoices
// ============================================================================

export async function fetchStudentPayments(studentId: string): Promise<FeePayment[]> {
  const path = 'payments';
  try {
    const q = query(collection(db, path), where('studentId', '==', studentId), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FeePayment, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllPaymentsAdmin(): Promise<FeePayment[]> {
  const path = 'payments';
  try {
    const snap = await getDocs(query(collection(db, path), limit(150)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FeePayment, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function settleFeePaymentOnline(params: {
  paymentId: string;
  paymentMethod: Exclude<PaymentMethod, 'Unpaid'>;
  cardLast4: string;
}): Promise<void> {
  const path = `payments/${params.paymentId}`;
  const cleanLast4 = params.cardLast4.replace(/\D/g, '').slice(-4);
  const safeLast4 = cleanLast4.length === 4 ? cleanLast4 : '';
  try {
    await updateDoc(doc(db, 'payments', params.paymentId), {
      status: 'paid',
      paymentMethod: params.paymentMethod,
      cardLast4: safeLast4,
      paidAt: new Date().toISOString(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function issueFeeInvoiceAdmin(params: {
  student: StudentProfile;
  course: Course;
  billingMonth: string;
  amount: number;
}): Promise<string> {
  const id = sanitizeId(`inv_${params.student.uid.slice(0, 10)}_${Date.now()}`);
  const path = `payments/${id}`;
  try {
    await setDoc(doc(db, 'payments', id), {
      receiptNumber: generateReceiptNumber(),
      studentId: params.student.uid,
      studentName: params.student.fullName.slice(0, SCHEMA_LIMITS.fullNameMax),
      courseId: params.course.id,
      courseTitle: params.course.title.slice(0, SCHEMA_LIMITS.courseTitleMax),
      billingMonth: params.billingMonth.trim().slice(0, 30),
      amount: Math.max(1, Math.min(100000, Number(params.amount))),
      status: 'pending',
      paymentMethod: 'Unpaid',
      cardLast4: '',
      paidAt: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePaymentStatusAdmin(
  paymentId: string,
  status: PaymentStatus,
): Promise<void> {
  const path = `payments/${paymentId}`;
  try {
    await updateDoc(doc(db, 'payments', paymentId), {
      status,
      paidAt: status === 'paid' ? new Date().toISOString() : '',
      paymentMethod: status === 'paid' ? 'Bank Transfer' : 'Unpaid',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ============================================================================
// Announcements & Admission Inquiries
// ============================================================================

export async function fetchPublicAnnouncements(): Promise<Announcement[]> {
  const path = 'announcements';
  try {
    const q = query(collection(db, path), where('audience', '==', 'all'), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Announcement, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllAnnouncementsSignedIn(): Promise<Announcement[]> {
  const path = 'announcements';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Announcement, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function publishAnnouncementAdmin(input: {
  title: string;
  category: Announcement['category'];
  body: string;
  audience: Announcement['audience'];
  publishedBy: string;
}): Promise<string> {
  const id = sanitizeId(`ann_${Date.now()}`);
  const path = `announcements/${id}`;
  try {
    await setDoc(doc(db, 'announcements', id), {
      title: input.title.trim().slice(0, SCHEMA_LIMITS.announcementTitleMax),
      category: input.category,
      body: input.body.trim().slice(0, SCHEMA_LIMITS.announcementBodyMax),
      audience: input.audience,
      publishedBy: input.publishedBy.trim().slice(0, 80),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteAnnouncementAdmin(id: string): Promise<void> {
  const path = `announcements/${id}`;
  try {
    await deleteDoc(doc(db, 'announcements', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function submitAdmissionInquiry(input: {
  submitterUid: string;
  fullName: string;
  email: string;
  phone: string;
  interestedSubject: string;
  message: string;
}): Promise<string> {
  const id = sanitizeId(`inq_${Date.now()}`);
  const path = `inquiries/${id}`;
  try {
    await setDoc(doc(db, 'inquiries', id), {
      submitterUid: input.submitterUid,
      fullName: input.fullName.trim().slice(0, SCHEMA_LIMITS.fullNameMax),
      email: input.email.trim().toLowerCase().slice(0, SCHEMA_LIMITS.emailMax),
      phone: input.phone.trim().slice(0, SCHEMA_LIMITS.phoneMax),
      interestedSubject: input.interestedSubject.trim().slice(0, 60),
      message: input.message.trim().slice(0, SCHEMA_LIMITS.inquiryMessageMax),
      status: 'new',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchAllInquiriesAdmin(): Promise<AdmissionInquiry[]> {
  const path = 'inquiries';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdmissionInquiry, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateInquiryStatusAdmin(
  inquiryId: string,
  status: InquiryStatus,
): Promise<void> {
  const path = `inquiries/${inquiryId}`;
  try {
    await updateDoc(doc(db, 'inquiries', inquiryId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ============================================================================
// Daily Attendance Tracking & History
// ============================================================================

export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function buildAttendanceDocId(date: string, studentId: string, courseId: string): string {
  return sanitizeId(`att_${date}_${studentId.slice(0, 12)}_${courseId.slice(0, 20)}`);
}

export function computeAttendanceRate(records: AttendanceRecord[]): number {
  if (records.length === 0) return 100;
  const attended = records.filter(
    (r) => r.status === 'present' || r.status === 'late' || r.status === 'excused',
  ).length;
  return Math.round((attended / records.length) * 100);
}

function sortAttendanceNewestFirst(records: AttendanceRecord[]): AttendanceRecord[] {
  return [...records].sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return a.courseCode.localeCompare(b.courseCode);
  });
}

export async function fetchStudentAttendance(studentId: string): Promise<AttendanceRecord[]> {
  const path = 'attendance';
  try {
    const q = query(collection(db, path), where('studentId', '==', studentId), limit(150));
    const snap = await getDocs(q);
    const rows = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AttendanceRecord, 'id'>),
    }));
    return sortAttendanceNewestFirst(rows);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllAttendanceAdmin(): Promise<AttendanceRecord[]> {
  const path = 'attendance';
  try {
    const snap = await getDocs(query(collection(db, path), limit(250)));
    const rows = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AttendanceRecord, 'id'>),
    }));
    return sortAttendanceNewestFirst(rows);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function markStudentSelfAttendance(params: {
  student: StudentProfile;
  course: Course;
  date: string;
  status: 'present' | 'late';
  remarks: string;
}): Promise<string> {
  if (!SCHEMA_PATTERNS.isoDate.test(params.date)) {
    throw new Error('Attendance date must be in YYYY-MM-DD format.');
  }
  const id = buildAttendanceDocId(params.date, params.student.uid, params.course.id);
  const path = `attendance/${id}`;
  const ref = doc(db, 'attendance', id);
  const safeRemarks = params.remarks.trim().slice(0, SCHEMA_LIMITS.remarksMax);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      const existingData = existing.data() as Omit<AttendanceRecord, 'id'>;
      if (existingData.markedByRole === 'admin') {
        throw new Error(
          'This attendance record has already been verified by an administrator and cannot be modified.',
        );
      }
      await updateDoc(ref, {
        status: params.status,
        remarks: safeRemarks,
        updatedAt: serverTimestamp(),
      });
    } else {
      const safeName =
        params.student.fullName.trim().length >= 2
          ? params.student.fullName.trim().slice(0, SCHEMA_LIMITS.fullNameMax)
          : 'TutionFirst Student';
      await setDoc(ref, {
        date: params.date,
        studentId: params.student.uid,
        studentName: safeName,
        rollNumber: params.student.rollNumber,
        courseId: params.course.id,
        courseCode: params.course.code,
        courseTitle: params.course.title.slice(0, SCHEMA_LIMITS.courseTitleMax),
        status: params.status,
        markedByRole: 'student',
        markedByName: safeName,
        remarks: safeRemarks,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    if (error instanceof Error && error.message.includes('verified by an administrator')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function markAttendanceAdmin(params: {
  student: StudentProfile;
  course: Course;
  date: string;
  status: AttendanceStatus;
  remarks: string;
  adminName: string;
}): Promise<string> {
  if (!SCHEMA_PATTERNS.isoDate.test(params.date)) {
    throw new Error('Attendance date must be in YYYY-MM-DD format.');
  }
  const id = buildAttendanceDocId(params.date, params.student.uid, params.course.id);
  const path = `attendance/${id}`;
  const ref = doc(db, 'attendance', id);
  const safeRemarks = params.remarks.trim().slice(0, SCHEMA_LIMITS.remarksMax);
  const safeAdmin =
    params.adminName.trim().length >= 2
      ? params.adminName.trim().slice(0, SCHEMA_LIMITS.fullNameMax)
      : 'TutionFirst Admin';
  const safeStudentName =
    params.student.fullName.trim().length >= 2
      ? params.student.fullName.trim().slice(0, SCHEMA_LIMITS.fullNameMax)
      : 'TutionFirst Student';

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        studentName: safeStudentName,
        rollNumber: params.student.rollNumber,
        courseCode: params.course.code,
        courseTitle: params.course.title.slice(0, SCHEMA_LIMITS.courseTitleMax),
        status: params.status,
        markedByRole: 'admin',
        markedByName: safeAdmin,
        remarks: safeRemarks,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        date: params.date,
        studentId: params.student.uid,
        studentName: safeStudentName,
        rollNumber: params.student.rollNumber,
        courseId: params.course.id,
        courseCode: params.course.code,
        courseTitle: params.course.title.slice(0, SCHEMA_LIMITS.courseTitleMax),
        status: params.status,
        markedByRole: 'admin',
        markedByName: safeAdmin,
        remarks: safeRemarks,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteAttendanceAdmin(attendanceId: string): Promise<void> {
  const path = `attendance/${attendanceId}`;
  try {
    await deleteDoc(doc(db, 'attendance', attendanceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// Teachers Registry & Invites
// ============================================================================

export function generateTeacherInviteCode(): string {
  const year = new Date().getFullYear();
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `TCH-${year}-${suffix}`;
}

export async function fetchTeacherProfile(uid: string): Promise<TeacherProfile | null> {
  const path = `teachers/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'teachers', uid));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<TeacherProfile, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function checkIsActiveTeacherUser(uid: string): Promise<boolean> {
  try {
    const profile = await fetchTeacherProfile(uid);
    return Boolean(profile && profile.status === 'active');
  } catch {
    return false;
  }
}

export async function ensureTeacherProfile(params: {
  uid: string;
  email: string;
  fullName: string;
  isAdmin: boolean;
  inviteCode?: string;
}): Promise<TeacherProfile | null> {
  const existing = await fetchTeacherProfile(params.uid);
  if (existing) {
    return existing.status === 'active' || params.isAdmin ? existing : null;
  }

  const normalizedEmail = params.email.trim().toLowerCase();

  // If Admin, automatically provision a Teacher Profile so Admins can immediately use the Teacher Dashboard
  if (params.isAdmin) {
    const safeName =
      params.fullName.trim().length >= 2
        ? params.fullName.trim().slice(0, SCHEMA_LIMITS.fullNameMax)
        : 'TutionFirst Teacher';
    const path = `teachers/${params.uid}`;
    try {
      await setDoc(doc(db, 'teachers', params.uid), {
        uid: params.uid,
        email: normalizedEmail.slice(0, SCHEMA_LIMITS.emailMax),
        fullName: safeName,
        subject: 'Combined Maths' as CourseSubject,
        qualifications: 'G.C.E. A/L & O/L Tuition Teacher · TutionFirst Sri Lanka',
        inviteCode: '',
        status: 'active' as TeacherStatus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return await fetchTeacherProfile(params.uid);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  // Otherwise check for an issued TeacherInvite matching this email (and optional passed invite code)
  let matchedInvite: TeacherInvite | null = null;
  const cleanCode = params.inviteCode?.trim().toUpperCase() || '';

  try {
    if (cleanCode && SCHEMA_PATTERNS.teacherInviteCode.test(cleanCode)) {
      const codeSnap = await getDoc(doc(db, 'teacherInvites', cleanCode));
      if (codeSnap.exists()) {
        const data = { id: codeSnap.id, ...(codeSnap.data() as Omit<TeacherInvite, 'id'>) };
        if (data.status === 'issued' && data.teacherEmail.toLowerCase() === normalizedEmail) {
          matchedInvite = data;
        }
      }
    }

    if (!matchedInvite) {
      const q = query(
        collection(db, 'teacherInvites'),
        where('teacherEmail', '==', normalizedEmail),
        limit(5),
      );
      const snap = await getDocs(q);
      const issued = snap.docs.find((d) => d.data().status === 'issued');
      if (issued) {
        matchedInvite = { id: issued.id, ...(issued.data() as Omit<TeacherInvite, 'id'>) };
      }
    }
  } catch {
    return null;
  }

  if (!matchedInvite) {
    return null;
  }

  const path = `teachers/${params.uid}`;
  try {
    const safeName =
      matchedInvite.teacherName.trim().length >= 2
        ? matchedInvite.teacherName.trim().slice(0, SCHEMA_LIMITS.fullNameMax)
        : params.fullName.trim().slice(0, SCHEMA_LIMITS.fullNameMax) || 'TutionFirst Teacher';

    await setDoc(doc(db, 'teachers', params.uid), {
      uid: params.uid,
      email: normalizedEmail.slice(0, SCHEMA_LIMITS.emailMax),
      fullName: safeName,
      subject: matchedInvite.subject,
      qualifications: `G.C.E. A/L & O/L ${matchedInvite.subject} Teacher`,
      inviteCode: matchedInvite.inviteCode,
      status: 'active' as TeacherStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await updateDoc(doc(db, 'teacherInvites', matchedInvite.id), {
      status: 'claimed',
      claimedByUid: params.uid,
      updatedAt: serverTimestamp(),
    });

    return await fetchTeacherProfile(params.uid);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTeacherSelfProfile(
  uid: string,
  updates: { fullName: string; subject: CourseSubject; qualifications: string },
): Promise<void> {
  const path = `teachers/${uid}`;
  try {
    await updateDoc(doc(db, 'teachers', uid), {
      fullName: updates.fullName.trim().slice(0, SCHEMA_LIMITS.fullNameMax),
      subject: updates.subject,
      qualifications: updates.qualifications.trim().slice(0, SCHEMA_LIMITS.qualificationsMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAllTeachersAdmin(): Promise<TeacherProfile[]> {
  const path = 'teachers';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TeacherProfile, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateTeacherStatusAdmin(uid: string, status: TeacherStatus): Promise<void> {
  const path = `teachers/${uid}`;
  try {
    await updateDoc(doc(db, 'teachers', uid), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchTeacherInvitesAdmin(): Promise<TeacherInvite[]> {
  const path = 'teacherInvites';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TeacherInvite, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createTeacherInviteAdmin(input: {
  teacherName: string;
  teacherEmail: string;
  subject: CourseSubject;
  inviteCode?: string;
}): Promise<TeacherInvite> {
  const inviteCode = (
    input.inviteCode?.trim().toUpperCase() || generateTeacherInviteCode()
  ).slice(0, 32);

  if (!SCHEMA_PATTERNS.teacherInviteCode.test(inviteCode)) {
    throw new Error('Teacher code must follow format TCH-2026-AB12CD.');
  }

  const path = `teacherInvites/${inviteCode}`;
  try {
    const payload = {
      inviteCode,
      teacherEmail: input.teacherEmail.trim().toLowerCase().slice(0, SCHEMA_LIMITS.emailMax),
      teacherName: input.teacherName.trim().slice(0, SCHEMA_LIMITS.fullNameMax),
      subject: input.subject,
      status: 'issued' as const,
      claimedByUid: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'teacherInvites', inviteCode), payload);
    return {
      id: inviteCode,
      ...payload,
      createdAt: null,
      updatedAt: null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function revokeTeacherInviteAdmin(inviteId: string): Promise<void> {
  const path = `teacherInvites/${inviteId}`;
  try {
    await updateDoc(doc(db, 'teacherInvites', inviteId), {
      status: 'revoked',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ============================================================================
// Live Online Classes (Zoom & Microsoft Teams)
// ============================================================================

function sortOnlineClasses(sessions: OnlineClassSession[]): OnlineClassSession[] {
  return [...sessions].sort((a, b) => {
    if (a.status === 'live' && b.status !== 'live') return -1;
    if (b.status === 'live' && a.status !== 'live') return 1;
    if (a.sessionDate !== b.sessionDate) return a.sessionDate.localeCompare(b.sessionDate);
    return a.startTime.localeCompare(b.startTime);
  });
}

export async function fetchPublicOnlineClasses(): Promise<OnlineClassSession[]> {
  const path = 'onlineClasses';
  try {
    const q = query(collection(db, path), where('visibility', '==', 'public'), limit(60));
    const snap = await getDocs(q);
    return sortOnlineClasses(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OnlineClassSession, 'id'>) })),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllOnlineClassesSignedIn(): Promise<OnlineClassSession[]> {
  const path = 'onlineClasses';
  try {
    const snap = await getDocs(query(collection(db, path), limit(100)));
    return sortOnlineClasses(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<OnlineClassSession, 'id'>) })),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveOnlineClassSession(
  sessionId: string | null,
  input: Omit<OnlineClassSession, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const cleanUrl = input.meetingUrl.trim().slice(0, SCHEMA_LIMITS.meetingUrlMax);
  if (!SCHEMA_PATTERNS.httpsUrl.test(cleanUrl)) {
    throw new Error('Meeting link must be a valid https:// Zoom or Microsoft Teams URL.');
  }
  if (!SCHEMA_PATTERNS.isoDate.test(input.sessionDate.trim())) {
    throw new Error('Session date must be in YYYY-MM-DD format.');
  }
  const cleanCode = input.courseCode.trim().toUpperCase().slice(0, SCHEMA_LIMITS.courseCodeMax);
  if (!SCHEMA_PATTERNS.courseCode.test(cleanCode)) {
    throw new Error('Course code must follow format like CMT-2026.');
  }

  const id = sessionId ? sanitizeId(sessionId) : sanitizeId(`cls_${Date.now()}`);
  const path = `onlineClasses/${id}`;
  const ref = doc(db, 'onlineClasses', id);

  try {
    const existingSnap = sessionId ? await getDoc(ref) : null;
    const basePayload = {
      courseId: sanitizeId(input.courseId),
      courseCode: cleanCode,
      subject: input.subject,
      title: input.title.trim().slice(0, SCHEMA_LIMITS.sessionTitleMax),
      teacherUid: sanitizeId(input.teacherUid),
      teacherName: input.teacherName.trim().slice(0, SCHEMA_LIMITS.instructorNameMax),
      platform: input.platform,
      meetingUrl: cleanUrl,
      meetingId: input.meetingId.trim().slice(0, SCHEMA_LIMITS.meetingIdMax),
      passcode: input.passcode.trim().slice(0, SCHEMA_LIMITS.meetingPasscodeMax),
      sessionDate: input.sessionDate.trim(),
      startTime: input.startTime.trim().slice(0, SCHEMA_LIMITS.startTimeMax),
      sessionType: input.sessionType,
      description: input.description.trim().slice(0, SCHEMA_LIMITS.sessionDescriptionMax),
      visibility: input.visibility,
      status: input.status,
      updatedAt: serverTimestamp(),
    };

    if (existingSnap && existingSnap.exists()) {
      const { teacherUid: _ignored, ...updatePayload } = basePayload;
      void _ignored;
      await updateDoc(ref, updatePayload);
    } else {
      await setDoc(ref, {
        ...basePayload,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingOrWriteOp(Boolean(sessionId)), path);
  }
}

export async function deleteOnlineClassSession(sessionId: string): Promise<void> {
  const path = `onlineClasses/${sessionId}`;
  try {
    await deleteDoc(doc(db, 'onlineClasses', sessionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ============================================================================
// Study Materials (Tutes, Videos, Past Papers, Marking Schemes, Short Notes)
// ============================================================================

function sortStudyMaterialsNewestFirst(items: StudyMaterial[]): StudyMaterial[] {
  return [...items].sort((a, b) => {
    const aMs = a.updatedAt?.toMillis?.() ?? a.createdAt?.toMillis?.() ?? 0;
    const bMs = b.updatedAt?.toMillis?.() ?? b.createdAt?.toMillis?.() ?? 0;
    if (aMs !== bMs) return bMs - aMs;
    return a.title.localeCompare(b.title);
  });
}

export async function fetchPublicStudyMaterials(): Promise<StudyMaterial[]> {
  const path = 'studyMaterials';
  try {
    const q = query(collection(db, path), where('visibility', '==', 'public'), limit(80));
    const snap = await getDocs(q);
    return sortStudyMaterialsNewestFirst(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudyMaterial, 'id'>) })),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllStudyMaterialsSignedIn(): Promise<StudyMaterial[]> {
  const path = 'studyMaterials';
  try {
    const snap = await getDocs(query(collection(db, path), limit(120)));
    return sortStudyMaterialsNewestFirst(
      snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudyMaterial, 'id'>) })),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveStudyMaterial(
  materialId: string | null,
  input: Omit<StudyMaterial, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const cleanUrl = input.resourceUrl.trim().slice(0, SCHEMA_LIMITS.meetingUrlMax);
  if (cleanUrl && !SCHEMA_PATTERNS.httpsUrl.test(cleanUrl)) {
    throw new Error('Resource / Video link must start with https:// (e.g., YouTube or Google Drive URL).');
  }
  const cleanCode = input.courseCode.trim().toUpperCase().slice(0, SCHEMA_LIMITS.courseCodeMax);
  if (!SCHEMA_PATTERNS.courseCode.test(cleanCode)) {
    throw new Error('Course code must follow format like CMT-2026.');
  }

  const id = materialId ? sanitizeId(materialId) : sanitizeId(`mat_${Date.now()}`);
  const path = `studyMaterials/${id}`;
  const ref = doc(db, 'studyMaterials', id);

  try {
    const existingSnap = materialId ? await getDoc(ref) : null;
    const basePayload = {
      courseId: sanitizeId(input.courseId),
      courseCode: cleanCode,
      subject: input.subject,
      title: input.title.trim().slice(0, SCHEMA_LIMITS.materialTitleMax),
      materialType: input.materialType,
      unitTopic: input.unitTopic.trim().slice(0, SCHEMA_LIMITS.unitTopicMax),
      gradeLevel: input.gradeLevel.trim().slice(0, SCHEMA_LIMITS.gradeLevelMax),
      teacherUid: sanitizeId(input.teacherUid),
      teacherName: input.teacherName.trim().slice(0, SCHEMA_LIMITS.instructorNameMax),
      description: input.description.trim().slice(0, SCHEMA_LIMITS.materialDescriptionMax),
      resourceUrl: cleanUrl,
      tuteContent: input.tuteContent.trim().slice(0, SCHEMA_LIMITS.tuteContentMax),
      fileName: input.fileName.trim().slice(0, SCHEMA_LIMITS.fileNameMax),
      durationOrPages: input.durationOrPages.trim().slice(0, SCHEMA_LIMITS.durationOrPagesMax),
      visibility: input.visibility,
      updatedAt: serverTimestamp(),
    };

    if (existingSnap && existingSnap.exists()) {
      const { teacherUid: _ignored, ...updatePayload } = basePayload;
      void _ignored;
      await updateDoc(ref, updatePayload);
    } else {
      await setDoc(ref, {
        ...basePayload,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, existingOrWriteOp(Boolean(materialId)), path);
  }
}

export async function deleteStudyMaterial(materialId: string): Promise<void> {
  const path = `studyMaterials/${materialId}`;
  try {
    await deleteDoc(doc(db, 'studyMaterials', materialId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedTeacherStarterResources(
  teacherUid: string,
  fallbackTeacherName: string,
): Promise<number> {
  const path = 'studyMaterials';
  try {
    const batch = writeBatch(db);
    let count = 0;

    for (const cls of DEFAULT_ONLINE_CLASSES) {
      const ref = doc(db, 'onlineClasses', cls.id);
      batch.set(ref, {
        courseId: cls.courseId,
        courseCode: cls.courseCode,
        subject: cls.subject,
        title: cls.title,
        teacherUid: sanitizeId(teacherUid),
        teacherName: cls.teacherName || fallbackTeacherName,
        platform: cls.platform,
        meetingUrl: cls.meetingUrl,
        meetingId: cls.meetingId,
        passcode: cls.passcode,
        sessionDate: cls.sessionDate,
        startTime: cls.startTime,
        sessionType: cls.sessionType,
        description: cls.description,
        visibility: cls.visibility,
        status: cls.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count += 1;
    }

    for (const mat of DEFAULT_STUDY_MATERIALS) {
      const ref = doc(db, 'studyMaterials', mat.id);
      batch.set(ref, {
        courseId: mat.courseId,
        courseCode: mat.courseCode,
        subject: mat.subject,
        title: mat.title,
        materialType: mat.materialType,
        unitTopic: mat.unitTopic,
        gradeLevel: mat.gradeLevel,
        teacherUid: sanitizeId(teacherUid),
        teacherName: mat.teacherName || fallbackTeacherName,
        description: mat.description,
        resourceUrl: mat.resourceUrl,
        tuteContent: mat.tuteContent,
        fileName: mat.fileName,
        durationOrPages: mat.durationOrPages,
        visibility: mat.visibility,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count += 1;
    }

    await batch.commit();
    return count;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
