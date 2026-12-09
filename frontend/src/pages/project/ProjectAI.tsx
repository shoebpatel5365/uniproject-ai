import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Sparkles,
  Send,
  BookOpen,
  AlertTriangle,
  Lightbulb,
  RefreshCw,
  Bot,
  User,
  ShieldCheck,
  FileText,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { aiService } from '../../services/aiService';
import { AIChatSource, AIInsight } from '../../types';

interface Message {
  sender: 'user' | 'assistant';
  content: string;
  sources?: AIChatSource[];
  isGrounded?: boolean;
}

const SUGGESTED_PROMPTS = [
  'What tasks are currently overdue or at risk of missing deadlines?',
  'Summarize the latest weekly updates submitted by the team.',
  'Analyze our project health score and recommend action items to improve it.',
  'What architecture decisions are documented in our repository?',
];

export const ProjectAI: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const queryClient = useQueryClient();

  const [inputQuery, setInputQuery] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      sender: 'assistant',
      content:
        'Hello! I am your UniProject Grounded AI Copilot. I analyze your tasks, milestones, documents, weekly reports, and repository artifacts to give grounded answers with citations.',
    },
  ]);
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const [expandedSources, setExpandedSources] = useState<Record<number, boolean>>({});

  // 1. Fetch AI Insights
  const { data: insights = [], isLoading: loadingInsights } = useQuery({
    queryKey: ['project-ai-insights', projectId],
    queryFn: () => aiService.getInsights(projectId!),
    enabled: !!projectId,
  });

  // 2. Refresh Insights Mutation
  const refreshInsightsMutation = useMutation({
    mutationFn: () => aiService.refreshInsights(projectId!),
    onSuccess: (data) => {
      queryClient.setQueryData(['project-ai-insights', projectId], data);
    },
  });

  // 3. Ask Assistant Mutation
  const askMutation = useMutation({
    mutationFn: async (question: string) => {
      if (!projectId) return;
      return aiService.askAssistant(projectId, question, sessionId);
    },
    onSuccess: (res) => {
      if (!res) return;
      if (res.session_id) setSessionId(res.session_id);

      setMessages((prev) => [
        ...prev,
        {
          sender: 'assistant',
          content: res.reply,
          sources: res.sources,
          isGrounded: res.is_grounded,
        },
      ]);
    },
  });

  const handleSend = (questionText?: string) => {
    const textToSend = questionText || inputQuery;
    if (!textToSend.trim() || askMutation.isPending) return;

    setMessages((prev) => [...prev, { sender: 'user', content: textToSend.trim() }]);
    setInputQuery('');
    askMutation.mutate(textToSend.trim());
  };

  const toggleSources = (index: number) => {
    setExpandedSources((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  return (
    <div className="space-y-6">
      {/* AI Assistant Banner */}
      <div className="rounded-2xl border border-brand-500/30 bg-gradient-to-r from-brand-950/60 via-slate-950 to-slate-950 p-6 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-80 h-80 bg-brand-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-brand-500/20 text-brand-300 border border-brand-500/30 font-bold uppercase tracking-wider">
                Grounded RAG Intelligence
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 font-mono">
                <ShieldCheck className="w-3.5 h-3.5" /> Source Verifiable
              </span>
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-brand-400" />
              Automated AI Project Supervisor & Synthesizer
            </h2>
            <p className="text-xs text-slate-300 mt-1 max-w-2xl">
              Inspects your project's milestones, tasks, weekly updates, and uploaded documents using
              deterministic vector grounding. No ungrounded hallucinations.
            </p>
          </div>

          <button
            onClick={() => refreshInsightsMutation.mutate()}
            disabled={refreshInsightsMutation.isPending}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-200 text-xs font-semibold border border-slate-700 transition self-start sm:self-auto"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${refreshInsightsMutation.isPending ? 'animate-spin' : ''}`}
            />
            <span>Refresh Insights</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Interactive RAG Chat */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-800 bg-slate-950 shadow-xl flex flex-col h-[650px] overflow-hidden">
          {/* Chat Messages Log */}
          <div className="flex-1 p-5 overflow-y-auto space-y-4">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex gap-3 max-w-2xl ${
                  m.sender === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                    m.sender === 'user'
                      ? 'bg-brand-600 text-white'
                      : 'bg-slate-800 text-brand-400 border border-brand-500/20'
                  }`}
                >
                  {m.sender === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                <div className="space-y-2">
                  <div
                    className={`p-4 rounded-2xl text-xs leading-relaxed ${
                      m.sender === 'user'
                        ? 'bg-brand-600 text-white rounded-tr-none'
                        : 'bg-slate-900 text-slate-200 border border-slate-800 rounded-tl-none whitespace-pre-wrap'
                    }`}
                  >
                    {m.content}
                  </div>

                  {/* Grounding Source Citations */}
                  {m.sources && m.sources.length > 0 && (
                    <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs">
                      <button
                        onClick={() => toggleSources(idx)}
                        className="flex items-center justify-between w-full text-[11px] font-mono text-slate-400 hover:text-white"
                      >
                        <span className="flex items-center gap-1.5 font-semibold text-brand-400">
                          <BookOpen className="w-3.5 h-3.5" />
                          {m.sources.length} Grounded Sources Cited
                        </span>
                        {expandedSources[idx] ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>

                      {expandedSources[idx] && (
                        <div className="mt-2.5 space-y-2 pt-2 border-t border-slate-800/80">
                          {m.sources.map((src, sIdx) => (
                            <div
                              key={sIdx}
                              className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-[11px]"
                            >
                              <div className="flex items-center justify-between mb-1">
                                <span className="font-semibold text-slate-200 flex items-center gap-1">
                                  <FileText className="w-3 h-3 text-slate-400" />
                                  {src.title}
                                </span>
                                {src.relevance_score !== undefined && (
                                  <span className="text-[10px] font-mono text-emerald-400">
                                    {(src.relevance_score * 100).toFixed(0)}% match
                                  </span>
                                )}
                              </div>
                              <p className="text-slate-400 line-clamp-2 italic font-mono text-[10px]">
                                "{src.snippet}"
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {askMutation.isPending && (
              <div className="flex gap-3 max-w-xl mr-auto">
                <div className="w-8 h-8 rounded-full bg-slate-800 text-brand-400 border border-brand-500/20 flex items-center justify-center flex-shrink-0">
                  <Bot className="w-4 h-4 animate-pulse" />
                </div>
                <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 rounded-tl-none flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-brand-400 animate-ping" />
                  <span className="text-xs text-slate-400 font-mono">
                    Querying vector embeddings & compiling grounded synthesis...
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Quick Prompts */}
          <div className="px-4 py-2 bg-slate-950/80 border-t border-slate-800/60 flex items-center gap-2 overflow-x-auto no-scrollbar">
            <span className="text-[10px] font-mono text-slate-500 uppercase whitespace-nowrap">
              Suggestions:
            </span>
            {SUGGESTED_PROMPTS.map((prompt, pIdx) => (
              <button
                key={pIdx}
                onClick={() => handleSend(prompt)}
                className="px-2.5 py-1 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300 hover:text-white whitespace-nowrap transition"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Prompt Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 bg-slate-900/60 border-t border-slate-800/80 flex items-center gap-2"
          >
            <input
              type="text"
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              placeholder="Ask anything about the project milestones, tasks, documents, or blockers..."
              className="flex-1 rounded-xl border border-slate-800 bg-slate-950 px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-brand-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!inputQuery.trim() || askMutation.isPending}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white text-xs font-semibold shadow-md shadow-brand-500/20 transition"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Ask AI</span>
            </button>
          </form>
        </div>

        {/* Right 1 Col: AI Insights & Automated Health Analysis */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
                <Lightbulb className="w-4 h-4 text-amber-400" />
                Synthesized Project Health Insights
              </h3>
            </div>

            {loadingInsights ? (
              <div className="flex h-36 items-center justify-center">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-brand-500" />
              </div>
            ) : insights.length === 0 ? (
              <div className="p-4 rounded-xl border border-dashed border-slate-800 text-center">
                <p className="text-xs text-slate-400">No automated insights generated yet.</p>
                <button
                  onClick={() => refreshInsightsMutation.mutate()}
                  className="mt-2 text-xs text-brand-400 hover:underline font-medium inline-block"
                >
                  Generate Insights
                </button>
              </div>
            ) : (
              <div className="space-y-3 max-h-[550px] overflow-y-auto pr-1">
                {insights.map((insight: AIInsight) => (
                  <div
                    key={insight.id}
                    className="p-3.5 rounded-xl border border-slate-800/80 bg-slate-900/40 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-brand-500/10 text-brand-400 border border-brand-500/20 font-semibold">
                        {insight.category}
                      </span>
                    </div>

                    <p className="text-xs text-slate-200 leading-relaxed">{insight.summary}</p>

                    {insight.recommendations && insight.recommendations.length > 0 && (
                      <div className="pt-2 border-t border-slate-800/60 space-y-1">
                        <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wide">
                          Action Items:
                        </span>
                        <ul className="space-y-1">
                          {insight.recommendations.map((rec, rIdx) => (
                            <li key={rIdx} className="text-[11px] text-slate-300 flex items-start gap-1.5">
                              <span className="text-brand-400 font-bold">•</span>
                              <span>{rec}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
