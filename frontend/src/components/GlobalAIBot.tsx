import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Bot,
  Send,
  X,
  Trash2,
  Loader2,
} from 'lucide-react';
import { useAuthStore } from '../stores/authStore';
import { aiService } from '../services/aiService';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

// Lightweight, dependency-free Markdown formatter
const FormattedMessage: React.FC<{ content: string }> = ({ content }) => {
  const lines = content.split('\n');

  const formatInline = (text: string): React.ReactNode[] => {
    // Split by code, bold, etc.
    const parts: React.ReactNode[] = [];
    let remaining = text;
    let keyIdx = 0;

    while (remaining.length > 0) {
      // Check for code `...`
      const codeMatch = remaining.match(/^`([^`]+)`/);
      if (codeMatch) {
        parts.push(
          <code
            key={`code-${keyIdx++}`}
            className="bg-slate-950 px-1 py-0.5 rounded text-[11px] font-mono text-purple-300 border border-purple-500/20"
          >
            {codeMatch[1]}
          </code>
        );
        remaining = remaining.slice(codeMatch[0].length);
        continue;
      }

      // Check for bold **...**
      const boldMatch = remaining.match(/^\*\*([^*]+)\*\*/);
      if (boldMatch) {
        parts.push(
          <strong key={`bold-${keyIdx++}`} className="text-white font-semibold">
            {boldMatch[1]}
          </strong>
        );
        remaining = remaining.slice(boldMatch[0].length);
        continue;
      }

      // Check for italic *...*
      const italicMatch = remaining.match(/^\*([^*]+)\*/);
      if (italicMatch) {
        parts.push(
          <em key={`italic-${keyIdx++}`} className="text-slate-300 italic">
            {italicMatch[1]}
          </em>
        );
        remaining = remaining.slice(italicMatch[0].length);
        continue;
      }

      // Plain character
      const nextSpecial = remaining.search(/[`*]/);
      if (nextSpecial === -1) {
        parts.push(remaining);
        break;
      } else if (nextSpecial === 0) {
        parts.push(remaining[0]);
        remaining = remaining.slice(1);
      } else {
        parts.push(remaining.slice(0, nextSpecial));
        remaining = remaining.slice(nextSpecial);
      }
    }

    return parts;
  };

  return (
    <div className="space-y-1.5 leading-relaxed">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1" />;
        }
        if (trimmed.startsWith('### ')) {
          return (
            <h3
              key={idx}
              className="text-xs font-bold text-white pt-1 pb-1 mb-1 border-b border-purple-500/20"
            >
              {formatInline(trimmed.replace('### ', ''))}
            </h3>
          );
        }
        if (trimmed.startsWith('• ') || trimmed.startsWith('- ')) {
          return (
            <div key={idx} className="flex items-start gap-1.5 pl-1.5 text-slate-300">
              <span className="text-purple-400 font-bold">•</span>
              <span className="flex-1">{formatInline(trimmed.replace(/^[•-]\s*/, ''))}</span>
            </div>
          );
        }
        if (/^\d+\.\s/.test(trimmed)) {
          const numMatch = trimmed.match(/^(\d+)\.\s*(.*)$/);
          return (
            <div key={idx} className="flex items-start gap-1.5 pl-1.5 text-slate-200">
              <span className="text-purple-300 font-mono text-[11px] font-semibold">{numMatch?.[1]}.</span>
              <span className="flex-1">{formatInline(numMatch?.[2] || '')}</span>
            </div>
          );
        }
        return <p key={idx}>{formatInline(line)}</p>;
      })}
    </div>
  );
};

export const GlobalAIBot: React.FC = () => {
  const { user, role, isAuthenticated } = useAuthStore();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [suggestedActions, setSuggestedActions] = useState<{ label: string; query: string }[]>([]);

  const defaultGreeting =
    role === 'TEACHER'
      ? `Hello **Prof. ${user?.full_name || 'Faculty Guide'}**! 👋 I am your **MGM University AI Copilot**.\n\nI monitor your capstone groups, proposals, and student progress in real time. Try asking:\n• *"Which group is in which status?"*\n• *"Which groups have overdue tasks or low health?"*\n• *"Show me proposals in the faculty pool"*`
      : `Hello **${user?.full_name || 'Student'}**! 👋 I am your **MGM University AI Copilot**.\n\nI have live access to your capstone project workspace and supervisor assignments. Try asking:\n• *"Who is my assigned faculty supervisor?"*\n• *"What are my upcoming milestones and tasks?"*\n• *"What is our team health score and how do we improve it?"*`;

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: defaultGreeting,
      timestamp: new Date(),
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen, loading]);

  useEffect(() => {
    if (role === 'TEACHER') {
      setSuggestedActions([
        { label: '📊 Which group is in which status?', query: 'Which group is in which status?' },
        { label: '⚠️ Check overdue tasks & health', query: 'Which groups have low health or overdue tasks?' },
        { label: '📋 Available Proposals Pool', query: 'Show me proposals waiting in the faculty pool' },
      ]);
    } else {
      setSuggestedActions([
        { label: '👨‍🏫 Who is my supervisor?', query: 'Who is my assigned faculty supervisor?' },
        { label: '🎯 Upcoming Milestones', query: 'What are my upcoming project milestones and tasks?' },
        { label: '📈 Check Project Health', query: 'What is our team health score and how can we improve it?' },
      ]);
    }
  }, [role]);

  if (!isAuthenticated) return null;

  const handleSend = async (textToSend?: string) => {
    const query = (textToSend || input).trim();
    if (!query || loading) return;

    const userMsg: ChatMessage = {
      id: String(Date.now()),
      role: 'user',
      content: query,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const history = messages
        .filter((m) => m.id !== 'welcome')
        .slice(-6)
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await aiService.askGlobalCopilot(query, history);

      const botMsg: ChatMessage = {
        id: String(Date.now() + 1),
        role: 'assistant',
        content: res.reply,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, botMsg]);
      if (res.suggested_actions && res.suggested_actions.length > 0) {
        setSuggestedActions(res.suggested_actions);
      }
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: String(Date.now() + 1),
        role: 'assistant',
        content:
          '⚠️ Sorry, I could not query the ERP assistant right now. Please verify your connection and try again.',
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content: defaultGreeting,
        timestamp: new Date(),
      },
    ]);
  };

  return (
    <>
      {/* ────────────────────────────────────────────────────────── */}
      {/* Floating Action Button (FAB)                              */}
      {/* ────────────────────────────────────────────────────────── */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 z-50 group flex items-center gap-2.5 px-4 py-3 rounded-full bg-gradient-to-r from-purple-600 via-indigo-600 to-brand-600 text-white shadow-2xl shadow-purple-600/40 hover:shadow-purple-600/60 hover:scale-105 active:scale-95 transition-all duration-200 border border-white/20 backdrop-blur-md"
          title="Open MGMU AI Academic Copilot"
        >
          <div className="relative">
            <Sparkles className="w-5 h-5 text-amber-300 animate-pulse" />
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full ring-2 ring-slate-900 animate-ping" />
          </div>
          <span className="text-xs font-bold tracking-wide">
            {role === 'TEACHER' ? 'Faculty AI Copilot' : 'Student AI Copilot'}
          </span>
          <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded-full font-mono text-purple-100 hidden sm:inline">
            LIVE ERP
          </span>
        </button>
      )}

      {/* ────────────────────────────────────────────────────────── */}
      {/* Floating Chat Modal / Drawer                               */}
      {/* ────────────────────────────────────────────────────────── */}
      {isOpen && (
        <div className="fixed bottom-6 right-6 z-50 w-[92vw] sm:w-[440px] h-[600px] max-h-[85vh] flex flex-col bg-slate-950/95 border border-purple-500/30 rounded-2xl shadow-2xl shadow-purple-950/60 backdrop-blur-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-6 duration-200">
          {/* Header */}
          <div className="p-4 bg-gradient-to-r from-slate-900 via-purple-950/60 to-slate-900 border-b border-purple-500/20 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-tr from-purple-600 to-indigo-600 rounded-xl text-white shadow-md shadow-purple-500/30 ring-1 ring-white/20">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs font-bold text-white tracking-tight font-sans">
                    MGMU Academic AI Copilot
                  </h3>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                </div>
                <p className="text-[10px] text-purple-300/80 font-mono">
                  {role === 'TEACHER' ? 'Faculty Supervisor Intelligence' : 'Student Project Assistant'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={handleClear}
                className="p-1.5 text-slate-400 hover:text-slate-200 hover:bg-slate-800 rounded-lg transition"
                title="Reset conversation"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition"
                title="Close AI Assistant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Container */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 text-xs leading-relaxed scrollbar-thin scrollbar-thumb-slate-800">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex gap-2.5 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {m.role === 'assistant' && (
                  <div className="w-6 h-6 rounded-lg bg-purple-600/30 border border-purple-500/40 flex items-center justify-center text-purple-300 flex-shrink-0 mt-0.5">
                    <Sparkles className="w-3.5 h-3.5" />
                  </div>
                )}
                <div
                  className={`max-w-[85%] rounded-2xl p-3.5 text-xs ${
                    m.role === 'user'
                      ? 'bg-gradient-to-r from-brand-600 to-indigo-600 text-white shadow-md'
                      : 'bg-slate-900/90 text-slate-200 border border-slate-800 shadow-sm'
                  }`}
                >
                  <FormattedMessage content={m.content} />
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex gap-2.5 justify-start items-center text-xs text-purple-300 bg-slate-900/60 p-3 rounded-xl border border-purple-500/20 w-fit">
                <Loader2 className="w-4 h-4 animate-spin text-purple-400" />
                <span className="font-mono text-[11px]">Querying MGMU ERP database & analyzing...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggestion Chips */}
          <div className="px-3 py-2 bg-slate-900/50 border-t border-slate-800/60 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {suggestedActions.map((act, i) => (
              <button
                key={i}
                onClick={() => handleSend(act.query)}
                disabled={loading}
                className="flex-shrink-0 text-[11px] px-2.5 py-1 rounded-full bg-slate-800 hover:bg-purple-900/40 text-slate-300 hover:text-purple-200 border border-slate-700 hover:border-purple-500/40 transition disabled:opacity-50"
              >
                {act.label}
              </button>
            ))}
          </div>

          {/* Input Box */}
          <div className="p-3 bg-slate-950 border-t border-slate-800/80">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  role === 'TEACHER'
                    ? "Ask: Which group is in which status?..."
                    : "Ask: Who is my supervisor? / Upcoming tasks?..."
                }
                disabled={loading}
                className="flex-1 bg-slate-900 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-purple-500 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!input.trim() || loading}
                className="p-2.5 bg-gradient-to-r from-purple-600 to-brand-600 hover:from-purple-500 hover:to-brand-500 text-white rounded-xl shadow-md transition disabled:opacity-40 disabled:hover:scale-100 active:scale-95 flex-shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
