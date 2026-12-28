import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Edit3,
  LayoutGrid,
  List,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  UserMinus,
  Users,
} from 'lucide-react';
import {
  EmptyState,
  GlassButton,
  GlassCard,
  GlassModal,
  KpiTile,
  SectionHeader,
  StatusPill,
} from '@/components/glass';
import { parseProblemDetails } from '@/services/apiClient';
import { endpoints, type BackendFacultyDto } from '@/services/endpoints';
import { useErpStore } from '@/store/useErpStore';
import { useToastStore } from '@/store/useToastStore';
import { cn } from '@/utils/cn';
import type { PermissionFlag } from '@/types/erp';

const PERMISSION_FLAGS: { key: PermissionFlag; label: string; desc: string }[] = [
  { key: 'is_lab_incharge', label: 'Lab In-Charge', desc: 'Manage lab tickets, PC faults & clearance' },
  { key: 'is_class_coordinator', label: 'Class Coordinator', desc: 'View guardian contacts & coordinate cohorts' },
  { key: 'is_project_coord', label: 'Project Coordinator', desc: 'Oversee final-year projects & viva panels' },
  { key: 'is_event_coord', label: 'Event Coordinator', desc: 'Manage department events & certificates' },
];

type StatusFilter = 'ALL' | 'Active' | 'OnLeave' | 'Relieved';

interface FacultyFormState {
  employeeId: string;
  fullName: string;
  email: string;
  designation: string;
  phone: string;
  officeRoom: string;
  qualification: string;
  specialization: string;
  maxWeeklyLoad: string;
  status: 'Active' | 'OnLeave' | 'Relieved';
  permissionFlags: PermissionFlag[];
}

const EMPTY_FORM: FacultyFormState = {
  employeeId: '',
  fullName: '',
  email: '',
  designation: 'Assistant Professor',
  phone: '',
  officeRoom: '',
  qualification: '',
  specialization: '',
  maxWeeklyLoad: '16',
  status: 'Active',
  permissionFlags: [],
};

function getInitials(name: string): string {
  return (
    name
      .replace(/^dr\.?\s*/i, '')
      .replace(/^prof\.?\s*/i, '')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'FA'
  );
}

function statusLabel(status: BackendFacultyDto['status']): string {
  return status === 'OnLeave' ? 'On Leave' : status;
}

function statusTone(status: BackendFacultyDto['status']): 'green' | 'amber' | 'red' {
  if (status === 'Active') return 'green';
  if (status === 'OnLeave') return 'amber';
  return 'red';
}

export function HodFacultyDirectoryPage() {
  const { db } = useErpStore();
  const pushToast = useToastStore((s) => s.pushToast);

  const [rows, setRows] = useState<BackendFacultyDto[]>([]);
  const [loading, setLoading] = useState(() => endpoints.isApiMode());
  const [liveConnected, setLiveConnected] = useState(false);

  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  // Add / Edit modal drawer state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FacultyFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // One-time temporary password modal after creating faculty
  const [issuedAccount, setIssuedAccount] = useState<{
    name: string;
    employeeId: string;
    tempPassword: string;
  } | null>(null);

  // Deactivate confirmation
  const [deactivating, setDeactivating] = useState<BackendFacultyDto | null>(null);
  const [deactivatingBusy, setDeactivatingBusy] = useState(false);

  const loadFaculty = useCallback(async () => {
    if (!endpoints.isApiMode()) {
      setRows(
        db.faculty.map((f) => ({
          id: f.id,
          employeeId: f.employeeId,
          fullName: f.name,
          email: f.email,
          designation: f.designation,
          qualification: f.qualification,
          specialization: f.specialization,
          maxWeeklyLoad: f.maxWeeklyLoad,
          permissionFlags: f.permissionFlags,
          status: f.status === 'On Leave' ? 'OnLeave' : 'Active',
        })),
      );
      setLiveConnected(false);
      return;
    }

    setLoading(true);
    try {
      const res = await endpoints.faculty.list();
      setRows(Array.isArray(res.data) ? res.data : []);
      setLiveConnected(true);
    } catch (err) {
      const problem = parseProblemDetails(err);
      setLiveConnected(false);
      pushToast({
        title: 'Could not load faculty directory',
        description: problem.detail,
        variant: 'error',
      });
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pushToast]);

  useEffect(() => {
    void loadFaculty();
  }, [loadFaculty]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((f) => {
      if (statusFilter !== 'ALL' && f.status !== statusFilter) return false;
      if (!q) return true;
      return `${f.fullName} ${f.employeeId} ${f.email} ${f.designation} ${f.specialization ?? ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [rows, search, statusFilter]);

  const counts = useMemo(
    () => ({
      total: rows.length,
      active: rows.filter((r) => r.status === 'Active').length,
      onLeave: rows.filter((r) => r.status === 'OnLeave').length,
      delegated: rows.filter((r) => (r.permissionFlags?.length ?? 0) > 0).length,
    }),
    [rows],
  );

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (f: BackendFacultyDto) => {
    setEditingId(f.id);
    setForm({
      employeeId: f.employeeId,
      fullName: f.fullName,
      email: f.email,
      designation: f.designation,
      phone: f.phone ?? '',
      officeRoom: f.officeRoom ?? '',
      qualification: f.qualification ?? '',
      specialization: f.specialization ?? '',
      maxWeeklyLoad: String(f.maxWeeklyLoad ?? 16),
      status: f.status,
      permissionFlags: (f.permissionFlags ?? []) as PermissionFlag[],
    });
    setFormError('');
    setModalOpen(true);
  };

  const toggleFlag = (flag: PermissionFlag) => {
    setForm((prev) => ({
      ...prev,
      permissionFlags: prev.permissionFlags.includes(flag)
        ? prev.permissionFlags.filter((item) => item !== flag)
        : [...prev.permissionFlags, flag],
    }));
  };

  const handleSave = async () => {
    setFormError('');
    const fullName = form.fullName.trim();
    const email = form.email.trim();
    const employeeId = form.employeeId.trim().toUpperCase();
    const maxWeeklyLoad = Number(form.maxWeeklyLoad);

    if (!editingId && employeeId.length < 2) {
      setFormError('Enter an employee ID (e.g., MACA-CS-01).');
      return;
    }
    if (fullName.length < 3) {
      setFormError('Enter the faculty member’s full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFormError('Enter a valid email address.');
      return;
    }
    if (form.phone.trim() && !/^[6-9]\d{9}$/.test(form.phone.trim())) {
      setFormError('Phone must be a valid 10-digit Indian mobile number.');
      return;
    }
    if (Number.isNaN(maxWeeklyLoad) || maxWeeklyLoad < 1 || maxWeeklyLoad > 40) {
      setFormError('Weekly load cap must be between 1 and 40 hours.');
      return;
    }

    const payload = {
      employeeId,
      fullName,
      email,
      designation: form.designation.trim() || 'Assistant Professor',
      phone: form.phone.trim() || undefined,
      officeRoom: form.officeRoom.trim() || undefined,
      qualification: form.qualification.trim() || undefined,
      specialization: form.specialization.trim() || undefined,
      maxWeeklyLoad,
      status: form.status,
      permissionFlags: form.permissionFlags,
    };

    setSaving(true);
    try {
      if (editingId) {
        if (endpoints.isApiMode()) {
          const res = await endpoints.faculty.update(editingId, payload);
          setRows((prev) => prev.map((r) => (r.id === editingId ? res.data : r)));
        } else {
          setRows((prev) =>
            prev.map((r) => (r.id === editingId ? { ...r, ...payload, id: editingId } : r)),
          );
        }
        pushToast({ title: `Updated ${fullName}`, variant: 'success' });
      } else {
        if (endpoints.isApiMode()) {
          const res = await endpoints.faculty.create(payload);
          const createdProfile = res.data?.profile;
          const tempPw = res.data?.temporaryPassword;
          if (createdProfile) setRows((prev) => [createdProfile, ...prev]);
          if (tempPw) {
            setIssuedAccount({
              name: fullName,
              employeeId,
              tempPassword: tempPw,
            });
          }
        } else {
          setRows((prev) => [{ id: `fac-${Date.now()}`, ...payload }, ...prev]);
        }
        pushToast({ title: `Added ${fullName} to faculty directory`, variant: 'success' });
      }
      setModalOpen(false);
    } catch (err) {
      const problem = parseProblemDetails(err);
      setFormError(problem.detail);
      pushToast({ title: problem.title, description: problem.detail, variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDeactivate = async () => {
    if (!deactivating) return;
    setDeactivatingBusy(true);
    try {
      if (endpoints.isApiMode()) {
        await endpoints.faculty.deactivate(deactivating.id);
      }
      setRows((prev) =>
        prev.map((r) => (r.id === deactivating.id ? { ...r, status: 'Relieved' } : r)),
      );
      pushToast({ title: `${deactivating.fullName} marked as Relieved`, variant: 'info' });
      setDeactivating(null);
    } catch (err) {
      const problem = parseProblemDetails(err);
      pushToast({ title: problem.title, description: problem.detail, variant: 'error' });
    } finally {
      setDeactivatingBusy(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <SectionHeader
        eyebrow="Department Staff Management"
        title="Faculty Directory & Load Caps"
        subtitle="Manage faculty profiles, weekly teaching load caps, active/leave status, and delegated department responsibilities."
        actions={
          <>
            <StatusPill tone={liveConnected ? 'green' : 'gold'}>
              {liveConnected ? 'Connected' : endpoints.isApiMode() ? 'Offline / Retrying' : 'Preview Mode'}
            </StatusPill>
            <GlassButton
              variant="ghost"
              size="sm"
              loading={loading}
              icon={<RefreshCw className="w-3.5 h-3.5" />}
              onClick={() => void loadFaculty()}
            >
              Refresh
            </GlassButton>
            <GlassButton
              variant="primary"
              size="sm"
              icon={<Plus className="w-3.5 h-3.5" />}
              onClick={openAdd}
            >
              Add Faculty
            </GlassButton>
          </>
        }
      />

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiTile value={counts.total} label="Total Faculty" hint="BCA & BCS Dept." icon={<Users className="w-4 h-4" />} />
        <KpiTile value={counts.active} label="Active Faculty" hint="Available for allocation" icon={<CheckCircle2 className="w-4 h-4" />} variant="gold" />
        <KpiTile value={counts.onLeave} label="On Leave" hint="Temporary unavailability" icon={<Users className="w-4 h-4" />} />
        <KpiTile value={counts.delegated} label="Delegated Leads" hint="Coordinators / Lab in-charge" icon={<ShieldCheck className="w-4 h-4" />} />
      </div>

      {/* Filters & View Switcher */}
      <GlassCard className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { value: 'ALL', label: 'All' },
              { value: 'Active', label: 'Active' },
              { value: 'OnLeave', label: 'On Leave' },
              { value: 'Relieved', label: 'Relieved' },
            ] as const
          ).map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setStatusFilter(f.value)}
              className={cn(
                'px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition',
                statusFilter === f.value ? 'btn-burgundy border border-gold/45' : 'theme-chip theme-text-muted hover:theme-text',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 theme-text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, ID or email…"
              className="w-full h-9 pl-9 pr-3 rounded-xl glass-input text-xs"
            />
          </div>

          <div className="inline-flex rounded-xl theme-chip p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              aria-label="Card view"
              className={cn(
                'w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer transition',
                viewMode === 'cards' ? 'bg-burgundy text-[#F7EFE6]' : 'theme-text-muted hover:theme-text',
              )}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="Table view"
              className={cn(
                'w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer transition',
                viewMode === 'table' ? 'bg-burgundy text-[#F7EFE6]' : 'theme-text-muted hover:theme-text',
              )}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </GlassCard>

      {/* Main Content */}
      {loading && rows.length === 0 ? (
        <GlassCard className="p-10 text-center text-xs theme-text-muted">
          <span className="inline-block w-5 h-5 rounded-full border-2 border-gold border-t-transparent animate-spin mb-2" />
          <div>Loading faculty directory…</div>
        </GlassCard>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="w-5 h-5" />}
          title="No faculty members found"
          description="Try clearing your filters or add a new faculty profile."
          action={
            <GlassButton variant="primary" size="sm" icon={<Plus className="w-3.5 h-3.5" />} onClick={openAdd}>
              Add Faculty
            </GlassButton>
          }
        />
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((f) => (
            <GlassCard key={f.id} className="flex flex-col justify-between gap-4 hover:border-gold/55 transition">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="w-11 h-11 rounded-full bg-burgundy border border-gold/65 flex items-center justify-center text-xs font-bold text-[#F7EFE6] shrink-0">
                    {getInitials(f.fullName)}
                  </div>
                  <StatusPill tone={statusTone(f.status)}>{statusLabel(f.status)}</StatusPill>
                </div>

                <div>
                  <h3 className="text-sm font-bold theme-text">{f.fullName}</h3>
                  <p className="text-[11px] theme-gold font-medium">{f.designation}</p>
                  <p className="text-[11px] font-mono theme-text-muted mt-0.5">{f.employeeId}</p>
                </div>

                <div className="text-[11px] theme-text-muted space-y-1 pt-2 border-t theme-border">
                  <div className="truncate">{f.email}</div>
                  {f.phone && <div>+91 {f.phone}</div>}
                  <div className="flex items-center justify-between gap-2">
                    <span>Weekly Load Cap</span>
                    <strong className="theme-text tabular-nums">{f.maxWeeklyLoad} hrs/wk</strong>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(f.permissionFlags?.length ?? 0) === 0 ? (
                    <span className="text-[10.5px] theme-text-muted">Standard faculty role</span>
                  ) : (
                    f.permissionFlags.map((flag) => (
                      <StatusPill key={flag} tone="gold">
                        <ShieldCheck className="w-3 h-3" />
                        {PERMISSION_FLAGS.find((p) => p.key === flag)?.label ?? flag}
                      </StatusPill>
                    ))
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 pt-3 border-t theme-border">
                <GlassButton variant="ghost" size="sm" icon={<Edit3 className="w-3.5 h-3.5" />} onClick={() => openEdit(f)} className="flex-1">
                  Edit Profile
                </GlassButton>
                {f.status !== 'Relieved' && (
                  <GlassButton
                    variant="danger"
                    size="sm"
                    icon={<UserMinus className="w-3.5 h-3.5" />}
                    onClick={() => setDeactivating(f)}
                    aria-label={`Deactivate ${f.fullName}`}
                  >
                    Relieve
                  </GlassButton>
                )}
              </div>
            </GlassCard>
          ))}
        </div>
      ) : (
        <GlassCard padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[780px]">
              <thead className="theme-table-head text-[11px] uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Employee ID</th>
                  <th className="px-4 py-3">Faculty Member</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Load Cap</th>
                  <th className="px-4 py-3">Roles / Flags</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y theme-border">
                {filtered.map((f) => (
                  <tr key={f.id} className="theme-table-row transition">
                    <td className="px-4 py-3 font-mono font-semibold theme-gold whitespace-nowrap">{f.employeeId}</td>
                    <td className="px-4 py-3">
                      <div className="font-semibold theme-text">{f.fullName}</div>
                      <div className="text-[10.5px] theme-text-muted">{f.designation}</div>
                    </td>
                    <td className="px-4 py-3 theme-text-soft">
                      <div>{f.email}</div>
                      {f.phone && <div className="text-[10.5px] theme-text-muted">+91 {f.phone}</div>}
                    </td>
                    <td className="px-4 py-3 font-semibold theme-text tabular-nums whitespace-nowrap">
                      {f.maxWeeklyLoad} hrs/wk
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {(f.permissionFlags?.length ?? 0) === 0 ? (
                          <span className="theme-text-muted">—</span>
                        ) : (
                          f.permissionFlags.map((flag) => (
                            <StatusPill key={flag} tone="gold">
                              {PERMISSION_FLAGS.find((p) => p.key === flag)?.label ?? flag}
                            </StatusPill>
                          ))
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusPill tone={statusTone(f.status)}>{statusLabel(f.status)}</StatusPill>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <GlassButton variant="ghost" size="sm" onClick={() => openEdit(f)}>
                          Edit
                        </GlassButton>
                        {f.status !== 'Relieved' && (
                          <GlassButton variant="danger" size="sm" onClick={() => setDeactivating(f)}>
                            Relieve
                          </GlassButton>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      {/* Add / Edit Faculty Modal */}
      <GlassModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Faculty Profile & Load Cap' : 'Add New Faculty Member'}
        subtitle={editingId ? `Employee ID: ${form.employeeId}` : 'A temporary login password will be generated automatically.'}
        size="lg"
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
              Cancel
            </GlassButton>
            <GlassButton variant="primary" size="sm" loading={saving} onClick={() => void handleSave()}>
              {editingId ? 'Save Changes' : 'Create Faculty Account'}
            </GlassButton>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          {formError && (
            <div role="alert" className="rounded-xl border border-status-red/50 bg-status-red/15 px-3 py-2 text-[#FCA5A5]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Employee ID *</span>
              <input
                value={form.employeeId}
                disabled={Boolean(editingId)}
                onChange={(e) => setForm((p) => ({ ...p, employeeId: e.target.value }))}
                placeholder="e.g., MACA-CS-08"
                className="w-full h-10 px-3 rounded-xl glass-input uppercase disabled:opacity-60"
              />
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Full Name *</span>
              <input
                value={form.fullName}
                onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                placeholder="e.g., Prof. Ayesha Khan"
                className="w-full h-10 px-3 rounded-xl glass-input"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Email Address *</span>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                placeholder="name@maca.ac.in"
                className="w-full h-10 px-3 rounded-xl glass-input"
              />
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Mobile Number (10 digits)</span>
              <input
                type="tel"
                maxLength={10}
                value={form.phone}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="98XXXXXXXX"
                className="w-full h-10 px-3 rounded-xl glass-input"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Designation</span>
              <input
                value={form.designation}
                onChange={(e) => setForm((p) => ({ ...p, designation: e.target.value }))}
                className="w-full h-10 px-3 rounded-xl glass-input"
              />
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Max Weekly Load (hrs)</span>
              <input
                type="number"
                min={1}
                max={40}
                value={form.maxWeeklyLoad}
                onChange={(e) => setForm((p) => ({ ...p, maxWeeklyLoad: e.target.value }))}
                className="w-full h-10 px-3 rounded-xl glass-input tabular-nums"
              />
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Status</span>
              <select
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value as BackendFacultyDto['status'] }))}
                className="w-full h-10 px-3 rounded-xl glass-input"
              >
                <option value="Active">Active</option>
                <option value="OnLeave">On Leave</option>
                <option value="Relieved">Relieved</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Qualification</span>
              <input
                value={form.qualification}
                onChange={(e) => setForm((p) => ({ ...p, qualification: e.target.value }))}
                placeholder="e.g., M.Sc. (CS), NET"
                className="w-full h-10 px-3 rounded-xl glass-input"
              />
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Specialization</span>
              <input
                value={form.specialization}
                onChange={(e) => setForm((p) => ({ ...p, specialization: e.target.value }))}
                placeholder="e.g., Data Science"
                className="w-full h-10 px-3 rounded-xl glass-input"
              />
            </label>
            <label className="space-y-1.5">
              <span className="font-semibold theme-text-soft">Office / Cabin</span>
              <input
                value={form.officeRoom}
                onChange={(e) => setForm((p) => ({ ...p, officeRoom: e.target.value }))}
                placeholder="e.g., Room 208"
                className="w-full h-10 px-3 rounded-xl glass-input"
              />
            </label>
          </div>

          <div className="space-y-2 pt-2 border-t theme-border">
            <span className="font-semibold theme-text block">Delegated Responsibilities</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PERMISSION_FLAGS.map((flag) => (
                <label
                  key={flag.key}
                  className="flex items-start gap-2.5 p-3 rounded-xl theme-sub border theme-border cursor-pointer hover:border-gold/45 transition"
                >
                  <input
                    type="checkbox"
                    checked={form.permissionFlags.includes(flag.key)}
                    onChange={() => toggleFlag(flag.key)}
                    className="w-4 h-4 mt-0.5 accent-[#C7A56A] shrink-0"
                  />
                  <span>
                    <span className="block font-semibold theme-text">{flag.label}</span>
                    <span className="block text-[10.5px] theme-text-muted">{flag.desc}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </GlassModal>

      {/* One-Time Temporary Password Modal */}
      <GlassModal
        open={Boolean(issuedAccount)}
        onClose={() => setIssuedAccount(null)}
        title="Faculty Account Created"
        subtitle="Share this temporary password securely — it is shown only once."
        size="sm"
        footer={
          <GlassButton variant="primary" size="sm" onClick={() => setIssuedAccount(null)}>
            Done
          </GlassButton>
        }
      >
        {issuedAccount && (
          <div className="space-y-3 text-xs">
            <div className="rounded-xl theme-sub border theme-border p-3.5 space-y-1.5">
              <div><span className="theme-text-muted">Name:</span> <strong className="theme-text">{issuedAccount.name}</strong></div>
              <div><span className="theme-text-muted">Login ID:</span> <strong className="font-mono theme-gold">{issuedAccount.employeeId}</strong></div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <span>
                  <span className="theme-text-muted">Temp Password:</span>{' '}
                  <strong className="font-mono text-[#9EE8C6]">{issuedAccount.tempPassword}</strong>
                </span>
                <GlassButton
                  variant="gold"
                  size="sm"
                  icon={<Copy className="w-3.5 h-3.5" />}
                  onClick={() => {
                    void navigator.clipboard.writeText(issuedAccount.tempPassword);
                    pushToast({ title: 'Temporary password copied', variant: 'info' });
                  }}
                >
                  Copy
                </GlassButton>
              </div>
            </div>
            <p className="text-[11px] theme-text-muted">
              The faculty member will be prompted to set a new password on their first login.
            </p>
          </div>
        )}
      </GlassModal>

      {/* Deactivate Confirmation */}
      <GlassModal
        open={Boolean(deactivating)}
        onClose={() => setDeactivating(null)}
        title="Mark Faculty as Relieved?"
        subtitle={deactivating?.fullName}
        size="sm"
        footer={
          <>
            <GlassButton variant="ghost" size="sm" onClick={() => setDeactivating(null)}>
              Cancel
            </GlassButton>
            <GlassButton variant="danger" size="sm" loading={deactivatingBusy} onClick={() => void handleConfirmDeactivate()}>
              Confirm Relieve
            </GlassButton>
          </>
        }
      >
        <p className="text-xs theme-text-soft leading-relaxed">
          This marks <strong>{deactivating?.fullName}</strong> ({deactivating?.employeeId}) as relieved and revokes active access while preserving all historical attendance and teaching records.
        </p>
      </GlassModal>
    </div>
  );
}
