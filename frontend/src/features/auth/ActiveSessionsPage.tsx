import { useEffect } from 'react';
import { KeyRound, Laptop, LogOut, ShieldCheck, Smartphone, Trash2 } from 'lucide-react';
import { endpoints } from '@/services/endpoints';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import { GlassButton, GlassCard, KpiTile, SectionHeader, StatusPill } from '@/components/glass';

export function ActiveSessionsPage() {
  const { user, sessions, revokeDeviceSession, revokeAllOtherSessions } = useAuthStore();
  const pushToast = useToastStore((s) => s.pushToast);

  useEffect(() => {
    if (!endpoints.isApiMode()) return;
    void endpoints.auth
      .listSessions()
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : [];
        useAuthStore.setState({
          sessions: list.map((s: Record<string, unknown>, idx: number) => ({
            id: String(s.id),
            deviceLabel: String(s.deviceLabel ?? 'Web Browser'),
            browser: String(s.browser ?? 'Browser Session'),
            ipAddress: String(s.ipAddress ?? '—'),
            lastActiveAt: String(s.lastActiveAt ?? s.createdAt ?? new Date().toISOString()),
            isCurrent: Boolean(s.isCurrent ?? idx === 0),
          })),
        });
      })
      .catch(() => undefined);
  }, []);

  if (!user) return null;

  const otherCount = sessions.filter((s) => !s.isCurrent).length;

  return (
    <div className="space-y-5">
      <SectionHeader
        eyebrow="Account Security & Sessions"
        title="Active Device Sessions & Auth Status"
        subtitle="Inspect signed-in devices, permission flags, and JWT token rotation settings."
        actions={
          otherCount > 0 ? (
            <GlassButton
              variant="danger"
              size="sm"
              icon={<LogOut className="w-3.5 h-3.5" />}
              onClick={() => {
                revokeAllOtherSessions();
                pushToast({
                  title: 'Other Devices Signed Out',
                  description: `Revoked ${otherCount} refresh token(s).`,
                  variant: 'success',
                });
              }}
            >
              Sign Out Other Devices ({otherCount})
            </GlassButton>
          ) : undefined
        }
      />

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiTile
          value={sessions.length}
          label="Active Device Sessions"
          hint="Rotated refresh tokens"
          icon={<Laptop className="w-4 h-4" />}
        />
        <KpiTile
          value="15m"
          label="Session Timeout"
          hint="Auto-renewed while active"
          icon={<KeyRound className="w-4 h-4" />}
          variant="gold"
        />
        <KpiTile
          value={user.role.toUpperCase()}
          label="Authenticated Role"
          hint={user.loginId}
          icon={<ShieldCheck className="w-4 h-4" />}
        />
        <KpiTile
          value={user.permissionFlags.length}
          label="Delegated Flags"
          hint={user.permissionFlags.length ? user.permissionFlags.join(', ') : 'Standard role scope'}
          icon={<ShieldCheck className="w-4 h-4" />}
        />
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        <GlassCard className="lg:col-span-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-ivory">Signed-In Devices</h2>
            <StatusPill tone="green">Zero-IDOR Active</StatusPill>
          </div>
          <div className="space-y-3">
            {sessions.map((sess) => {
              const isMobile = /phone|android|ipad|ios/i.test(sess.deviceLabel);
              return (
                <div
                  key={sess.id}
                  className="rounded-xl bg-black/25 border border-gold/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-burgundy/55 border border-gold/35 flex items-center justify-center text-gold-bright shrink-0">
                      {isMobile ? <Smartphone className="w-5 h-5" /> : <Laptop className="w-5 h-5" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-ivory">{sess.deviceLabel}</span>
                        {sess.isCurrent && <StatusPill tone="green">Current Device</StatusPill>}
                      </div>
                      <div className="text-xs text-ivory-muted mt-0.5">
                        {sess.browser} · IP <span className="font-mono text-ivory-soft">{sess.ipAddress}</span> · Last active{' '}
                        {new Date(sess.lastActiveAt).toLocaleString()}
                      </div>
                    </div>
                  </div>
                  {!sess.isCurrent && (
                    <GlassButton
                      variant="ghost"
                      size="sm"
                      icon={<Trash2 className="w-3.5 h-3.5 text-[#FCA5A5]" />}
                      onClick={() => {
                        revokeDeviceSession(sess.id);
                        pushToast({
                          title: 'Device Session Revoked',
                          description: `${sess.deviceLabel} has been signed out.`,
                          variant: 'info',
                        });
                      }}
                    >
                      Revoke
                    </GlassButton>
                  )}
                </div>
              );
            })}
          </div>
        </GlassCard>

        <GlassCard className="lg:col-span-4 space-y-4">
          <h2 className="text-base font-semibold text-ivory">Resolved Identity Claims</h2>
          <div className="space-y-2.5 text-xs">
            {[
              ['Full Name', user.name],
              ['Login ID', user.loginId],
              ['Email', user.email],
              ['Designation', user.designation],
              ['Programme', user.programme ? `${user.programme} · ${user.year} Sem ${user.semester} (${user.batch})` : 'Department-wide / Faculty'],
              ['Department', user.department],
            ].map(([k, v]) => (
              <div key={k} className="pb-2 border-b border-gold/12">
                <div className="text-[10.5px] uppercase tracking-wider text-ivory-muted">{k}</div>
                <div className="text-ivory font-medium mt-0.5 break-words">{v}</div>
              </div>
            ))}
          </div>
          {user.permissionFlags.length > 0 && (
            <div>
              <div className="text-[10.5px] uppercase tracking-wider text-gold mb-2">Permission Flags</div>
              <div className="flex flex-wrap gap-1.5">
                {user.permissionFlags.map((flag) => (
                  <StatusPill key={flag} tone="gold">{flag}</StatusPill>
                ))}
              </div>
            </div>
          )}
        </GlassCard>
      </div>
    </div>
  );
}
