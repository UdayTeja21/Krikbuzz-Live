import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Send, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useChat } from '../../hooks/useChat';
import { formatTimeAgo } from '../../utils/formatters';

export function FanChatPanel({ matchId }: { matchId: string }) {
  const { isAuthenticated } = useAuth();
  const { messages, sendMessage, isSending } = useChat(matchId);
  const [text, setText] = useState('');
  const [modError, setModError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() || isSending) return;
    setModError(null);
    try {
      await sendMessage(text.trim());
      setText('');
    } catch (err: any) {
      setModError(err?.message || 'Message rejected');
    }
  };

  return (
    <div className="surface-card rounded-xl flex flex-col h-[460px]">
      <div className="px-4 py-3 border-b border-[var(--border-neutral)] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-[var(--brand-green)]" />
          <h3 className="font-semibold text-sm">Fan Chat</h3>
        </div>
        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--text-secondary)]">
          <ShieldCheck className="h-3.5 w-3.5 text-[var(--brand-green)]" />
          AI Moderated
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <div className="h-full flex items-center justify-center text-xs text-[var(--text-secondary)] text-center">
            No messages yet. Start the cricket conversation!
          </div>
        ) : (
          messages.map((m) => (
            <div key={m.id} className="flex items-start gap-2.5">
              <span
                className="h-7 w-7 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                style={{ backgroundColor: m.avatar_color || '#14532D' }}
              >
                {m.user_name.charAt(0).toUpperCase()}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="text-xs font-semibold truncate">{m.user_name}</span>
                  <span className="text-[10px] text-[var(--text-secondary)]">
                    {formatTimeAgo(m.created_at)}
                  </span>
                </div>
                <p className="text-sm break-words">{m.message}</p>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="p-3 border-t border-[var(--border-neutral)] space-y-2">
        {modError && (
          <div className="text-xs text-red-600 dark:text-red-400 font-medium px-1">
            {modError}
          </div>
        )}
        {isAuthenticated ? (
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Share your thoughts (max 5 msgs / 10s)..."
              maxLength={500}
              className="flex-1 px-3 py-2 text-sm rounded-lg border border-[var(--border-neutral)] bg-[var(--bg-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-green)]"
            />
            <button
              type="submit"
              disabled={isSending || !text.trim()}
              aria-label="Send message"
              className="p-2 rounded-lg bg-[var(--brand-green)] text-white hover:bg-[var(--brand-green-hover)] disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        ) : (
          <div className="text-center">
            <Link
              to="/login"
              className="text-xs font-semibold text-[var(--brand-green)] hover:underline"
            >
              Sign in to join the live fan chat
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
