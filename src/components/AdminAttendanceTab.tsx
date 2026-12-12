import React, { useMemo, useState } from 'react';
import {
  computeAttendanceRate,
  deleteAttendanceAdmin,
  getTodayIsoDate,
  markAttendanceAdmin,
  updateEnrollmentAttendanceRateAdmin,
} from '../lib/instituteService';
import type {
  AttendanceRecord,
  AttendanceStatus,
  Course,
  Enrollment,
  StudentProfile,
} from '../types/institute';

interface AdminAttendanceTabProps {
  adminName: string;
  courses: Course[];
  students: StudentProfile[];
  enrollments: Enrollment[];
  attendanceRecords: AttendanceRecord[];
  onRefresh: () => Promise<void>;
  onFeedback: (msg: { type: 'success' | 'error'; text: string }) => void;
}

const STATUS_META: Record<
  AttendanceStatus,
  {
    label: string;
    icon: string;
    activeClass: string;
    idleClass: string;
    textClass: string;
  }
> = {
  present: {
    label: 'Present',
    icon: 'bi-check-circle-fill',
    activeClass: 'bg-emerald-700 text-white border-emerald-700',
    idleClass: 'bg-white text-slate-600 border-slate-200 hover:border-emerald-400 hover:text-emerald-700',
    textClass: 'text-emerald-700',
  },
  late: {
    label: 'Late',
    icon: 'bi-clock-fill',
    activeClass: 'bg-amber-600 text-white border-amber-600',
    idleClass: 'bg-white text-slate-600 border-slate-200 hover:border-amber-400 hover:text-amber-700',
    textClass: 'text-amber-700',
  },
  absent: {
    label: 'Absent',
    icon: 'bi-x-circle-fill',
    activeClass: 'bg-red-700 text-white border-red-700',
    idleClass: 'bg-white text-slate-600 border-slate-200 hover:border-red-400 hover:text-red-700',
    textClass: 'text-red-700',
  },
  excused: {
    label: 'Excused',
    icon: 'bi-file-earmark-medical-fill',
    activeClass: 'bg-blue-700 text-white border-blue-700',
    idleClass: 'bg-white text-slate-600 border-slate-200 hover:border-blue-400 hover:text-blue-700',
    textClass: 'text-blue-700',
  },
};

function formatHumanDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function AdminAttendanceTab({
  adminName,
  courses,
  students,
  enrollments,
  attendanceRecords,
  onRefresh,
  onFeedback,
}: AdminAttendanceTabProps) {
  const [rollDate, setRollDate] = useState<string>(() => getTodayIsoDate());
  const [rollCourseId, setRollCourseId] = useState<string>('all');
  const [rosterRemarks, setRosterRemarks] = useState<Record<string, string>>({});
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [bulkMarking, setBulkMarking] = useState(false);

  // Quick Ad-Hoc Marking Form (works for any student & course even before enrollment)
  const [quickStudentId, setQuickStudentId] = useState<string>('');
  const [quickCourseId, setQuickCourseId] = useState<string>('');
  const [quickStatus, setQuickStatus] = useState<AttendanceStatus>('present');
  const [quickRemarks, setQuickRemarks] = useState<string>('');
  const [savingQuick, setSavingQuick] = useState(false);

  // History Viewer Filters
  const [historySearch, setHistorySearch] = useState('');
  const [historyCourseId, setHistoryCourseId] = useState<string>('all');
  const [historyStatus, setHistoryStatus] = useState<'all' | AttendanceStatus>('all');
  const [historyDate, setHistoryDate] = useState<string>('');

  const studentMap = useMemo(() => {
    const map = new Map<string, StudentProfile>();
    for (const s of students) map.set(s.uid, s);
    return map;
  }, [students]);

  const courseMap = useMemo(() => {
    const map = new Map<string, Course>();
    for (const c of courses) map.set(c.id, c);
    return map;
  }, [courses]);

  const dateRecordMap = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    for (const rec of attendanceRecords) {
      if (rec.date === rollDate) {
        map.set(`${rec.studentId}__${rec.courseId}`, rec);
      }
    }
    return map;
  }, [attendanceRecords, rollDate]);

  const activeRoster = useMemo(() => {
    return enrollments
      .filter((enr) => {
        if (enr.status !== 'active') return false;
        if (rollCourseId !== 'all' && enr.courseId !== rollCourseId) return false;
        return studentMap.has(enr.studentId) && courseMap.has(enr.courseId);
      })
      .sort((a, b) => {
        if (a.courseCode !== b.courseCode) return a.courseCode.localeCompare(b.courseCode);
        return a.studentName.localeCompare(b.studentName);
      });
  }, [enrollments, rollCourseId, studentMap, courseMap]);

  const unmarkedRoster = useMemo(
    () => activeRoster.filter((enr) => !dateRecordMap.has(`${enr.studentId}__${enr.courseId}`)),
    [activeRoster, dateRecordMap],
  );

  const syncEnrollmentRate = async (
    studentId: string,
    courseId: string,
    latestDate: string,
    latestStatus: AttendanceStatus,
  ) => {
    const matchedEnrollment = enrollments.find(
      (e) => e.studentId === studentId && e.courseId === courseId && e.status === 'active',
    );
    if (!matchedEnrollment) return;

    const existingForPair = attendanceRecords.filter(
      (r) => r.studentId === studentId && r.courseId === courseId && r.date !== latestDate,
    );
    const simulated: AttendanceRecord[] = [
      ...existingForPair,
      {
        id: 'tmp',
        date: latestDate,
        studentId,
        studentName: matchedEnrollment.studentName,
        rollNumber: 'TF-2026-0000',
        courseId,
        courseCode: matchedEnrollment.courseCode,
        courseTitle: matchedEnrollment.courseTitle,
        status: latestStatus,
        markedByRole: 'admin',
        markedByName: adminName,
        remarks: '',
      },
    ];
    const nextRate = computeAttendanceRate(simulated);
    await updateEnrollmentAttendanceRateAdmin(matchedEnrollment.id, nextRate);
  };

  const handleMarkRosterRow = async (enrollment: Enrollment, status: AttendanceStatus) => {
    const student = studentMap.get(enrollment.studentId);
    const course = courseMap.get(enrollment.courseId);
    if (!student || !course) return;

    const rowKey = `${enrollment.studentId}__${enrollment.courseId}`;
    const existingRec = dateRecordMap.get(rowKey);
    const remarks =
      rosterRemarks[rowKey] !== undefined ? rosterRemarks[rowKey] : existingRec?.remarks || '';

    setBusyKey(rowKey);
    try {
      await markAttendanceAdmin({
        student,
        course,
        date: rollDate,
        status,
        remarks,
        adminName,
      });
      await syncEnrollmentRate(student.uid, course.id, rollDate, status);
      await onRefresh();
      onFeedback({
        type: 'success',
        text: `Marked ${student.fullName} as ${STATUS_META[status].label} for ${course.code} on ${rollDate}.`,
      });
    } catch (err) {
      onFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save attendance marking.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleBulkMarkPresent = async () => {
    if (unmarkedRoster.length === 0) return;
    setBulkMarking(true);
    try {
      for (const enr of unmarkedRoster) {
        const student = studentMap.get(enr.studentId);
        const course = courseMap.get(enr.courseId);
        if (!student || !course) continue;
        await markAttendanceAdmin({
          student,
          course,
          date: rollDate,
          status: 'present',
          remarks: '',
          adminName,
        });
        await syncEnrollmentRate(student.uid, course.id, rollDate, 'present');
      }
      await onRefresh();
      onFeedback({
        type: 'success',
        text: `Marked ${unmarkedRoster.length} unmarked student${
          unmarkedRoster.length === 1 ? '' : 's'
        } as Present for ${rollDate}.`,
      });
    } catch (err) {
      onFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Bulk roll call update failed.',
      });
    } finally {
      setBulkMarking(false);
    }
  };

  const handleQuickMarkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const stuId = quickStudentId || students[0]?.uid || '';
    const crsId = quickCourseId || courses[0]?.id || '';
    const student = studentMap.get(stuId);
    const course = courseMap.get(crsId);
    if (!student || !course) {
      onFeedback({
        type: 'error',
        text: 'Select a registered student and a published course first.',
      });
      return;
    }

    setSavingQuick(true);
    try {
      await markAttendanceAdmin({
        student,
        course,
        date: rollDate,
        status: quickStatus,
        remarks: quickRemarks,
        adminName,
      });
      await syncEnrollmentRate(student.uid, course.id, rollDate, quickStatus);
      setQuickRemarks('');
      await onRefresh();
      onFeedback({
        type: 'success',
        text: `Recorded ${STATUS_META[quickStatus].label} for ${student.fullName} (${course.code}) on ${rollDate}.`,
      });
    } catch (err) {
      onFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save attendance entry.',
      });
    } finally {
      setSavingQuick(false);
    }
  };

  const handleVerifyStudentRecord = async (rec: AttendanceRecord) => {
    const student = studentMap.get(rec.studentId);
    const course = courseMap.get(rec.courseId);
    if (!student || !course) {
      onFeedback({
        type: 'error',
        text: 'Referenced student or course record could not be loaded for verification.',
      });
      return;
    }
    setBusyKey(rec.id);
    try {
      await markAttendanceAdmin({
        student,
        course,
        date: rec.date,
        status: rec.status,
        remarks: rec.remarks,
        adminName,
      });
      await onRefresh();
      onFeedback({
        type: 'success',
        text: `Verified ${rec.studentName}'s ${rec.courseCode} check-in for ${rec.date}.`,
      });
    } catch (err) {
      onFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to verify attendance entry.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteRecord = async (rec: AttendanceRecord) => {
    setBusyKey(rec.id);
    try {
      await deleteAttendanceAdmin(rec.id);
      await onRefresh();
      onFeedback({
        type: 'success',
        text: `Deleted attendance record for ${rec.studentName} (${rec.courseCode}, ${rec.date}).`,
      });
    } catch (err) {
      onFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to delete attendance record.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return attendanceRecords.filter((rec) => {
      if (historyCourseId !== 'all' && rec.courseId !== historyCourseId) return false;
      if (historyStatus !== 'all' && rec.status !== historyStatus) return false;
      if (historyDate && rec.date !== historyDate) return false;
      if (!q) return true;
      return (
        rec.studentName.toLowerCase().includes(q) ||
        rec.rollNumber.toLowerCase().includes(q) ||
        rec.courseCode.toLowerCase().includes(q) ||
        rec.courseTitle.toLowerCase().includes(q) ||
        rec.remarks.toLowerCase().includes(q)
      );
    });
  }, [attendanceRecords, historyCourseId, historyStatus, historyDate, historySearch]);

  const historyStats = useMemo(() => {
    const total = filteredHistory.length;
    const rate = computeAttendanceRate(filteredHistory);
    const lateCount = filteredHistory.filter((r) => r.status === 'late').length;
    const absentCount = filteredHistory.filter((r) => r.status === 'absent').length;
    return { total, rate, lateCount, absentCount };
  }, [filteredHistory]);

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500 mb-1">Attendance Rate</p>
            <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {historyStats.rate}%
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Filtered records</p>
          </div>
          <span className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <i className="bi bi-calendar2-check-fill" aria-hidden="true" />
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500 mb-1">Total Markings</p>
            <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {historyStats.total}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Logged sessions</p>
          </div>
          <span className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <i className="bi bi-clipboard2-check-fill" aria-hidden="true" />
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500 mb-1">Late Arrivals</p>
            <p className="font-mono text-2xl font-bold text-amber-700 tabular-nums">
              {historyStats.lateCount}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Recorded late</p>
          </div>
          <span className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <i className="bi bi-clock-fill" aria-hidden="true" />
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500 mb-1">Absences</p>
            <p className="font-mono text-2xl font-bold text-red-700 tabular-nums">
              {historyStats.absentCount}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Follow-up needed</p>
          </div>
          <span className="w-9 h-9 rounded-lg bg-red-50 text-red-700 flex items-center justify-center shrink-0">
            <i className="bi bi-person-x-fill" aria-hidden="true" />
          </span>
        </div>
      </div>

      {/* Daily Roll Call Roster Panel */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
              <i className="bi bi-ui-checks text-blue-700" aria-hidden="true" />
              <span>Daily Roll Call Sheet</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Mark enrolled students for{' '}
              <span className="font-mono font-semibold text-slate-700">
                {formatHumanDate(rollDate)}
              </span>
              . Marking updates each student&apos;s live attendance percentage automatically.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white">
              <i className="bi bi-calendar-date text-blue-700 text-xs" aria-hidden="true" />
              <input
                type="date"
                value={rollDate}
                onChange={(e) => setRollDate(e.target.value || getTodayIsoDate())}
                aria-label="Roll call date"
                className="text-xs font-mono text-slate-800 focus:outline-none bg-transparent"
              />
            </div>

            <select
              value={rollCourseId}
              onChange={(e) => setRollCourseId(e.target.value)}
              aria-label="Filter roll call by course"
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              <option value="all">All Enrolled Courses ({enrollments.filter((e) => e.status === 'active').length})</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} · {c.title}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={bulkMarking || unmarkedRoster.length === 0}
              onClick={handleBulkMarkPresent}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-lg whitespace-nowrap cursor-pointer"
            >
              <i className="bi bi-check2-all" aria-hidden="true" />
              <span>
                {bulkMarking
                  ? 'Marking...'
                  : `Mark All Unmarked Present (${unmarkedRoster.length})`}
              </span>
            </button>
          </div>
        </div>

        {activeRoster.length === 0 ? (
          <div className="p-8 text-center">
            <i className="bi bi-people text-3xl text-slate-300 block mb-2" aria-hidden="true" />
            <p className="text-sm font-semibold text-slate-900 mb-1">
              No active student enrollments found for this selection
            </p>
            <p className="text-xs text-slate-500">
              Students appear in the roll call automatically once enrolled in a course, or use the
              Quick Attendance Entry form below to record any registered student.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {activeRoster.map((enr) => {
              const student = studentMap.get(enr.studentId);
              const rowKey = `${enr.studentId}__${enr.courseId}`;
              const rec = dateRecordMap.get(rowKey);
              const isBusy = busyKey === rowKey;
              const remarkVal =
                rosterRemarks[rowKey] !== undefined ? rosterRemarks[rowKey] : rec?.remarks || '';

              return (
                <div
                  key={enr.id}
                  className="px-6 py-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4 hover:bg-slate-50/50"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-0.5">
                      <span className="font-mono font-semibold text-slate-800">
                        {student?.rollNumber || 'TF-STUDENT'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-blue-700 font-semibold">
                        {enr.courseCode}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{enr.courseTitle}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <p className="text-sm font-bold text-slate-900">{enr.studentName}</p>
                      {rec ? (
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${STATUS_META[rec.status].textClass}`}
                        >
                          <i className={`bi ${STATUS_META[rec.status].icon}`} aria-hidden="true" />
                          <span>{STATUS_META[rec.status].label}</span>
                          <span className="text-slate-400 font-normal">
                            ({rec.markedByRole === 'admin' ? 'Admin' : 'Student'})
                          </span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                          <i className="bi bi-dash-circle" aria-hidden="true" />
                          <span>Not Marked</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 xl:shrink-0">
                    <input
                      type="text"
                      maxLength={240}
                      value={remarkVal}
                      onChange={(e) =>
                        setRosterRemarks((prev) => ({ ...prev, [rowKey]: e.target.value }))
                      }
                      placeholder="Optional remark..."
                      aria-label={`Remark for ${enr.studentName}`}
                      className="w-full sm:w-44 px-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700 bg-white"
                    />

                    <div className="flex flex-wrap items-center gap-1.5">
                      {(['present', 'late', 'absent', 'excused'] as AttendanceStatus[]).map(
                        (st) => {
                          const meta = STATUS_META[st];
                          const isSelected = rec?.status === st;
                          return (
                            <button
                              key={st}
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleMarkRosterRow(enr, st)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60 ${
                                isSelected ? meta.activeClass : meta.idleClass
                              }`}
                            >
                              <i className={`bi ${meta.icon}`} aria-hidden="true" />
                              <span>{meta.label}</span>
                            </button>
                          );
                        },
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick Individual Attendance Entry Form */}
      <form
        onSubmit={handleQuickMarkSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
            <i className="bi bi-calendar-plus-fill text-blue-700" aria-hidden="true" />
            <span>Quick Individual Attendance Entry ({rollDate})</span>
          </h3>
          <span className="text-xs text-slate-500">
            Record or override any registered student for any published course
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Student</label>
            <select
              value={quickStudentId || students[0]?.uid || ''}
              onChange={(e) => setQuickStudentId(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              {students.length === 0 ? (
                <option value="">No registered students</option>
              ) : (
                students.map((s) => (
                  <option key={s.uid} value={s.uid}>
                    {s.fullName} ({s.rollNumber})
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Course</label>
            <select
              value={quickCourseId || courses[0]?.id || ''}
              onChange={(e) => setQuickCourseId(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              {courses.length === 0 ? (
                <option value="">No courses published</option>
              ) : (
                courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.code} · {c.title}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
            <select
              value={quickStatus}
              onChange={(e) => setQuickStatus(e.target.value as AttendanceStatus)}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
            >
              <option value="present">Present</option>
              <option value="late">Late</option>
              <option value="absent">Absent</option>
              <option value="excused">Excused</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Remarks</label>
            <input
              type="text"
              maxLength={240}
              value={quickRemarks}
              onChange={(e) => setQuickRemarks(e.target.value)}
              placeholder="Medical note, late arrival..."
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={savingQuick || students.length === 0 || courses.length === 0}
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg cursor-pointer"
            >
              <i className="bi bi-check2-circle" aria-hidden="true" />
              <span>{savingQuick ? 'Saving...' : 'Save Marking'}</span>
            </button>
          </div>
        </div>
      </form>

      {/* Institute-Wide Attendance History Viewer */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
            <i className="bi bi-clock-history text-blue-700" aria-hidden="true" />
            <span>Institute Attendance History ({filteredHistory.length})</span>
          </h3>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[180px] flex-1 sm:flex-none">
              <i
                className="bi bi-search text-slate-400 text-xs absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Student, roll ID, course..."
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>

            <input
              type="date"
              value={historyDate}
              onChange={(e) => setHistoryDate(e.target.value)}
              aria-label="Filter history by date"
              className="px-2.5 py-1.5 text-xs font-mono border border-slate-200 rounded-lg bg-white text-slate-700"
            />

            <select
              value={historyCourseId}
              onChange={(e) => setHistoryCourseId(e.target.value)}
              aria-label="Filter history by course"
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              <option value="all">All Courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} · {c.title}
                </option>
              ))}
            </select>

            <select
              value={historyStatus}
              onChange={(e) => setHistoryStatus(e.target.value as 'all' | AttendanceStatus)}
              aria-label="Filter history by status"
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              <option value="all">All Statuses</option>
              <option value="present">Present</option>
              <option value="late">Late</option>
              <option value="absent">Absent</option>
              <option value="excused">Excused</option>
            </select>

            {(historySearch || historyDate || historyCourseId !== 'all' || historyStatus !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setHistorySearch('');
                  setHistoryDate('');
                  setHistoryCourseId('all');
                  setHistoryStatus('all');
                }}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="p-10 text-center">
            <i
              className="bi bi-calendar2-minus text-3xl text-slate-300 block mb-2"
              aria-hidden="true"
            />
            <p className="text-sm font-semibold text-slate-900 mb-1">
              No attendance records recorded yet
            </p>
            <p className="text-xs text-slate-500">
              Use the Daily Roll Call sheet or Quick Entry form above to log student attendance.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Course</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Recorded By</th>
                  <th className="py-3 px-4">Remarks</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredHistory.map((rec) => {
                  const meta = STATUS_META[rec.status];
                  const isBusy = busyKey === rec.id;
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap tabular-nums">
                        {rec.date}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-xs font-bold text-slate-900">{rec.studentName}</p>
                        <p className="font-mono text-[11px] text-slate-500">{rec.rollNumber}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-mono text-xs font-semibold text-slate-700">
                          {rec.courseCode}
                        </p>
                        <p className="text-xs text-slate-600">{rec.courseTitle}</p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-semibold ${meta.textClass}`}
                        >
                          <i className={`bi ${meta.icon}`} aria-hidden="true" />
                          <span>{meta.label}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <i
                            className={`bi ${
                              rec.markedByRole === 'admin'
                                ? 'bi-patch-check-fill text-blue-700'
                                : 'bi-person-check text-slate-500'
                            }`}
                            aria-hidden="true"
                          />
                          <span>
                            {rec.markedByRole === 'admin' ? rec.markedByName : 'Student Self'}
                          </span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 max-w-xs">
                        {rec.remarks ? rec.remarks : <span className="text-slate-400">—</span>}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {rec.markedByRole === 'student' && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleVerifyStudentRecord(rec)}
                              title="Verify student self check-in"
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md cursor-pointer disabled:opacity-50"
                            >
                              <i className="bi bi-patch-check" aria-hidden="true" />
                              <span>Verify</span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleDeleteRecord(rec)}
                            aria-label={`Delete attendance record for ${rec.studentName}`}
                            className="p-1.5 text-slate-400 hover:text-red-700 cursor-pointer disabled:opacity-50"
                          >
                            <i className="bi bi-trash3 text-sm" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
