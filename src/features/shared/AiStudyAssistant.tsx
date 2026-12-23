import { useState } from 'react';
import { Sparkles, Send, Info } from 'lucide-react';
import { Badge, Button, Card, Input, PageHeader } from '@/components/ui';

interface ChatMessage {
  id: string;
  role: 'assistant' | 'user';
  text: string;
}

const PRESET_PROMPTS = [
  'How can I recover my BCA-502 attendance above 75%?',
  'Summarize Agile Scrum ceremonies for exam revision.',
  'Suggest a folder structure for a React + ASP.NET Core project.',
  'Explain OWASP Top 10 Broken Access Control simply.',
];

function getDemoReply(prompt: string): string {
  const lower = prompt.toLowerCase();
  if (lower.includes('attendance') || lower.includes('75') || lower.includes('recover')) {
    return 'Demo Study Tip: If BCA-502 is at 66.7% (8/12 lectures), attending the next 4 consecutive lectures raises it to 12/16 = 75.0%. You can verify this live in the Attendance → Recovery Calculator screen.';
  }
  if (lower.includes('scrum') || lower.includes('agile')) {
    return 'Scrum Revision Summary:\n1. Sprint Planning — team selects backlog items.\n2. Daily Standup — 15-min sync on progress and blockers.\n3. Sprint Review — demo working increment to stakeholders.\n4. Sprint Retrospective — reflect on team process improvements.';
  }
  if (lower.includes('folder') || lower.includes('asp.net') || lower.includes('react')) {
    return 'Recommended Separation:\n• Frontend (React/TS): components/, features/, services/, store/, types/.\n• Backend (ASP.NET Core Web API): Controllers/, Services/, Models/, Data/ (EF Core), DTOs/.\nKeep HTTP calls isolated in services/ so mock APIs swap cleanly.';
  }
  if (lower.includes('owasp') || lower.includes('access control') || lower.includes('security')) {
    return 'Broken Access Control happens when a system trusts the client to hide buttons or routes instead of verifying permissions on the server. In production, always enforce role policies on every ASP.NET Core endpoint using JWT claims.';
  }
  return 'This is a predefined preview response from the MACA ERP demo assistant. No external AI API is called. Try one of the suggested prompts above covering attendance recovery, Agile Scrum, React/ASP.NET architecture, or OWASP security.';
}

export function AiStudyAssistant() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'm1',
      role: 'assistant',
      text: 'Welcome to the AI Study Assistant preview. Ask a question about your TY BCA coursework or pick a sample prompt below. (All answers are predefined locally — no live AI API is connected.)',
    },
  ]);
  const [input, setInput] = useState('');

  const sendMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setMessages((prev) => [
      ...prev,
      { id: `u_${Date.now()}`, role: 'user', text: trimmed },
      { id: `a_${Date.now() + 1}`, role: 'assistant', text: getDemoReply(trimmed) },
    ]);
    setInput('');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Digital Learning"
        title="AI Study Assistant"
        subtitle="Preview of a guided academic helpdesk using predefined sample responses only."
        actions={<Badge tone="gold">Demo Preview · No Live API</Badge>}
      />

      <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-sage-soft/70 border border-sage text-xs text-forest">
        <Info className="h-4 w-4 text-secondary shrink-0 mt-0.5" />
        <span>
          <strong>Prototype Notice:</strong> This screen demonstrates potential UX for a future departmental study assistant using static local responses. No external AI service or paid API key is integrated.
        </span>
      </div>

      <Card className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {PRESET_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => sendMessage(prompt)}
              className="text-left text-xs px-3 py-1.5 rounded-full border border-border bg-ivory hover:bg-sage-soft hover:border-secondary/40 text-ink transition-colors cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>

        <div className="min-h-[280px] max-h-[420px] overflow-y-auto space-y-3 p-4 rounded-xl bg-ivory/70 border border-border">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[82%] rounded-xl px-4 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                  m.role === 'user'
                    ? 'bg-forest text-white'
                    : 'bg-surface border border-border text-ink'
                }`}
              >
                {m.role === 'assistant' && (
                  <p className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-secondary mb-1">
                    <Sparkles className="h-3 w-3" /> Sample Assistant
                  </p>
                )}
                <p>{m.text}</p>
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="flex gap-2"
        >
          <Input
            placeholder="Ask a sample coursework question…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="flex-1"
          />
          <Button type="submit" leftIcon={<Send className="h-4 w-4" />}>
            Send
          </Button>
        </form>
      </Card>
    </div>
  );
}
