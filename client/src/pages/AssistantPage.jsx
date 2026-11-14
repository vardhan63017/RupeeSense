import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, Sparkles, Info, AlertCircle, Loader2, Cpu } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import PrimaryButton from '../components/ui/PrimaryButton';
import { api, ApiRequestError } from '../lib/api';

export default function AssistantPage() {
  const [messages, setMessages] = useState([
    {
      id: 'msg_welcome',
      sender: 'assistant',
      engineNote: null,
      text: "Hello! I am your RupeeSense Money Assistant. Ask me anything about your balance, daily allowance, or spending — every answer is calculated directly from your saved records, never guessed.",
      time: 'Just now',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const scrollRef = useRef(null);

  const suggestedQuestions = [
    'What is my current balance?',
    'How much did I spend today?',
    'How much did I spend on transport this month?',
    'What is my remaining daily allowance?',
    'Did I exceed my budget today?',
    'Which category has the highest spending?',
  ];

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, sending]);

  const handleSend = async (textToSend) => {
    const query = (textToSend || input).trim();
    if (!query || sending) return;

    const userMsg = {
      id: `msg_user_${Date.now()}`,
      sender: 'user',
      text: query,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);
    setError('');

    try {
      const history = messages.slice(-8).map((m) => ({ role: m.sender === 'user' ? 'user' : 'assistant', content: m.text }));
      const data = await api.post('/ai/chat', { message: query, history });
      setMessages((prev) => [
        ...prev,
        {
          id: `msg_ai_${Date.now()}`,
          sender: 'assistant',
          text: data.reply,
          engine: data.engine,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      if (data.notice) {
        setError(data.notice);
      }
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'The assistant could not respond right now.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <PageHeader
        title="AI Money Assistant"
        subtitle="Financial answers grounded in your verified records — deterministic tools, zero hallucinated numbers"
      />

      {error && (
        <div className="p-3.5 rounded-xl bg-amber-400/10 border border-amber-500/30 text-amber-800 text-xs flex items-start gap-2.5">
          <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="leading-relaxed">{error}</div>
        </div>
      )}

      {/* Chat Container */}
      <div className="bg-surface rounded-card border border-slate-200 shadow-subtle flex flex-col h-[560px] overflow-hidden">
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex items-start gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.sender === 'assistant' && (
                <div className="w-8 h-8 rounded-xl bg-[#6A00F4] text-white flex items-center justify-center shrink-0 shadow-xs">
                  <Bot className="w-4 h-4" />
                </div>
              )}
              <div
                className={`max-w-lg rounded-2xl p-4 text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                  msg.sender === 'user'
                    ? 'bg-[#6A00F4] text-white rounded-tr-none'
                    : 'bg-slate-50 border border-slate-200 text-slate-800 rounded-tl-none'
                }`}
              >
                {msg.engine && (
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded mb-2 ${
                      msg.engine === 'llm' ? 'bg-violet-500/15 text-violet-700' : 'bg-violet-500/15 text-violet-700'
                    }`}
                  >
                    <Cpu className="w-3 h-3" />
                    {msg.engine === 'llm' ? 'LLM answer (verified data)' : 'Verified backend calculation'}
                  </span>
                )}
                <p>{msg.text}</p>
                <span className={`block text-[10px] mt-2 ${msg.sender === 'user' ? 'text-violet-200' : 'text-slate-500'}`}>{msg.time}</span>
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex items-start gap-3 justify-start">
              <div className="w-8 h-8 rounded-xl bg-[#6A00F4] text-white flex items-center justify-center shrink-0 shadow-xs">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-2xl rounded-tl-none p-4 flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Checking your records…</span>
              </div>
            </div>
          )}
        </div>

        {/* Suggested Chips Area */}
        <div className="px-5 py-3 border-t border-slate-200/70 bg-slate-50">
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 text-[#6A00F4]" />
            <span>Suggested Questions</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {suggestedQuestions.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleSend(q)}
                disabled={sending}
                className="text-xs px-3 py-1.5 rounded-lg bg-surface hover:bg-violet-500/10 hover:border-violet-500/50 text-slate-700 border border-slate-200 shadow-subtle transition-all text-left disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Input Bar */}
        <div className="p-4 border-t border-slate-200 bg-surface">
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
              placeholder="Ask about your balance, spending, categories or daily allowance…"
              maxLength={500}
              className="flex-1 text-xs sm:text-sm px-4 py-2.5 rounded-xl border border-slate-200 focus:border-violet-500 focus:ring-2 focus:ring-[#6A00F4]/20 text-slate-900 outline-none"
            />
            <PrimaryButton type="submit" icon={Send} size="md" disabled={!input.trim() || sending}>
              Ask
            </PrimaryButton>
          </form>
          {error && (
            <p className="text-[10px] text-slate-500 mt-2 flex items-center gap-1">
              <AlertCircle className="w-3 h-3" /> Errors are surfaced above; none of your financial data leaves the backend except answers.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
