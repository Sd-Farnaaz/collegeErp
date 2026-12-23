import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FilePlus2, Paperclip } from 'lucide-react';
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
  TableEmpty,
  TableWrapper,
  Td,
  Th,
  Textarea,
  type SelectedDemoFile,
} from '@/components/ui';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useCurrentStudent, useErpStore } from '@/store/useErpStore';
import { formatDateTime } from '@/utils/format';
import type { ApplicationType } from '@/types/erp';

const APPLICATION_TYPES: ApplicationType[] = [
  'Duty Leave',
  'Attendance Undertaking',
  'Attendance Correction',
  'Division Change',
  'Subject Change',
  'Profile Correction',
];

const appSchema = z.object({
  type: z.enum([
    'Duty Leave',
    'Attendance Undertaking',
    'Attendance Correction',
    'Division Change',
    'Subject Change',
    'Profile Correction',
  ]),
  subject: z.string().trim().min(5, 'Provide a concise subject line.'),
  reason: z.string().trim().min(12, 'Please provide a clear reason (at least 12 characters).'),
  targetDate: z.string().optional(),
  requestedValue: z.string().optional(),
});

type AppFormValues = z.infer<typeof appSchema>;

export function DigitalApplications() {
  const student = useCurrentStudent();
  const applications = useErpStore((s) => s.db.applications);
  const faculty = useErpStore((s) => s.db.faculty);
  const submitApplication = useErpStore((s) => s.submitApplication);
  const pushToast = useErpStore((s) => s.pushToast);

  const [open, setOpen] = useState(false);
  const [filterType, setFilterType] = useState<'All' | ApplicationType>('All');
  const [file, setFile] = useState<SelectedDemoFile | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<AppFormValues>({
    resolver: zodResolver(appSchema),
    defaultValues: {
      type: 'Duty Leave',
      subject: '',
      reason: '',
      targetDate: '',
      requestedValue: '',
    },
  });

  if (!student) return null;

  const selectedType = watch('type');
  const myApps = applications
    .filter((a) => a.studentId === student.id)
    .filter((a) => filterType === 'All' || a.type === filterType)
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));

  const onSubmit = (values: AppFormValues) => {
    const routedTo = values.type === 'Attendance Correction' ? 'staff' : 'hod';
    const created = submitApplication({
      studentId: student.id,
      type: values.type,
      subject: values.subject,
      reason: values.reason,
      targetDate: values.targetDate || undefined,
      requestedValue: values.requestedValue || undefined,
      attachmentName: file?.name,
      attachmentSize: file?.size,
      routedTo,
    });
    setOpen(false);
    setFile(null);
    reset();
    pushToast({
      title: 'Application submitted',
      description: `Ref: ${created.referenceId} routed to ${routedTo.toUpperCase()}.`,
      variant: 'success',
    });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Department Services"
        title="Digital Applications"
        subtitle="Submit departmental requests online with tracked reference IDs and approval history. Official certificate issuance is outside this pilot."
        actions={
          <Button leftIcon={<FilePlus2 className="h-4 w-4" />} onClick={() => setOpen(true)}>
            New Application
          </Button>
        }
      />

      <Card>
        <CardHeader
          title="Application History"
          subtitle={`${myApps.length} request(s) found`}
          action={
            <Select
              aria-label="Filter application type"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value as 'All' | ApplicationType)}
              className="w-52"
            >
              <option value="All">All Types</option>
              {APPLICATION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          }
        />
        <TableWrapper>
          <thead>
            <tr>
              <Th>Reference ID</Th>
              <Th>Type</Th>
              <Th>Subject &amp; Details</Th>
              <Th>Submitted</Th>
              <Th>Status</Th>
              <Th>Reviewer Remarks</Th>
            </tr>
          </thead>
          <tbody>
            {myApps.length === 0 ? (
              <TableEmpty colSpan={6} title="No applications yet" description="Click 'New Application' to submit a departmental request." />
            ) : (
              myApps.map((app) => {
                const reviewer = app.reviewedBy
                  ? faculty.find((f) => f.id === app.reviewedBy)?.name
                  : null;
                return (
                  <tr key={app.id}>
                    <Td className="font-mono text-xs font-semibold text-forest whitespace-nowrap">
                      {app.referenceId}
                    </Td>
                    <Td>
                      <Badge tone="sage">{app.type}</Badge>
                    </Td>
                    <Td>
                      <p className="font-semibold text-ink text-xs">{app.subject}</p>
                      <p className="text-[11px] text-muted line-clamp-1 mt-0.5">{app.reason}</p>
                      {app.attachmentName && (
                        <p className="inline-flex items-center gap-1 text-[10.5px] text-secondary mt-0.5">
                          <Paperclip className="h-3 w-3" /> {app.attachmentName}
                        </p>
                      )}
                    </Td>
                    <Td className="text-xs text-muted whitespace-nowrap">
                      {formatDateTime(app.submittedAt)}
                    </Td>
                    <Td>
                      <StatusBadge status={app.status} />
                    </Td>
                    <Td className="text-xs text-muted max-w-xs">
                      {app.reviewerRemarks ? (
                        <>
                          <p className="text-ink">{app.reviewerRemarks}</p>
                          {reviewer && (
                            <p className="text-[10.5px] text-slate-400 mt-0.5">— {reviewer}</p>
                          )}
                        </>
                      ) : (
                        <span className="text-slate-400">Awaiting {app.routedTo.toUpperCase()} review</span>
                      )}
                    </Td>
                  </tr>
                );
              })
            )}
          </tbody>
        </TableWrapper>
      </Card>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Submit Digital Application"
        subtitle="Automatically routed to Staff or HOD approval queue."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="new-app-form">
              Submit Request
            </Button>
          </>
        }
      >
        <form id="new-app-form" onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select id="app-type" label="Application Type" required {...register('type')}>
              {APPLICATION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
            {(selectedType === 'Duty Leave' || selectedType === 'Attendance Correction') && (
              <Input
                id="app-date"
                type="date"
                label="Relevant Date"
                {...register('targetDate')}
              />
            )}
            {(selectedType === 'Division Change' ||
              selectedType === 'Subject Change' ||
              selectedType === 'Profile Correction') && (
              <Input
                id="app-req"
                label="Requested Change"
                placeholder="e.g., Shift to Batch P2"
                {...register('requestedValue')}
              />
            )}
          </div>
          <Input
            id="app-subject"
            label="Subject"
            required
            placeholder="Brief title of your request"
            error={errors.subject?.message}
            {...register('subject')}
          />
          <Textarea
            id="app-reason"
            label="Reason / Justification"
            required
            rows={4}
            placeholder="Explain your request clearly with dates or supporting context."
            error={errors.reason?.message}
            {...register('reason')}
          />
          <FileUploadDemo
            label="Supporting Document (Optional)"
            value={file}
            onChange={setFile}
          />
        </form>
      </Modal>
    </div>
  );
}
