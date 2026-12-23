import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calculator,
  Calendar as CalendarIcon,
  ClipboardCheck,
  FilePlus2,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  Input,
  Modal,
  PageHeader,
  ProgressBar,
  Select,
  StatCard,
  TableWrapper,
  Td,
  Th,
  Textarea,
} from '@/components/ui';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useCurrentStudent, useErpStore } from '@/store/useErpStore';
import {
  calculateClassesCanMiss,
  calculateClassesNeeded,
  getAttendanceTone,
  getStudentAttendanceSummary,
} from '@/utils/attendance';
import { formatDate, formatPercent } from '@/utils/format';

export function StudentAttendance() {
  const student = useCurrentStudent();
  const db = useErpStore((s) => s.db);
  const submitApplication = useErpStore((s) => s.submitApplication);
  const pushToast = useErpStore((s) => s.pushToast);

  const threshold = db.settings.attendanceThreshold;
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('all');
  const [calcTarget, setCalcTarget] = useState<number>(threshold);
  const [calcSubjectId, setCalcSubjectId] = useState<string>('overall');

  const [corrOpen, setCorrOpen] = useState(false);
  const [corrSubjectId, setCorrSubjectId] = useState('');
  const [corrDate, setCorrDate] = useState('2026-12-10');
  const [corrReason, setCorrReason] = useState('');

  const summary = useMemo(() => {
    if (!student) return null;
    return getStudentAttendanceSummary(student, db.subjects, db.attendanceRecords, threshold);
  }, [student, db.subjects, db.attendanceRecords, threshold]);

  if (!student || !summary) return null;

  const myRecords = db.attendanceRecords
    .filter(
      (r) =>
        Boolean(r.entries[student.id]) &&
        (selectedSubjectId === 'all' || r.subjectId === selectedSubjectId),
    )
    .sort((a, b) => b.date.localeCompare(a.date));

  const calcStats =
    calcSubjectId === 'overall'
      ? { attended: summary.attended, total: summary.total, label: 'Overall Attendance' }
      : (() => {
          const match = summary.bySubject.find((s) => s.subject.id === calcSubjectId);
          return match
            ? {
                attended: match.attended,
                total: match.total,
                label: `${match.subject.code} — ${match.subject.shortName}`,
              }
            : { attended: summary.attended, total: summary.total, label: 'Overall Attendance' };
        })();

  const calcPct = calcStats.total > 0 ? (calcStats.attended / calcStats.total) * 100 : 100;
  const needToAttend = calculateClassesNeeded(calcStats.attended, calcStats.total, calcTarget);
  const canSkip = calculateClassesCanMiss(calcStats.attended, calcStats.total, calcTarget);

  // Calendar grid grouped by date for Nov–Dec 2026 sessions
  const uniqueDates = Array.from(new Set(myRecords.map((r) => r.date))).sort();

  const handleSubmitCorrection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!corrReason.trim() || !corrSubjectId) return;
    const sub = db.subjects.find((s) => s.id === corrSubjectId);
    const app = submitApplication({
      studentId: student.id,
      type: 'Attendance Correction',
      subject: `${sub?.code ?? 'Subject'} attendance correction on ${corrDate}`,
      reason: corrReason.trim(),
      targetDate: corrDate,
      targetSubjectId: corrSubjectId,
      routedTo: 'staff',
    });
    setCorrOpen(false);
    setCorrReason('');
    pushToast({
      title: 'Attendance correction submitted',
      description: `Ref: ${app.referenceId} sent to faculty.`,
      variant: 'success',
    });
  };

  const overallTone = getAttendanceTone(summary.percentage, threshold);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Attendance"
        title="My Attendance Tracker"
        subtitle={`Live calculations derived from marked lecture & practical logs · Minimum required threshold: ${threshold}%`}
        actions={
          <Button
            leftIcon={<FilePlus2 className="h-4 w-4" />}
            onClick={() => {
              setCorrSubjectId(summary.bySubject[0]?.subject.id ?? '');
              setCorrOpen(true);
            }}
          >
            Request Attendance Correction
          </Button>
        }
      />

      {/* Top Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Overall Attendance"
          value={formatPercent(summary.percentage)}
          sublabel={`${summary.attended} / ${summary.total} sessions`}
          icon={<ClipboardCheck className="h-4.5 w-4.5" />}
          tone={overallTone === 'danger' ? 'danger' : overallTone === 'warning' ? 'warning' : 'success'}
        />
        <StatCard
          label="Theory Sessions"
          value={formatPercent(summary.theoryOverall.percentage)}
          sublabel={`${summary.theoryOverall.attended} / ${summary.theoryOverall.total} attended`}
          icon={<ClipboardCheck className="h-4.5 w-4.5" />}
          tone="default"
        />
        <StatCard
          label="Practical Sessions"
          value={formatPercent(summary.practicalOverall.percentage)}
          sublabel={`${summary.practicalOverall.attended} / ${summary.practicalOverall.total} attended`}
          icon={<ClipboardCheck className="h-4.5 w-4.5" />}
          tone="forest"
        />
        <StatCard
          label="Duty Leave & Alerts"
          value={`${summary.dutyLeave} DL`}
          sublabel={`${summary.shortageSubjects.length} subject(s) below ${threshold}%`}
          icon={<AlertTriangle className="h-4.5 w-4.5" />}
          tone={summary.shortageSubjects.length > 0 ? 'danger' : 'success'}
        />
      </div>

      {/* Subject-wise Breakdown Table */}
      <Card>
        <CardHeader
          title="Subject-wise Attendance Breakdown"
          subtitle="Theory and practical attendance are tracked separately; Duty Leave counts toward attended lectures."
        />
        <TableWrapper>
          <thead>
            <tr>
              <Th>Subject</Th>
              <Th>Theory</Th>
              <Th>Practical</Th>
              <Th>P / A / DL</Th>
              <Th>Overall %</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody>
            {summary.bySubject.map((row) => {
              const tone = getAttendanceTone(row.percentage, threshold);
              return (
                <tr key={row.subject.id}>
                  <Td>
                    <p className="font-semibold text-ink">{row.subject.name}</p>
                    <p className="text-[11px] text-muted font-mono">{row.subject.code}</p>
                  </Td>
                  <Td className="tabular-nums">
                    {row.theory.total > 0 ? (
                      <>
                        {formatPercent(row.theory.percentage)}
                        <div className="text-[11px] text-muted">
                          {row.theory.attended}/{row.theory.total}
                        </div>
                      </>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </Td>
                  <Td className="tabular-nums">
                    {row.practical.total > 0 ? (
                      <>
                        {formatPercent(row.practical.percentage)}
                        <div className="text-[11px] text-muted">
                          {row.practical.attended}/{row.practical.total}
                        </div>
                      </>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </Td>
                  <Td className="tabular-nums text-xs">
                    <span className="text-success font-medium">{row.present}P</span> /{' '}
                    <span className="text-danger font-medium">{row.absent}A</span> /{' '}
                    <span className="text-warning font-medium">{row.dutyLeave}DL</span>
                  </Td>
                  <Td>
                    <div className="w-28">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold tabular-nums">
                          {formatPercent(row.percentage)}
                        </span>
                      </div>
                      <ProgressBar value={row.percentage} tone={tone} className="h-1.5" />
                    </div>
                  </Td>
                  <Td>
                    {row.isShortage ? (
                      <Badge tone="danger" dot>
                        Shortage · +{row.classesNeededForThreshold}
                      </Badge>
                    ) : (
                      <Badge tone="success" dot>
                        Eligible
                      </Badge>
                    )}
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </TableWrapper>
      </Card>

      {/* Recovery Calculator + Attendance Calendar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader
            title="Attendance Recovery Calculator"
            subtitle="Plan upcoming lectures to meet or maintain your target percentage."
            action={<Calculator className="h-4.5 w-4.5 text-secondary" />}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            <Select
              id="calc-sub"
              label="Subject"
              value={calcSubjectId}
              onChange={(e) => setCalcSubjectId(e.target.value)}
            >
              <option value="overall">Overall Attendance</option>
              {summary.bySubject.map((s) => (
                <option key={s.subject.id} value={s.subject.id}>
                  {s.subject.code} — {s.subject.shortName}
                </option>
              ))}
            </Select>
            <Input
              id="calc-target"
              type="number"
              min={50}
              max={95}
              label="Target Threshold (%)"
              value={calcTarget}
              onChange={(e) => setCalcTarget(Math.min(95, Math.max(50, Number(e.target.value) || 75)))}
            />
          </div>

          <div
            className={`p-4 rounded-xl border ${
              calcPct < calcTarget
                ? 'bg-danger-soft/70 border-red-200'
                : 'bg-success-soft/70 border-green-200'
            }`}
          >
            <p className="text-xs font-medium text-ink">
              {calcStats.label}:{' '}
              <strong className="tabular-nums">{formatPercent(calcPct)}</strong> (
              {calcStats.attended}/{calcStats.total})
            </p>
            {calcPct < calcTarget ? (
              <p className="text-sm font-semibold text-danger mt-1.5">
                Attend the next <span className="tabular-nums">{needToAttend}</span> consecutive{' '}
                {needToAttend === 1 ? 'session' : 'sessions'} without absence to reach{' '}
                {calcTarget}%.
              </p>
            ) : (
              <p className="text-sm font-semibold text-success mt-1.5">
                You are above {calcTarget}%. You can miss up to{' '}
                <span className="tabular-nums">{canSkip}</span> upcoming{' '}
                {canSkip === 1 ? 'session' : 'sessions'} and remain eligible.
              </p>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Attendance Calendar Indicators"
            subtitle="Recent recorded dates (Present / Absent / Duty Leave)"
            action={<CalendarIcon className="h-4.5 w-4.5 text-secondary" />}
          />
          <div className="flex flex-wrap gap-3 text-[11px] text-muted mb-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-success" /> Present
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-danger" /> Absent
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-warning" /> Duty Leave
            </span>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 max-h-56 overflow-y-auto pr-1">
            {uniqueDates.map((date) => {
              const dayStatuses = myRecords
                .filter((r) => r.date === date)
                .map((r) => r.entries[student.id]);
              return (
                <div
                  key={date}
                  className="p-2 rounded-lg border border-border bg-ivory/60 text-center"
                  title={`${formatDate(date)}: ${dayStatuses.join(', ')}`}
                >
                  <p className="text-[11px] font-semibold text-ink tabular-nums">
                    {date.slice(8)} {date.slice(5, 7) === '11' ? 'Nov' : 'Dec'}
                  </p>
                  <div className="flex justify-center gap-1 mt-1.5 flex-wrap">
                    {dayStatuses.map((st, idx) => (
                      <span
                        key={idx}
                        className={`h-2 w-2 rounded-full ${
                          st === 'Present'
                            ? 'bg-success'
                            : st === 'Duty Leave'
                              ? 'bg-warning'
                              : 'bg-danger'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Session Log Table */}
      <Card>
        <CardHeader
          title="Detailed Session Log"
          subtitle="Matches faculty lecture-wise attendance markings in real time."
          action={
            <Select
              aria-label="Filter log by subject"
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="w-52"
            >
              <option value="all">All Subjects</option>
              {summary.bySubject.map((s) => (
                <option key={s.subject.id} value={s.subject.id}>
                  {s.subject.code} — {s.subject.shortName}
                </option>
              ))}
            </Select>
          }
        />
        <TableWrapper>
          <thead>
            <tr>
              <Th>Date</Th>
              <Th>Subject</Th>
              <Th>Type</Th>
              <Th>Topic Covered</Th>
              <Th>Status</Th>
            </tr>
          </thead>
          <tbody>
            {myRecords.slice(0, 16).map((rec) => {
              const sub = db.subjects.find((s) => s.id === rec.subjectId);
              const status = rec.entries[student.id];
              return (
                <tr key={rec.id}>
                  <Td className="tabular-nums whitespace-nowrap">{formatDate(rec.date)}</Td>
                  <Td className="font-medium">{sub?.code} · {sub?.shortName}</Td>
                  <Td>
                    <Badge tone={rec.sessionType === 'Practical' ? 'gold' : 'sage'}>
                      {rec.sessionType}
                    </Badge>
                  </Td>
                  <Td className="text-muted text-xs">{rec.topicCovered}</Td>
                  <Td>
                    <StatusBadge status={status} />
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </TableWrapper>
      </Card>

      <Modal
        open={corrOpen}
        onClose={() => setCorrOpen(false)}
        title="Attendance Correction Request"
        subtitle="Routed to the respective faculty member for verification."
        footer={
          <>
            <Button variant="outline" onClick={() => setCorrOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="att-corr-form">
              Submit Request
            </Button>
          </>
        }
      >
        <form id="att-corr-form" onSubmit={handleSubmitCorrection} className="space-y-4">
          <Select
            id="att-corr-sub"
            label="Subject"
            required
            value={corrSubjectId}
            onChange={(e) => setCorrSubjectId(e.target.value)}
          >
            {summary.bySubject.map((s) => (
              <option key={s.subject.id} value={s.subject.id}>
                {s.subject.code} — {s.subject.name}
              </option>
            ))}
          </Select>
          <Input
            id="att-corr-date"
            type="date"
            label="Lecture Date"
            required
            value={corrDate}
            onChange={(e) => setCorrDate(e.target.value)}
          />
          <Textarea
            id="att-corr-reason"
            label="Reason & Supporting Details"
            required
            placeholder="Describe which session was marked incorrectly and whether you signed the physical sheet."
            value={corrReason}
            onChange={(e) => setCorrReason(e.target.value)}
          />
        </form>
      </Modal>
    </div>
  );
}
