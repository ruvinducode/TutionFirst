import React, { useMemo, useState } from 'react';
import { SUBJECT_ICON_MAP } from '../data/catalogDefaults';
import {
  computeAttendanceRate,
  getTodayIsoDate,
  markStudentSelfAttendance,
} from '../lib/instituteService';
import type {
  AttendanceRecord,
  AttendanceStatus,
  Course,
  Enrollment,
  StudentProfile,
} from '../types/institute';

interface StudentAttendanceTabProps {
  profile: StudentProfile | null;
  courses: Course[];
  activeEnrollments: Enrollment[];
  attendanceRecords: AttendanceRecord[];
  onRefresh: () => Promise<void>;
  onFeedback: (msg: { type: 'success' | 'error'; text: string }) => void;
  onGoToCourses: () => void;
}

const STATUS_META: Record<
  AttendanceStatus,
  { label: string; icon: string; textClass: string; bgClass: string; borderClass: string }
> = {
  present: {
    label: 'Present',
    icon: 'bi-check-circle-fill',
    textClass: 'text-emerald-700',
    bgClass: 'bg-emerald-50',
    borderClass: 'border-emerald-200',
  },
  late: {
    label: 'Late',
    icon: 'bi-clock-fill',
    textClass: 'text-amber-700',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-200',
  },
  absent: {
    label: 'Absent',
    icon: 'bi-x-circle-fill',
    textClass: 'text-red-700',
    bgClass: 'bg-red-50',
    borderClass: 'border-red-200',
  },
  excused: {
    label: 'Excused',
    icon: 'bi-file-earmark-medical-fill',
    textClass: 'text-blue-700',
    bgClass: 'bg-blue-50',
    borderClass: 'border-blue-200',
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

function getLastNDays(count: number): { iso: string; dayShort: string; dayNum: string }[] {
  const days: { iso: string; dayShort: string; dayNum: string }[] = [];
  const base = new Date();
  for (let i = count - 1; i >= 0; i -= 1) {
    const dt = new Date(base.getFullYear(), base.getMonth(), base.getDate() - i);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    days.push({
      iso: `${y}-${m}-${d}`,
      dayShort: dt.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNum: String(dt.getDate()),
    });
  }
  return days;
}

export function StudentAttendanceTab({
  profile,
  courses,
  activeEnrollments,
  attendanceRecords,
  onRefresh,
  onFeedback,
  onGoToCourses,
}: StudentAttendanceTabProps) {
  const todayIso = useMemo(() => getTodayIsoDate(), []);
  const [remarksByCourse, setRemarksByCourse] = useState<Record<string, string>>({});
  const [busyCourseId, setBusyCourseId] = useState<string | null>(null);

  // History filter state
  const [filterCourseId, setFilterCourseId] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | AttendanceStatus>('all');
  const [historySearch, setHistorySearch] = useState('');

  const todayMap = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    for (const rec of attendanceRecords) {
      if (rec.date === todayIso) {
        map.set(rec.courseId, rec);
      }
    }
    return map;
  }, [attendanceRecords, todayIso]);

  const summary = useMemo(() => {
    const present = attendanceRecords.filter((r) => r.status === 'present').length;
    const late = attendanceRecords.filter((r) => r.status === 'late').length;
    const absent = attendanceRecords.filter((r) => r.status === 'absent').length;
    const excused = attendanceRecords.filter((r) => r.status === 'excused').length;
    const rate = computeAttendanceRate(attendanceRecords);
    const markedTodayCount = activeEnrollments.filter((e) => todayMap.has(e.courseId)).length;
    return { present, late, absent, excused, rate, markedTodayCount };
  }, [attendanceRecords, activeEnrollments, todayMap]);

  const recent14Days = useMemo(() => {
    const days = getLastNDays(14);
    const byDate = new Map<string, AttendanceRecord[]>();
    for (const rec of attendanceRecords) {
      const list = byDate.get(rec.date) || [];
      list.push(rec);
      byDate.set(rec.date, list);
    }
    return days.map((d) => {
      const recs = byDate.get(d.iso) || [];
      let dominant: AttendanceStatus | null = null;
      if (recs.some((r) => r.status === 'absent')) dominant = 'absent';
      else if (recs.some((r) => r.status === 'late')) dominant = 'late';
      else if (recs.some((r) => r.status === 'present')) dominant = 'present';
      else if (recs.some((r) => r.status === 'excused')) dominant = 'excused';
      return { ...d, recs, dominant };
    });
  }, [attendanceRecords]);

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return attendanceRecords.filter((rec) => {
      if (filterCourseId !== 'all' && rec.courseId !== filterCourseId) return false;
      if (filterStatus !== 'all' && rec.status !== filterStatus) return false;
      if (!q) return true;
      return (
        rec.date.toLowerCase().includes(q) ||
        rec.courseCode.toLowerCase().includes(q) ||
        rec.courseTitle.toLowerCase().includes(q) ||
        rec.remarks.toLowerCase().includes(q) ||
        rec.markedByName.toLowerCase().includes(q)
      );
    });
  }, [attendanceRecords, filterCourseId, filterStatus, historySearch]);

  const handleMarkToday = async (enrollment: Enrollment, status: 'present' | 'late') => {
    if (!profile) return;
    const matchedCourse = courses.find((c) => c.id === enrollment.courseId);
    if (!matchedCourse) {
      onFeedback({
        type: 'error',
        text: 'Course details could not be resolved for this enrollment.',
      });
      return;
    }

    setBusyCourseId(enrollment.courseId);
    try {
      const existingToday = todayMap.get(enrollment.courseId);
      const remarks =
        remarksByCourse[enrollment.courseId] !== undefined
          ? remarksByCourse[enrollment.courseId]
          : existingToday?.remarks || '';

      await markStudentSelfAttendance({
        student: profile,
        course: matchedCourse,
        date: todayIso,
        status,
        remarks,
      });
      await onRefresh();
      onFeedback({
        type: 'success',
        text: `Marked ${status === 'present' ? 'Present' : 'Late'} for ${matchedCourse.code} — ${matchedCourse.title} (${formatHumanDate(todayIso)}).`,
      });
    } catch (err) {
      onFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save daily attendance.',
      });
    } finally {
      setBusyCourseId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 mb-1">
            Daily Attendance &amp; History Log
          </h2>
          <p className="text-sm text-slate-600">
            Check in for today&apos;s enrolled classes and review your verified attendance record.
          </p>
        </div>
        <div className="inline-flex items-center gap-2.5 bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs">
          <i className="bi bi-calendar-event-fill text-blue-700 text-sm" aria-hidden="true" />
          <div>
            <span className="text-slate-500 block">Today&apos;s Roll Date</span>
            <span className="font-mono font-semibold text-slate-900">
              {formatHumanDate(todayIso)}
            </span>
          </div>
        </div>
      </div>

      {/* 4 Attendance KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500 mb-1">Attendance Rate</p>
            <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {summary.rate}%
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
              {attendanceRecords.length} total session{attendanceRecords.length === 1 ? '' : 's'}
            </p>
          </div>
          <span className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
            <i className="bi bi-calendar2-check-fill" aria-hidden="true" />
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500 mb-1">Days Present</p>
            <p className="font-mono text-2xl font-bold text-emerald-700 tabular-nums">
              {summary.present}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">On-time sessions</p>
          </div>
          <span className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <i className="bi bi-check-circle-fill" aria-hidden="true" />
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500 mb-1">Late Check-Ins</p>
            <p className="font-mono text-2xl font-bold text-amber-700 tabular-nums">
              {summary.late}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Counted toward rate</p>
          </div>
          <span className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <i className="bi bi-clock-fill" aria-hidden="true" />
          </span>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500 mb-1">Absent / Excused</p>
            <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {summary.absent}{' '}
              <span className="text-sm font-normal text-slate-400">/ {summary.excused}</span>
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Unexcused / Approved</p>
          </div>
          <span className="w-9 h-9 rounded-lg bg-red-50 text-red-700 flex items-center justify-center shrink-0">
            <i className="bi bi-exclamation-octagon-fill" aria-hidden="true" />
          </span>
        </div>
      </div>

      {/* Today's Self Check-In Panel */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <i className="bi bi-person-check-fill text-blue-700 text-base" aria-hidden="true" />
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Today&apos;s Class Check-In
              </h3>
              <p className="text-xs text-slate-500">
                Mark your attendance for each active course. Administration may later verify or
                adjust entries.
              </p>
            </div>
          </div>
          <span className="text-xs font-mono text-slate-600 tabular-nums">
            {summary.markedTodayCount} / {activeEnrollments.length} marked today
          </span>
        </div>

        {activeEnrollments.length === 0 ? (
          <div className="p-10 text-center">
            <i
              className="bi bi-calendar2-x text-3xl text-slate-300 block mb-2"
              aria-hidden="true"
            />
            <p className="text-sm font-semibold text-slate-900 mb-1">
              No active enrolled courses to mark today
            </p>
            <p className="text-xs text-slate-500 mb-5">
              Enroll in a TutionFirst subject first to unlock daily attendance check-in.
            </p>
            <button
              type="button"
              onClick={onGoToCourses}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
            >
              <i className="bi bi-journal-bookmark" aria-hidden="true" />
              <span>Browse Course Catalog</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {activeEnrollments.map((enr) => {
              const matchedCourse = courses.find((c) => c.id === enr.courseId);
              const todayRec = todayMap.get(enr.courseId);
              const isLockedByAdmin = todayRec?.markedByRole === 'admin';
              const isBusy = busyCourseId === enr.courseId;
              const subjIcon = matchedCourse
                ? SUBJECT_ICON_MAP[matchedCourse.subject]
                : 'bi-book';
              const remarkVal =
                remarksByCourse[enr.courseId] !== undefined
                  ? remarksByCourse[enr.courseId]
                  : todayRec?.remarks || '';

              return (
                <div
                  key={enr.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0 mt-0.5">
                      <i className={`bi ${subjIcon} text-base`} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-0.5">
                        <span className="font-mono font-semibold text-slate-800">
                          {enr.courseCode}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{matchedCourse?.schedule || 'Scheduled Cohort'}</span>
                        {matchedCourse?.mode && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{matchedCourse.mode}</span>
                          </>
                        )}
                      </div>
                      <p className="text-sm font-bold text-slate-900 truncate">{enr.courseTitle}</p>
                      {todayRec ? (
                        <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs">
                          <span
                            className={`inline-flex items-center gap-1.5 font-semibold ${STATUS_META[todayRec.status].textClass}`}
                          >
                            <i
                              className={`bi ${STATUS_META[todayRec.status].icon}`}
                              aria-hidden="true"
                            />
                            <span>Marked {STATUS_META[todayRec.status].label}</span>
                          </span>
                          <span className="text-slate-300" aria-hidden="true">
                            ·
                          </span>
                          <span className="inline-flex items-center gap-1 text-slate-500">
                            <i
                              className={`bi ${
                                isLockedByAdmin
                                  ? 'bi-patch-check-fill text-blue-700'
                                  : 'bi-person-check text-slate-500'
                              }`}
                              aria-hidden="true"
                            />
                            <span>
                              {isLockedByAdmin
                                ? `Verified by ${todayRec.markedByName}`
                                : 'Self Check-In'}
                            </span>
                          </span>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                          <i className="bi bi-dash-circle text-slate-400" aria-hidden="true" />
                          <span>Not checked in yet for today</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right Actions */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 lg:shrink-0">
                    {isLockedByAdmin ? (
                      <div className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600">
                        <i className="bi bi-lock-fill text-slate-500" aria-hidden="true" />
                        <span>Finalized by Administration</span>
                      </div>
                    ) : (
                      <>
                        <input
                          type="text"
                          maxLength={240}
                          value={remarkVal}
                          onChange={(e) =>
                            setRemarksByCourse((prev) => ({
                              ...prev,
                              [enr.courseId]: e.target.value,
                            }))
                          }
                          placeholder="Optional note (e.g., Live online)..."
                          aria-label={`Attendance note for ${enr.courseTitle}`}
                          className="w-full sm:w-52 px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700 bg-white"
                        />
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleMarkToday(enr, 'present')}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60 ${
                              todayRec?.status === 'present'
                                ? 'bg-emerald-700 text-white'
                                : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                            }`}
                          >
                            <i className="bi bi-check-circle-fill" aria-hidden="true" />
                            <span>{isBusy ? 'Saving...' : 'Mark Present'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleMarkToday(enr, 'late')}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60 ${
                              todayRec?.status === 'late'
                                ? 'bg-amber-600 text-white'
                                : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                            }`}
                          >
                            <i className="bi bi-clock-fill" aria-hidden="true" />
                            <span>Mark Late</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 14-Day Attendance Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-2">
            <i className="bi bi-calendar3 text-blue-700" aria-hidden="true" />
            <span>Last 14 Days Activity</span>
          </h3>
          <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1">
              <i className="bi bi-check-circle-fill text-emerald-600" aria-hidden="true" />
              Present
            </span>
            <span className="inline-flex items-center gap-1">
              <i className="bi bi-clock-fill text-amber-600" aria-hidden="true" />
              Late
            </span>
            <span className="inline-flex items-center gap-1">
              <i className="bi bi-x-circle-fill text-red-600" aria-hidden="true" />
              Absent
            </span>
            <span className="inline-flex items-center gap-1">
              <i className="bi bi-file-earmark-medical-fill text-blue-600" aria-hidden="true" />
              Excused
            </span>
          </div>
        </div>

        <div className="grid grid-cols-7 sm:grid-cols-14 gap-2">
          {recent14Days.map((day) => {
            const meta = day.dominant ? STATUS_META[day.dominant] : null;
            const isToday = day.iso === todayIso;
            return (
              <div
                key={day.iso}
                title={`${formatHumanDate(day.iso)}: ${
                  day.recs.length > 0
                    ? day.recs.map((r) => `${r.courseCode} (${r.status})`).join(', ')
                    : 'No attendance recorded'
                }`}
                className={`rounded-lg border p-2 text-center flex flex-col items-center justify-between gap-1 ${
                  meta
                    ? `${meta.bgClass} ${meta.borderClass}`
                    : 'bg-slate-50 border-slate-200'
                } ${isToday ? 'ring-2 ring-blue-700/30 border-blue-600' : ''}`}
              >
                <span className="text-[10px] font-medium text-slate-500">{day.dayShort}</span>
                <span className="font-mono text-xs font-bold text-slate-900 tabular-nums">
                  {day.dayNum}
                </span>
                {meta ? (
                  <i className={`bi ${meta.icon} text-xs ${meta.textClass}`} aria-hidden="true" />
                ) : (
                  <i className="bi bi-dash text-xs text-slate-300" aria-hidden="true" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Filterable Attendance History Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
            <i className="bi bi-clock-history text-blue-700" aria-hidden="true" />
            <span>Attendance History ({filteredHistory.length})</span>
          </h3>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[180px] flex-1 sm:flex-none">
              <i
                className="bi bi-search text-slate-400 text-xs absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="Search date or course..."
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
              />
            </div>

            <select
              value={filterCourseId}
              onChange={(e) => setFilterCourseId(e.target.value)}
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
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as 'all' | AttendanceStatus)}
              aria-label="Filter history by status"
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              <option value="all">All Statuses</option>
              <option value="present">Present</option>
              <option value="late">Late</option>
              <option value="absent">Absent</option>
              <option value="excused">Excused</option>
            </select>
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="p-10 text-center">
            <i
              className="bi bi-calendar2-minus text-3xl text-slate-300 block mb-2"
              aria-hidden="true"
            />
            <p className="text-sm font-semibold text-slate-900 mb-1">
              No attendance records match your filters
            </p>
            <p className="text-xs text-slate-500">
              Mark today&apos;s attendance above or adjust your course and status filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Course</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Recorded By</th>
                  <th className="py-3 px-4">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredHistory.map((rec) => {
                  const meta = STATUS_META[rec.status];
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <i className="bi bi-calendar3 text-slate-400 text-xs" aria-hidden="true" />
                          <div>
                            <p className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                              {rec.date}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {formatHumanDate(rec.date)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-mono text-xs font-semibold text-slate-700">
                          {rec.courseCode}
                        </p>
                        <p className="text-xs text-slate-900 font-medium">{rec.courseTitle}</p>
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
                            {rec.markedByRole === 'admin' ? 'Admin Verified' : 'Self Check-In'}
                          </span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 max-w-xs">
                        {rec.remarks ? rec.remarks : <span className="text-slate-400">—</span>}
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
