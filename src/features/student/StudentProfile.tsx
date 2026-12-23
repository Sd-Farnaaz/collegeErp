import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Lock, Save, FileEdit } from 'lucide-react';
import { Badge, Button, Card, CardHeader, Input, Modal, PageHeader, Textarea } from '@/components/ui';
import { useCurrentStudent, useErpStore } from '@/store/useErpStore';
import { formatDate, semesterLabel } from '@/utils/format';

const contactSchema = z.object({
  phone: z.string().trim().min(10, 'Enter a valid 10-digit mobile number.'),
  parentPhone: z.string().trim().min(10, 'Enter a valid guardian phone number.'),
  address: z.string().trim().min(6, 'Address is required.'),
  city: z.string().trim().min(2, 'City is required.'),
});

type ContactForm = z.infer<typeof contactSchema>;

export function StudentProfile() {
  const student = useCurrentStudent();
  const updateStudentContact = useErpStore((s) => s.updateStudentContact);
  const submitApplication = useErpStore((s) => s.submitApplication);
  const pushToast = useErpStore((s) => s.pushToast);

  const [correctionOpen, setCorrectionOpen] = useState(false);
  const [corrField, setCorrField] = useState('Full Name Spelling');
  const [corrValue, setCorrValue] = useState('');
  const [corrReason, setCorrReason] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ContactForm>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      phone: student?.phone ?? '',
      parentPhone: student?.parentPhone ?? '',
      address: student?.address ?? '',
      city: student?.city ?? '',
    },
  });

  if (!student) return null;

  const onSaveContact = (data: ContactForm) => {
    updateStudentContact(student.id, data);
    pushToast({
      title: 'Contact information updated',
      description: 'Changes saved to browser LocalStorage.',
      variant: 'success',
    });
  };

  const onSubmitCorrection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!corrValue.trim() || !corrReason.trim()) return;
    const app = submitApplication({
      studentId: student.id,
      type: 'Profile Correction',
      subject: `Profile Correction: ${corrField}`,
      reason: corrReason.trim(),
      requestedValue: `${corrField} → ${corrValue.trim()}`,
      routedTo: 'hod',
    });
    setCorrectionOpen(false);
    setCorrValue('');
    setCorrReason('');
    pushToast({
      title: 'Correction request submitted',
      description: `Reference ID: ${app.referenceId}`,
      variant: 'success',
    });
  };

  const readOnlyRows = [
    { label: 'PRN (Permanent Reg. No.)', value: student.prn, mono: true },
    { label: 'Roll Number', value: student.rollNo, mono: true },
    { label: 'Programme', value: student.programme },
    { label: 'Academic Year', value: student.year },
    { label: 'Current Semester', value: semesterLabel(student.semester) },
    { label: 'Division', value: `Division ${student.division}` },
    { label: 'Practical Batch', value: `Batch ${student.batch}` },
    { label: 'Admission Year', value: student.admissionYear },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Account"
        title="Student Profile"
        subtitle="Academic identification fields are institutional records and read-only. You may update permitted contact details or request a correction."
        actions={
          <Button
            variant="outline"
            leftIcon={<FileEdit className="h-4 w-4" />}
            onClick={() => setCorrectionOpen(true)}
          >
            Request Academic Correction
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Identity Summary */}
        <Card className="lg:col-span-1">
          <div className="flex flex-col items-center text-center pb-5 border-b border-border">
            <div className="h-20 w-20 rounded-full bg-forest text-gold text-2xl font-bold font-heading flex items-center justify-center border-2 border-gold/50">
              {student.name
                .split(' ')
                .map((p) => p[0])
                .join('')
                .slice(0, 2)}
            </div>
            <h2 className="text-lg font-bold font-heading text-ink mt-3">{student.name}</h2>
            <p className="text-xs text-muted">{student.email}</p>
            <div className="flex flex-wrap justify-center gap-1.5 mt-3">
              <Badge tone="forest">{student.programme}</Badge>
              <Badge tone="sage">{student.year} · {semesterLabel(student.semester)}</Badge>
              <Badge tone="success" dot>{student.status}</Badge>
            </div>
          </div>
          <dl className="mt-4 space-y-2.5 text-xs">
            <div className="flex justify-between">
              <dt className="text-muted">Date of Birth</dt>
              <dd className="font-medium text-ink">{formatDate(student.dateOfBirth)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Gender</dt>
              <dd className="font-medium text-ink">{student.gender}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Blood Group</dt>
              <dd className="font-medium text-ink">{student.bloodGroup}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Guardian Name</dt>
              <dd className="font-medium text-ink">{student.guardianName}</dd>
            </div>
          </dl>
        </Card>

        {/* Academic Read-only + Editable Contact */}
        <div className="lg:col-span-2 space-y-5">
          <Card>
            <CardHeader
              title="Academic Identification"
              subtitle="Verified departmental record (read-only)"
              action={
                <Badge tone="neutral">
                  <Lock className="h-3 w-3" /> Read-only
                </Badge>
              }
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {readOnlyRows.map((row) => (
                <div
                  key={row.label}
                  className="p-3 rounded-lg bg-ivory border border-border/80"
                >
                  <p className="text-[11px] font-medium text-muted">{row.label}</p>
                  <p
                    className={`text-sm font-semibold text-ink mt-0.5 ${row.mono ? 'font-mono' : ''}`}
                  >
                    {row.value}
                  </p>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Editable Contact Information"
              subtitle="Keep your phone number and residential address up to date."
            />
            <form onSubmit={handleSubmit(onSaveContact)} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                id="profile-phone"
                label="Student Mobile"
                required
                error={errors.phone?.message}
                {...register('phone')}
              />
              <Input
                id="profile-parent-phone"
                label="Guardian / Parent Mobile"
                required
                error={errors.parentPhone?.message}
                {...register('parentPhone')}
              />
              <div className="sm:col-span-2">
                <Input
                  id="profile-address"
                  label="Residential Address"
                  required
                  error={errors.address?.message}
                  {...register('address')}
                />
              </div>
              <Input
                id="profile-city"
                label="City"
                required
                error={errors.city?.message}
                {...register('city')}
              />
              <div className="flex items-end">
                <Button
                  type="submit"
                  loading={isSubmitting}
                  leftIcon={<Save className="h-4 w-4" />}
                >
                  Save Contact Details
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>

      <Modal
        open={correctionOpen}
        onClose={() => setCorrectionOpen(false)}
        title="Request Profile Correction"
        subtitle="Creates a tracked Digital Application routed to the HOD office."
        footer={
          <>
            <Button variant="outline" onClick={() => setCorrectionOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="corr-form">
              Submit Request
            </Button>
          </>
        }
      >
        <form id="corr-form" onSubmit={onSubmitCorrection} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-ink mb-1.5">Field to Correct</label>
            <select
              value={corrField}
              onChange={(e) => setCorrField(e.target.value)}
              className="w-full h-9.5 rounded-lg border border-border-strong bg-surface px-3 text-sm"
            >
              <option>Full Name Spelling</option>
              <option>Date of Birth</option>
              <option>PRN Correction</option>
              <option>Guardian Name</option>
              <option>Blood Group</option>
            </select>
          </div>
          <Input
            id="corr-value"
            label="Corrected Value"
            required
            placeholder="Enter the exact value as per official ID"
            value={corrValue}
            onChange={(e) => setCorrValue(e.target.value)}
          />
          <Textarea
            id="corr-reason"
            label="Justification / Reference"
            required
            placeholder="Briefly describe the discrepancy (e.g., SSC marksheet spelling)."
            value={corrReason}
            onChange={(e) => setCorrReason(e.target.value)}
          />
        </form>
      </Modal>
    </div>
  );
}
