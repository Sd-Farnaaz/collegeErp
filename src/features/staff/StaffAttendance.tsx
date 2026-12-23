import { useMemo, useState } from 'react';
import { Check, ClipboardCheck, Save } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Input,
  PageHeader,
  Select,
  TableWrapper,
  Tabs,
  Td,
  Th,
} from '@/components/ui';
import { useCurrentFaculty, useErpStore } from '@/store/useErpStore';
import { formatDate, semesterLabel, todayIso } from '@/utils/format';
import type { AttendanceStatus, SessionType } from '@/types/erp';

export function StaffAttendance() {
  const fac = useCurrentFaculty();
  const db = useErpStore((s) => s.db);
  const markAttendance = useErpStore((s) => s.markAttendance);
  const updateAttendanceEntry = useErpStore((s) => s.updateAttendanceEntry);
  const pushToast = useErpStore((s) => s.pushToast);

  const mySubjects = useMemo(
    () => db.subjects.filter((s) => s.facultyId === fac?.id || s.labFacultyId === fac?.id),
    [db.subjects, fac?.id],
  );

  const [tab, setTab] = useState<'mark' | 'history'>('mark');
  const [subjectId, setSubjectId] = useState(mySubjects[0]?.id ?? 'sub_bca_501');
  const [division, setDivision] = useState<'A' | 'B'>('A');
  const [sessionType, setSessionType] = useState<SessionType>('Theory');
  const [batch, setBatch] = useState<'P1' | 'P2'>('P1');
  const [date, setDate] = useState(todayIso());
  const [topic, setTopic] = useState('Unit Review & Architecture Discussion');
  const [entries, setEntries] = useState<Record<string, AttendanceStatus>>({});

  if (!fac) return null;

  const selectedSubject = db.subjects.find((s) => s.id === subjectId) ?? mySubjects[0];
  const classStudents = db.students.filter(
    (st) =>
      st.programme === selectedSubject?.programme &&
      st.semester === selectedSubject?.semester &&
      st.division === division &&
      (sessionType === 'Theory' || st.batch === batch),
  );

  const getStatus = (studentId: string): AttendanceStatus => entries[studentId] ?? 'Present';

  const markAll = (status: AttendanceStatus) => {
    const next: Record<string, AttendanceStatus> = {};
    classStudents.forEach((st) => {
      next[st.id] = status;
    });
    setEntries(next);
  };

  const handleSave = () => {
    if (!selectedSubject || classStudents.length === 0) return;
    if (!topic.trim()) {
      pushToast({ title: 'Enter the topic covered', variant: 'warning' });
      return;
    }
    const payloadEntries: Record<string, AttendanceStatus> = {};
    classStudents.forEach((st) => {
      payloadEntries[st.id] = getStatus(st.id);
    });
    markAttendance({
      date,
      subjectId: selectedSubject.id,
      sessionType,
      facultyId: fac.id,
      programme: selectedSubject.programme,
      semester: selectedSubject.semester,
      division,
      batch: sessionType === 'Practical' ? batch : undefined,
      topicCovered: topic.trim(),
      entries: payloadEntries,
    });
    pushToast({
      title: 'Attendance saved',
      description: 'Student and HOD attendance analytics updated live.',
      variant: 'success',
    });
  };

  const myHistory = db.attendanceRecords
    .filter((r) => r.facultyId === fac.id)
    .sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Attendance"
        title="Lecture-wise Attendance"
        subtitle="Mark attendance or edit past entries. Changes immediately recalculate Student and HOD percentages."
      />

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { value: 'mark', label: 'Mark Session Attendance' },
          { value: 'history', label: 'History & Corrections', count: myHistory.length },
        ]}
      />

      {tab === 'mark' ? (
        <Card>
          <CardHeader
            title="New Lecture / Practical Attendance"
            subtitle="Choose class details, toggle P / A / DL for each student, and save."
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 mb-5">
            <Select
              label="Subject"
              value={subjectId}
              onChange={(e) => {
                setSubjectId(e.target.value);
                setEntries({});
              }}
            >
              {mySubjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.shortName}
                </option>
              ))}
            </Select>
            <Select label="Division" value={division} onChange={(e) => setDivision(e.target.value as 'A' | 'B')}>
              <option value="A">Division A</option>
              <option value="B">Division B</option>
            </Select>
            <Select label="Session Type" value={sessionType} onChange={(e) => setSessionType(e.target.value as SessionType)}>
              <option value="Theory">Theory</option>
              <option value="Practical">Practical</option>
            </Select>
            {sessionType === 'Practical' ? (
              <Select label="Batch" value={batch} onChange={(e) => setBatch(e.target.value as 'P1' | 'P2')}>
                <option value="P1">Batch P1</option>
                <option value="P2">Batch P2</option>
              </Select>
            ) : (
              <Input label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            )}
            <Input
              label="Topic Covered"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2 text-xs text-muted">
              <ClipboardCheck className="h-4 w-4 text-secondary" />
              <span>
                {classStudents.length} students in {selectedSubject?.programme}{' '}
                {semesterLabel(selectedSubject?.semester ?? 5)} Div {division}
                {sessionType === 'Practical' ? ` · ${batch}` : ''}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => markAll('Present')}>
                Mark All Present
              </Button>
              <Button variant="outline" size="sm" onClick={() => markAll('Absent')}>
                Mark All Absent
              </Button>
            </div>
          </div>

          <TableWrapper>
            <thead>
              <tr>
                <Th>Roll No</Th>
                <Th>Student Name</Th>
                <Th>Batch</Th>
                <Th>Attendance Status</Th>
              </tr>
            </thead>
            <tbody>
              {classStudents.map((st) => {
                const status = getStatus(st.id);
                return (
                  <tr key={st.id}>
                    <Td className="font-mono text-xs font-semibold text-forest">{st.rollNo}</Td>
                    <Td className="font-medium text-ink">{st.name}</Td>
                    <Td><Badge tone="neutral">{st.batch}</Badge></Td>
                    <Td>
                      <div className="inline-flex rounded-lg border border-border overflow-hidden bg-ivory">
                        {(['Present', 'Absent', 'Duty Leave'] as AttendanceStatus[]).map((opt) => {
                          const active = status === opt;
                          const color =
                            opt === 'Present'
                              ? 'bg-success text-white'
                              : opt === 'Absent'
                                ? 'bg-danger text-white'
                                : 'bg-warning text-white';
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setEntries((prev) => ({ ...prev, [st.id]: opt }))}
                              className={`px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer inline-flex items-center gap-1 ${
                                active ? color : 'text-muted hover:text-ink hover:bg-sage-soft'
                              }`}
                            >
                              {active && <Check className="h-3 w-3" />}
                              {opt === 'Duty Leave' ? 'DL' : opt}
                            </button>
                          );
                        })}
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </TableWrapper>

          <div className="mt-4 flex justify-end">
            <Button leftIcon={<Save className="h-4 w-4" />} onClick={handleSave}>
              Save Attendance Record
            </Button>
          </div>
        </Card>
      ) : (
        <Card>
          <CardHeader
            title="Past Attendance Records"
            subtitle="Adjust individual student status for approved attendance corrections."
          />
          <div className="space-y-4">
            {myHistory.slice(0, 8).map((rec) => {
              const sub = db.subjects.find((s) => s.id === rec.subjectId);
              const entryIds = Object.keys(rec.entries);
              return (
                <div key={rec.id} className="p-4 rounded-xl border border-border bg-ivory/40">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        {sub?.code} · {sub?.shortName}{' '}
                        <Badge tone={rec.sessionType === 'Practical' ? 'gold' : 'sage'}>
                          {rec.sessionType}
                        </Badge>
                      </p>
                      <p className="text-xs text-muted">
                        {formatDate(rec.date)} · Div {rec.division}
                        {rec.batch ? ` (${rec.batch})` : ''} · {rec.topicCovered}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {entryIds.map((sid) => {
                      const st = db.students.find((s) => s.id === sid);
                      return (
                        <div
                          key={sid}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-surface border border-border text-xs"
                        >
                          <span className="font-medium text-ink truncate">
                            {st?.name ?? sid}
                          </span>
                          <select
                            aria-label={`Attendance for ${st?.name}`}
                            value={rec.entries[sid]}
                            onChange={(e) => {
                              updateAttendanceEntry(rec.id, sid, e.target.value as AttendanceStatus);
                              pushToast({
                                title: 'Attendance corrected',
                                description: `${st?.name}: ${e.target.value}`,
                                variant: 'success',
                              });
                            }}
                            className="h-7 rounded border border-border-strong px-1.5 text-[11px] bg-surface"
                          >
                            <option value="Present">Present</option>
                            <option value="Absent">Absent</option>
                            <option value="Duty Leave">Duty Leave</option>
                          </select>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
