import { useState } from 'react';
import { Plus, MapPin, Calendar } from 'lucide-react';
import { Badge, Button, Card, Input, Modal, PageHeader, Select, Textarea } from '@/components/ui';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { useCurrentUser, useErpStore } from '@/store/useErpStore';
import { formatDate, todayIso } from '@/utils/format';

export function LostFound() {
  const user = useCurrentUser();
  const items = useErpStore((s) => s.db.lostFound);
  const postLostFound = useErpStore((s) => s.postLostFound);
  const updateStatus = useErpStore((s) => s.updateLostFoundStatus);
  const pushToast = useErpStore((s) => s.pushToast);

  const [filter, setFilter] = useState<'All' | 'Lost' | 'Found'>('All');
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<'Lost' | 'Found'>('Lost');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [contactDetail, setContactDetail] = useState(user?.email ?? '');

  if (!user) return null;

  const visible = items.filter((i) => filter === 'All' || i.type === filter);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !location.trim()) return;
    postLostFound({
      type,
      title: title.trim(),
      location: location.trim(),
      date: todayIso(),
      description: description.trim(),
      contactName: user.name,
      contactDetail: contactDetail.trim() || user.email,
      postedBy: user.studentId ?? user.id,
    });
    setOpen(false);
    setTitle('');
    setLocation('');
    setDescription('');
    pushToast({ title: `${type} item posted`, variant: 'success' });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Department Services"
        title="Lost & Found"
        subtitle="Report misplaced notebooks, drives, calculators, or ID cards found inside the CS wing."
        actions={
          <div className="flex gap-2">
            <Select
              aria-label="Filter items"
              value={filter}
              onChange={(e) => setFilter(e.target.value as typeof filter)}
              className="w-32"
            >
              <option value="All">All</option>
              <option value="Lost">Lost</option>
              <option value="Found">Found</option>
            </Select>
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setOpen(true)}>
              Post Item
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visible.map((item) => (
          <Card key={item.id} className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <Badge tone={item.type === 'Lost' ? 'danger' : 'success'}>{item.type}</Badge>
              <StatusBadge status={item.status} />
            </div>
            <div>
              <h3 className="text-base font-semibold font-heading text-ink">{item.title}</h3>
              <p className="text-xs text-muted mt-1 leading-relaxed">{item.description}</p>
            </div>
            <div className="text-xs text-ink/85 space-y-1">
              <p className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-secondary" /> {item.location}
              </p>
              <p className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-secondary" /> Reported {formatDate(item.date)}
              </p>
            </div>
            <div className="pt-3 border-t border-border flex items-center justify-between text-xs gap-2">
              <span className="text-muted truncate">
                {item.contactName} · {item.contactDetail}
              </span>
              {item.status === 'Open' && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    updateStatus(item.id, item.type === 'Lost' ? 'Returned' : 'Claimed');
                    pushToast({ title: 'Item status updated', variant: 'info' });
                  }}
                >
                  Mark {item.type === 'Lost' ? 'Returned' : 'Claimed'}
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Post Lost or Found Item"
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="lf-form">
              Submit Post
            </Button>
          </>
        }
      >
        <form id="lf-form" onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select label="Type" value={type} onChange={(e) => setType(e.target.value as 'Lost' | 'Found')}>
              <option value="Lost">Lost</option>
              <option value="Found">Found</option>
            </Select>
            <Input label="Item Name" required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <Input label="Location" required placeholder="e.g., Lab 204, Row 3" value={location} onChange={(e) => setLocation(e.target.value)} />
          <Input label="Contact Detail" required value={contactDetail} onChange={(e) => setContactDetail(e.target.value)} />
          <Textarea label="Description" required value={description} onChange={(e) => setDescription(e.target.value)} />
        </form>
      </Modal>
    </div>
  );
}
