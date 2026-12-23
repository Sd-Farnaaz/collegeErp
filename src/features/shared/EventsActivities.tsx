import { Calendar, MapPin, Users } from 'lucide-react';
import campusHero from '@/assets/campus-hero.jpg';
import computerLab from '@/assets/computer-lab.jpg';
import collabImg from '@/assets/college-collaboration.jpg';
import { Badge, Button, Card, PageHeader } from '@/components/ui';
import { useCurrentUser, useErpStore } from '@/store/useErpStore';
import { formatDate } from '@/utils/format';

const IMAGES = {
  campus: campusHero,
  lab: computerLab,
  collab: collabImg,
};

export function EventsActivities() {
  const user = useCurrentUser();
  const events = useErpStore((s) => s.db.events);
  const toggleReg = useErpStore((s) => s.toggleEventRegistration);
  const pushToast = useErpStore((s) => s.pushToast);

  if (!user) return null;
  const participantId = user.studentId ?? user.id;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Department Services"
        title="Events & Activities"
        subtitle="Workshops, hackathons, alumni talks, and technical seminars hosted by the BCA & BCS department."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {events.map((ev) => {
          const isRegistered = ev.registeredIds.includes(participantId);
          return (
            <Card key={ev.id} padding="none" className="overflow-hidden flex flex-col">
              <div className="h-40 bg-forest overflow-hidden relative">
                <img
                  src={IMAGES[ev.imageKey ?? 'campus']}
                  alt={ev.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3 left-3">
                  <Badge tone="forest">{ev.category}</Badge>
                </div>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold font-heading text-ink leading-snug">
                    {ev.title}
                  </h3>
                  <p className="text-xs text-muted mt-1.5 leading-relaxed">{ev.description}</p>
                  <div className="mt-3 space-y-1 text-xs text-ink/85">
                    <p className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-secondary" />
                      {formatDate(ev.date)} · {ev.time}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-secondary" />
                      {ev.venue}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Users className="h-3.5 w-3.5 text-secondary" />
                      {ev.registeredIds.length} / {ev.seatsTotal} seats registered
                    </p>
                  </div>
                </div>
                <div className="pt-3 border-t border-border flex items-center justify-between gap-2">
                  <span className="text-[11px] text-muted truncate">{ev.organizer}</span>
                  <Button
                    size="sm"
                    variant={isRegistered ? 'outline' : 'primary'}
                    onClick={() => {
                      toggleReg(ev.id, participantId);
                      pushToast({
                        title: isRegistered ? 'Registration cancelled' : 'Registered for event',
                        description: ev.title,
                        variant: isRegistered ? 'info' : 'success',
                      });
                    }}
                  >
                    {isRegistered ? 'Cancel RSVP' : 'Register'}
                  </Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
