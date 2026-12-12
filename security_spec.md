# TutionFirst Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Admin RBAC Isolation**: Only verified bootstrapped admin (`ruvindunavodya8@gmail.com` with `email_verified == true`) or verified users listed in `/admins/{uid}` can create/modify/delete courses, announcements, credential invites, or other admins.
2. **Student PII Isolation**: Documents in `/students/{studentId}`, `/enrollments/{enrollmentId}`, `/payments/{paymentId}`, and `/inquiries/{inquiryId}` are strictly readable only by the document owner (`uid == request.auth.uid`) or a verified Admin.
3. **Referential Integrity**: Creating an enrollment or fee payment requires both the referenced `/courses/{courseId}` and `/students/{studentId}` documents to exist.
4. **Terminal State Locking**: Once a `FeePayment` reaches `paid` or `refunded`, or an `Enrollment` reaches `completed` or `dropped`, a student can no longer mutate it; only an Admin can override.
5. **Temporal Integrity**: `createdAt` must equal `request.time` on creation and is immutable on update; `updatedAt` must equal `request.time` on every write.
6. **Zero Shadow Fields & Strict Bounds**: Every write validates exact required + allowed keys via `hasAll` / `hasOnly`, strict string `.size()` caps, regex patterns, and numeric ranges.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Self-Assigned Admin Privilege Escalation**: Non-admin user attempts `CREATE /admins/{uid}` with their own UID. Expected: `PERMISSION_DENIED`.
2. **Unverified Admin Email Spoof**: User with email `ruvindunavodya8@gmail.com` and `email_verified: false` attempts `CREATE /courses/c1`. Expected: `PERMISSION_DENIED`.
3. **Cross-Student PII Read**: Student A attempts `GET /students/{studentB_uid}`. Expected: `PERMISSION_DENIED`.
4. **Shadow Field Injection on Student Profile**: Student updates their profile adding ghost field `isAdmin: true`. Expected: `PERMISSION_DENIED`.
5. **Student Role/Status Tampering**: Student updates `status` from `suspended` to `active` or modifies `rollNumber`. Expected: `PERMISSION_DENIED`.
6. **Orphaned Enrollment Creation**: Student creates `/enrollments/e1` referencing a non-existent `courseId: "fake-course"`. Expected: `PERMISSION_DENIED`.
7. **Fee Amount Tampering on Payment Update**: Student updates `/payments/p1` changing `amount` from `180` to `1` while marking `status: "paid"`. Expected: `PERMISSION_DENIED`.
8. **Terminal Paid Receipt Mutation**: Student attempts to modify an already `paid` payment back to `refunded` or alter `cardLast4`. Expected: `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: Student submits `createdAt` with a backdated client timestamp instead of `request.time`. Expected: `PERMISSION_DENIED`.
10. **ID Poisoning Attack**: Attacker attempts `CREATE /students/{1500_char_string}` or ID containing spaces/symbols. Expected: `PERMISSION_DENIED`.
11. **Unauthorized Blanket List Scrape**: Student attempts `LIST /payments` without scoping to `studentId == request.auth.uid`. Expected: `PERMISSION_DENIED`.
12. **Credential Invite Hijack**: Student B attempts to claim a `/credentialInvites/inv1` issued for `studentA@example.com`. Expected: `PERMISSION_DENIED`.
13. **Admin-Verified Attendance Tampering**: Student attempts to overwrite an `/attendance/{id}` record marked by an Admin (`markedByRole: "admin"`, `status: "absent"`) to `status: "present"`. Expected: `PERMISSION_DENIED`.
14. **Cross-Student Attendance Forgery**: Student A attempts `CREATE /attendance/att_1` with `studentId: "student_2"` or `markedByRole: "admin"`. Expected: `PERMISSION_DENIED`.

