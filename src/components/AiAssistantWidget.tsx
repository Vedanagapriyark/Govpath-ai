import {
  AlertCircle,
  ExternalLink,
  Loader2,
  MessageSquare,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { apiRequest } from '../lib/api.ts';
import type { TranslationStrings } from '../lib/i18n.ts';
import type { AuthUser, ChatMessage, LanguageCode } from '../types.ts';

interface AiAssistantWidgetProps {
  user: AuthUser | null;
  language: LanguageCode;
  t: TranslationStrings;
  onSelectExamSlug: (slug: string) => void;
}

const SUGGESTED_QUESTIONS = [
  'Which government examinations can I apply for after completing 12th?',
  'What examinations are available for engineering graduates?',
  'Am I eligible for SSC CGL?',
  'What government jobs are available in Tamil Nadu?',
  'What are the eligibility criteria for UPSC?',
  'Which examinations do not require a written interview?',
  'What documents should I prepare before applying?',
  'What is the difference between SSC CGL and SSC CHSL?',
];

function createConversationId() {
  return `conv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function AiAssistantWidget({
  user,
  language,
  t,
  onSelectExamSlug,
}: AiAssistantWidgetProps) {
  const [open, setOpen] = useState(false);
  const [conversationId, setConversationId] = useState<string>(() => createConversationId());
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open || !user || messages.length > 0) return;

    let cancelled = false;
    setLoadingHistory(true);
    apiRequest<{ messages: ChatMessage[] }>('/api/ai/history')
      .then((res) => {
        if (cancelled) return;
        if (res.messages && res.messages.length > 0) {
          const latestConvId = res.messages[res.messages.length - 1].conversationId;
          const convMessages = res.messages.filter((m) => m.conversationId === latestConvId);
          setConversationId(latestConvId);
          setMessages(convMessages);
        }
      })
      .catch(() => {
        // Non-blocking: start fresh conversation if history load fails
      })
      .finally(() => {
        if (!cancelled) setLoadingHistory(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, user, messages.length]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending, open]);

  const sendMessage = async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || sending) return;

    setError(null);
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      conversationId,
      role: 'user',
      content: clean,
      language,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const res = await apiRequest<{
        reply: string;
        conversationId: string;
        referencedExams?: Array<{
          id: number;
          slug: string;
          shortName: string;
          officialWebsite: string;
        }>;
      }>('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: clean,
          conversationId,
          language,
          history: messages.slice(-10).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      setConversationId(res.conversationId);
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          conversationId: res.conversationId,
          role: 'assistant',
          content: res.reply,
          language,
          referencedExams: res.referencedExams,
        },
      ]);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach GovPath AI assistant right now. Please try again.'
      );
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleNewConversation = () => {
    setConversationId(createConversationId());
    setMessages([]);
    setError(null);
  };

  return (
    <>
      {/* Floating Bottom-Right Trigger Button */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open GovPath AI Assistant"
          className="fixed bottom-5 right-5 z-40 inline-flex cursor-pointer items-center gap-2.5 rounded-full bg-[#D4654A] px-5 py-3.5 text-sm font-semibold text-white shadow-lg transition-transform hover:scale-[1.02] hover:bg-[#BD5238] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4654A] focus-visible:ring-offset-2 dark:bg-[#D4654A] dark:hover:bg-[#E3775C]"
        >
          <MessageSquare className="h-4 w-4" />
          <span>Ask GovPath AI</span>
        </button>
      )}

      {/* Responsive Chat Panel */}
      {open && (
        <aside
          role="dialog"
          aria-label={t.aiAssistantTitle}
          className="fixed bottom-0 right-0 z-50 flex h-[85vh] w-full flex-col overflow-hidden border border-[#F4DDD0] bg-white shadow-2xl sm:bottom-5 sm:right-5 sm:h-[620px] sm:w-[420px] sm:rounded-2xl dark:border-[#362B27] dark:bg-[#1B1614]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 border-b border-[#F4DDD0] bg-[#FEF2EA] px-4 py-3.5 dark:border-[#302622] dark:bg-[#241D1A]">
            <div>
              <h2 className="font-display text-base font-semibold text-[#241C19] dark:text-[#FAF1EC]">
                {t.aiAssistantTitle}
              </h2>
              <p className="text-[11px] text-[#6E5E58] dark:text-[#B8A7A0]">
                {user
                  ? 'Personalized with your saved profile'
                  : 'Grounded in verified Indian exam records'}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleNewConversation}
                title={t.newConversation}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#ECCAC0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#241C19] hover:bg-[#FFF8F4] dark:border-[#3D312C] dark:bg-[#1B1614] dark:text-[#FAF1EC]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{t.newConversation}</span>
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close AI Assistant"
                className="cursor-pointer rounded-lg p-1.5 text-[#6E5E58] hover:bg-[#F7DDD0] hover:text-[#241C19] dark:text-[#B8A7A0] dark:hover:bg-[#362B27] dark:hover:text-[#FAF1EC]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4">
            <div className="rounded-xl border border-[#F4DDD0] bg-[#FFF8F4] p-3.5 text-xs leading-relaxed text-[#4D3F3A] dark:border-[#302622] dark:bg-[#241D1A] dark:text-[#DDD0C9]">
              <p>{t.aiWelcome}</p>
              <p className="mt-2 text-[11px] text-[#83726B] dark:text-[#A4938C]">
                Reminder: Always confirm current-year application deadlines on the official
                government website. Never share passwords, OTPs, or payment details here.
              </p>
            </div>

            {loadingHistory && (
              <div className="flex items-center gap-2 text-xs text-[#6E5E58] dark:text-[#B8A7A0]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Loading your recent conversation...</span>
              </div>
            )}

            {messages.length === 0 && !loadingHistory && (
              <div>
                <p className="text-xs font-semibold text-[#6E5E58] dark:text-[#B8A7A0]">
                  Suggested Questions
                </p>
                <div className="mt-2 flex flex-col gap-1.5">
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void sendMessage(q)}
                      className="cursor-pointer rounded-xl border border-[#F4DDD0] bg-white px-3 py-2 text-left text-xs text-[#241C19] transition-colors hover:border-[#D4654A] hover:bg-[#FFF8F4] dark:border-[#362B27] dark:bg-[#1E1816] dark:text-[#FAF1EC] dark:hover:border-[#F08B71]"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg) => (
              <div
                key={msg.id ?? `${msg.role}_${msg.content.slice(0, 16)}`}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#D4654A] text-white dark:bg-[#D4654A]'
                      : 'border border-[#F4DDD0] bg-[#FFF8F4] text-[#241C19] dark:border-[#362B27] dark:bg-[#241D1A] dark:text-[#FAF1EC]'
                  }`}
                >
                  {msg.content}
                </div>

                {msg.role === 'assistant' &&
                  msg.referencedExams &&
                  msg.referencedExams.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {msg.referencedExams.map((ref) => (
                        <button
                          key={ref.slug}
                          type="button"
                          onClick={() => {
                            onSelectExamSlug(ref.slug);
                            setOpen(false);
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#F4DDD0] bg-white px-2 py-1 text-[11px] font-medium text-[#C85A40] hover:border-[#D4654A] dark:border-[#362B27] dark:bg-[#1E1816] dark:text-[#F08B71]"
                        >
                          <span>{ref.shortName}</span>
                          <ExternalLink className="h-2.5 w-2.5" />
                        </button>
                      ))}
                    </div>
                  )}
              </div>
            ))}

            {sending && (
              <div className="flex items-center gap-2 text-xs text-[#6E5E58] dark:text-[#B8A7A0]">
                <Loader2 className="h-4 w-4 animate-spin text-[#C85A40] dark:text-[#F08B71]" />
                <span>Checking verified examination records...</span>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-[#F4DDD0] bg-[#FFF8F4] p-3 dark:border-[#302622] dark:bg-[#1E1816]"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.aiPlaceholder}
              disabled={sending}
              className="flex-1 rounded-xl border border-[#ECCAC0] bg-white px-3.5 py-2.5 text-xs text-[#241C19] placeholder-[#94837C] focus:border-[#D4654A] focus:outline-none dark:border-[#3D312C] dark:bg-[#161211] dark:text-[#FAF1EC]"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#D4654A] text-white transition-colors hover:bg-[#BD5238] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#D4654A] dark:hover:bg-[#E3775C]"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
