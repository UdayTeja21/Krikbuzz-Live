import { FormEvent, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Sparkles } from 'lucide-react';
import { aiService } from '../../services/aiService';

interface QAPair {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

const SUGGESTED_QUESTIONS = [
  'Who is the top scorer?',
  'What is the current score?',
  'What is the current run rate?',
  'Who has taken the most wickets?',
  'Which batter is currently on strike?',
  'How many overs remain?',
];

export function AskMatchPanel({ matchId }: { matchId: string }) {
  const [question, setQuestion] = useState('');
  const [history, setHistory] = useState<QAPair[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Ask me anything about this match — scores, top scorers, run rates, wickets, or recent overs. All answers are strictly grounded in live match data.',
    },
  ]);
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    setHistory([
      {
        id: `welcome-${matchId}`,
        role: 'assistant',
        text: `Ask me anything about match "${matchId}" — scores, top scorers, run rates, wickets, or recent overs. All answers are strictly grounded in live match data.`,
      },
    ]);
    setQuestion('');
  }, [matchId]);

  const submitQuestion = async (qText: string) => {
    const trimmed = qText.trim();
    if (!trimmed || loading) return;
    setQuestion('');
    setHistory((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text: trimmed }]);
    setLoading(true);
    try {
      const res = await aiService.askMatch(matchId, trimmed);
      setHistory((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: 'assistant', text: res.answer },
      ]);
    } catch (err: any) {
      setHistory((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: err?.message || 'Unable to query match data right now.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitQuestion(question);
  };

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

  const toggleVoice = () => {
    if (!speechSupported) return;
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const rec = new SpeechRec();
    rec.lang = 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) {
        submitQuestion(transcript);
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  return (
    <div className="surface-card rounded-xl flex flex-col h-[520px]">
      <div className="px-4 py-3 border-b border-[var(--border-neutral)] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-[var(--brand-green)] flex items-center justify-center text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-semibold text-sm">Ask the Match</h3>
            <p className="text-[11px] text-[var(--text-secondary)]">Database-grounded AI analyst</p>
          </div>
        </div>
      </div>

      {/* Suggested Questions */}
      <div className="px-4 py-2.5 border-b border-[var(--border-neutral)] flex items-center gap-1.5 overflow-x-auto">
        {SUGGESTED_QUESTIONS.map((sq) => (
          <button
            key={sq}
            type="button"
            onClick={() => submitQuestion(sq)}
            className="text-xs px-2.5 py-1 rounded-full border border-[var(--border-neutral)] bg-[var(--bg-primary)] hover:border-[var(--brand-green)] whitespace-nowrap transition-colors"
          >
            {sq}
          </button>
        ))}
      </div>

      {/* Conversation */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {history.map((item) => (
          <div
            key={item.id}
            className={`flex ${item.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                item.role === 'user'
                  ? 'bg-[var(--brand-green)] text-white'
                  : 'bg-[var(--bg-primary)] border border-[var(--border-neutral)]'
              }`}
            >
              {item.text}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="bg-[var(--bg-primary)] border border-[var(--border-neutral)] rounded-xl px-3.5 py-2.5 text-xs text-[var(--text-secondary)] animate-pulse">
              Checking live match database...
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="p-3 border-t border-[var(--border-neutral)] flex items-center gap-2"
      >
        {speechSupported && (
          <button
            type="button"
            onClick={toggleVoice}
            aria-label={listening ? 'Stop voice input' : 'Start voice input'}
            title={listening ? 'Listening... click to stop' : 'Ask with voice'}
            className={`p-2 rounded-lg border transition-colors ${
              listening
                ? 'border-red-500 bg-red-500/10 text-red-600 animate-pulse'
                : 'border-[var(--border-neutral)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>
        )}
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about score, top scorer, run rate, wickets..."
          className="flex-1 px-3 py-2 text-sm rounded-lg border border-[var(--border-neutral)] bg-[var(--bg-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-green)]"
        />
        <button
          type="submit"
          disabled={loading || !question.trim()}
          aria-label="Ask question"
          className="p-2 rounded-lg bg-[var(--brand-green)] text-white hover:bg-[var(--brand-green-hover)] disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
