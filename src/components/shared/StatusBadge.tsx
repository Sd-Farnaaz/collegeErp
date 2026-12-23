import { Badge, type BadgeTone } from '@/components/ui';

export function statusTone(status: string): BadgeTone {
  switch (status) {
    case 'Approved':
    case 'Evaluated':
    case 'Verified':
    case 'Completed':
    case 'Resolved':
    case 'Operational':
    case 'Present':
    case 'Active':
    case 'Published':
    case 'Cleared':
    case 'Returned':
      return 'success';
    case 'Pending':
    case 'Pending Approval':
    case 'Pending Verification':
    case 'Under Review':
    case 'In Progress':
    case 'In Review':
    case 'Rescheduled':
    case 'Duty Leave':
    case 'Upcoming':
    case 'Claimed':
    case 'Medium':
      return 'warning';
    case 'Rejected':
    case 'Overdue':
    case 'Absent':
    case 'Cancelled':
    case 'Issue Reported':
    case 'Open':
    case 'High':
    case 'Revision Requested':
    case 'Revision Needed':
    case 'Probation':
      return 'danger';
    case 'Submitted':
    case 'Recorded':
    case 'Scheduled':
    case 'Live':
    case 'On Leave':
      return 'info';
    case 'Maintenance':
    case 'Draft':
    case 'Closed':
    case 'Low':
    default:
      return 'neutral';
  }
}

export function StatusBadge({ status, dot = true }: { status: string; dot?: boolean }) {
  return (
    <Badge tone={statusTone(status)} dot={dot}>
      {status}
    </Badge>
  );
}
