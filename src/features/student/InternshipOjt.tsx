import { useState } from 'react';
import { Briefcase, Plus, FileCheck2, Calendar } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardHeader,
  FileUploadDemo,
  Input,
  Modal,
  PageHeader,
  Select,
  Textarea,
  type SelectedDemoFile,
} from '@/components/ui';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useCurrentStudent, useErpStore } from '@/store/useErpStore';
import { formatDate } from '@/utils/format';

export function InternshipOjt() {
  const student = useCurrentStudent();
  const internships = useErpStore((s) => s.db.internships);
  const faculty = useErpStore((s) => s.db.faculty);
  const registerInternship = useErpStore((s) => s.registerInternship);
  const addDiary = useErpStore((s) => s.addInternshipDiary);
  const updateCert = useErpStore((s) => s.updateInternshipCert);
  const pushToast = useErpStore((s) => s.pushToast);

  const myInternship = internships.find((i) => i.studentId === student?.id);

  const [regOpen, setRegOpen] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [companyLocation, setCompanyLocation] = useState('Aurangabad');
  const [roleTitle, setRoleTitle] = useState('');
  const [mentorName, setMentorName] = useState('');
  const [mentorEmail, setMentorEmail] = useState('');
  const [startDate, setStartDate] = useState('2026-12-01');
  const [endDate, setEndDate] = useState('2027-02-28');
  const [mode, setMode] = useState<'On-site' | 'Hybrid' | 'Remote'>('Hybrid');
  const [offerFile, setOfferFile] = useState<SelectedDemoFile | null>(null);

  const [diaryOpen, setDiaryOpen] = useState(false);
  const [weekRange, setWeekRange] = useState('16 Nov – 21 Nov 2026');
  const [hoursLogged, setHoursLogged] = useState(25);
  const [summary, setSummary] = useState('');

  const [certFile, setCertFile] = useState<SelectedDemoFile | null>(null);

  if (!student) return null;

  const verifier = myInternship?.verifiedBy
    ? faculty.find((f) => f.id === myInternship.verifiedBy)?.name
    : null;

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !roleTitle.trim()) return;
    registerInternship({
      studentId: student.id,
      companyName: companyName.trim(),
      companyLocation: companyLocation.trim(),
      roleTitle: roleTitle.trim(),
      mentorName: mentorName.trim(),
      mentorEmail: mentorEmail.trim(),
      startDate,
      endDate,
      mode,
      offerLetterFile: offerFile?.name,
    });
    setRegOpen(false);
    pushToast({ title: 'Internship submitted for verification', variant: 'success' });
  };

  const handleAddDiary = (e: React.FormEvent) => {
    e.preventDefault();
    if (!myInternship || !summary.trim()) return;
    addDiary(myInternship.id, {
      weekNumber: myInternship.diaryEntries.length + 1,
      weekRange,
      hoursLogged,
      summary: summary.trim(),
    });
    setDiaryOpen(false);
    setSummary('');
    pushToast({ title: 'Weekly diary entry added', variant: 'success' });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Practical & Career"
        title="Internship & OJT"
        subtitle="Track your internship registration, offer letter, weekly diary log, and departmental verification."
        actions={
          myInternship ? (
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setDiaryOpen(true)}>
              Log Weekly Diary
            </Button>
          ) : (
            <Button leftIcon={<Briefcase className="h-4 w-4" />} onClick={() => setRegOpen(true)}>
              Register Internship
            </Button>
          )
        }
      />

      {!myInternship ? (
        <Card className="text-center py-10">
          <p className="text-sm font-semibold text-ink">No Internship Registered</p>
          <p className="text-xs text-muted mt-1">Register your OJT company and offer letter for faculty verification.</p>
          <Button className="mt-4" onClick={() => setRegOpen(true)}>
            Register Internship
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-5">
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <Badge tone="forest">{myInternship.mode}</Badge>
                  {myInternship.stipend && <Badge tone="gold">{myInternship.stipend}</Badge>}
                </div>
                <StatusBadge status={myInternship.status} />
              </div>
              <h2 className="text-xl font-bold font-heading text-ink">
                {myInternship.roleTitle}
              </h2>
              <p className="text-sm font-medium text-secondary mt-0.5">
                {myInternship.companyName} · {myInternship.companyLocation}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 text-xs">
                <div className="p-3 rounded-lg bg-ivory border border-border">
                  <p className="text-muted">Duration</p>
                  <p className="font-semibold text-ink mt-0.5 inline-flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-secondary" />
                    {formatDate(myInternship.startDate)} – {formatDate(myInternship.endDate)}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-ivory border border-border">
                  <p className="text-muted">Industry Mentor</p>
                  <p className="font-semibold text-ink mt-0.5">{myInternship.mentorName}</p>
                  <p className="text-muted">{myInternship.mentorEmail}</p>
                </div>
              </div>

              {myInternship.remarks && (
                <div className="mt-4 p-3 rounded-lg bg-sage-soft/60 border border-sage text-xs text-forest">
                  <strong>Verification Remarks:</strong> {myInternship.remarks}{' '}
                  {verifier && <span className="text-muted">({verifier})</span>}
                </div>
              )}
            </Card>

            <Card>
              <CardHeader
                title="Weekly Work Diary"
                subtitle={`${myInternship.diaryEntries.length} week(s) logged`}
                action={
                  <Button variant="outline" size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={() => setDiaryOpen(true)}>
                    Add Week
                  </Button>
                }
              />
              <div className="space-y-3">
                {myInternship.diaryEntries.map((entry) => (
                  <div key={entry.id} className="p-3.5 rounded-lg border border-border bg-ivory/50">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-forest">
                        Week {entry.weekNumber} · {entry.weekRange}
                      </p>
                      <Badge tone="neutral">{entry.hoursLogged} hrs</Badge>
                    </div>
                    <p className="text-xs text-ink mt-1.5 leading-relaxed">{entry.summary}</p>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <div className="space-y-5">
            <Card>
              <CardHeader title="Offer Letter" action={<FileCheck2 className="h-4 w-4 text-secondary" />} />
              <p className="text-xs font-medium text-ink break-all">
                {myInternship.offerLetterFile ?? 'Not attached'}
              </p>
              <p className="text-[11px] text-muted mt-1">Simulated upload metadata stored locally.</p>
            </Card>
            <Card>
              <CardHeader title="Completion Certificate" />
              {myInternship.completionCertFile ? (
                <p className="text-xs font-medium text-success break-all">
                  Attached: {myInternship.completionCertFile}
                </p>
              ) : (
                <div className="space-y-3">
                  <FileUploadDemo
                    label="Select Certificate (PDF)"
                    value={certFile}
                    onChange={setCertFile}
                  />
                  <Button
                    size="sm"
                    disabled={!certFile}
                    onClick={() => {
                      if (!certFile) return;
                      updateCert(myInternship.id, certFile.name);
                      setCertFile(null);
                      pushToast({ title: 'Completion certificate attached', variant: 'success' });
                    }}
                  >
                    Save Certificate
                  </Button>
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      <Modal
        open={regOpen}
        onClose={() => setRegOpen(false)}
        title="Register Internship / OJT"
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setRegOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="int-reg-form">
              Submit Registration
            </Button>
          </>
        }
      >
        <form id="int-reg-form" onSubmit={handleRegister} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Company Name" required value={companyName} onChange={(e) => setCompanyName(e.target.value)} />
            <Input label="Location" required value={companyLocation} onChange={(e) => setCompanyLocation(e.target.value)} />
            <Input label="Role Title" required value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} />
            <Select label="Mode" value={mode} onChange={(e) => setMode(e.target.value as typeof mode)}>
              <option>On-site</option>
              <option>Hybrid</option>
              <option>Remote</option>
            </Select>
            <Input label="Start Date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            <Input label="End Date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            <Input label="Mentor Name" required value={mentorName} onChange={(e) => setMentorName(e.target.value)} />
            <Input label="Mentor Email" type="email" required value={mentorEmail} onChange={(e) => setMentorEmail(e.target.value)} />
          </div>
          <FileUploadDemo label="Offer Letter (PDF)" value={offerFile} onChange={setOfferFile} />
        </form>
      </Modal>

      <Modal
        open={diaryOpen}
        onClose={() => setDiaryOpen(false)}
        title="Add Weekly Diary Entry"
        footer={
          <>
            <Button variant="outline" onClick={() => setDiaryOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="diary-form">
              Save Entry
            </Button>
          </>
        }
      >
        <form id="diary-form" onSubmit={handleAddDiary} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Week Range" required value={weekRange} onChange={(e) => setWeekRange(e.target.value)} />
            <Input
              label="Hours Logged"
              type="number"
              min={1}
              max={60}
              required
              value={hoursLogged}
              onChange={(e) => setHoursLogged(Number(e.target.value))}
            />
          </div>
          <Textarea
            label="Work Summary & Learnings"
            required
            rows={4}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Summarize key tasks completed, technologies used, and outcomes."
          />
        </form>
      </Modal>
    </div>
  );
}
