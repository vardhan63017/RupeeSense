import React, { useState } from 'react';
import {
  Bot,
  Send,
  Sparkles,
  Info,
  CornerDownLeft,
  AlertCircle,
  HelpCircle,
  Clock,
} from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import PrimaryButton from '../components/ui/PrimaryButton';

export default function AssistantPage() {
  const [messages, setMessages] = useState([
    {
      id: 'msg_welcome',
      sender: 'assistant',
      text: "Hello! I am your RupeeSense AI Assistant. Once connected in Stage 6, I will query your deterministic financial records to answer questions about spending patterns, monthly comparisons, and simulate 'what-if' budget adjustments.",
      isFixture: true,
      time: 'Just now',
    },
  ]);
  const [input, setInput] = useState('');

  const suggestedQuestions = [
    'How much did I spend on transport this month?',
    'Compare food spending with last month.',
    'Which category accounts for most of my expenses?',
    'What if I reduce snacks spending by ₹10 per working day?',
  ];

  const handleSend = (textToSend) => {
    const query = textToSend || input;
    if (!query.trim()) return;

    const userMsg = {
      id: `msg_user_${Date.now()}`,
      sender: 'user',
      text: query.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    // Realistic Stage 1 preview response explaining grounded tool call in Stage 6
    const aiReply = {
      id: `msg_ai_${Date.now()}`,
      sender: 'assistant',
      text: `[Stage 1 Preview]: You asked: "${query.trim()}". In Stage 6, this question will execute backend arithmetic tools against your user-scoped MongoDB records (e.g. getCategoryTotal, comparePeriods) to provide grounded financial explanations without hallucinations.`,
      isFixture: true,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg, aiReply]);
    setInput('');
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <PageHeader
        title="AI Money Assistant"
        subtitle="Conversational financial analysis grounded in your verified records"
        badge="Stage 1 Preview"
      />

      {/* State Banner */}
      <div className="p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200/80 text-emerald-950 text-xs flex items-start gap-2.5">
        <Info className="w-4 h-4 text-[#0F5132] shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong>Deterministic AI Grounding:</strong> RupeeSense AI will never guess or hallucinate financial numbers. In Stage 6, it will invoke backend arithmetic tools over your authenticated transactions. No real AI provider key is required for this Stage 1 UI foundation.
        </div>
      </div>

      {/* Chat Container */}
      <div className="bg-white rounded-card border border-slate-200/90 shadow-subtle flex flex-col h-[520px] overflow-hidden">
        {/* Chat Messages Scroll Area */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${
                msg.sender === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {msg.sender === 'assistant' && (
                <div className="w-8 h-8 rounded-xl bg-[#0F5132] text-white flex items-center justify-center shrink-0 shadow-sm">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div
                className={`max-w-lg rounded-2xl p-4 text-xs sm:text-sm leading-relaxed ${
                  msg.sender === 'user'
                    ? 'bg-[#0F5132] text-white rounded-tr-none'
                    : 'bg-slate-50 border border-slate-200/80 text-slate-800 rounded-tl-none'
                }`}
              >
                {msg.isFixture && (
                  <span className="inline-block text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 mb-2">
                    UI Preview
                  </span>
                )}
                <p>{msg.text}</p>
                <span
                  className={`block text-[10px] mt-2 ${
                    msg.sender === 'user' ? 'text-emerald-100' : 'text-slate-400'
                  }`}
                >
                  {msg.time}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Suggested Chips Area */}
        <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/50">
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 text-[#0F5132]" />
            <span>Sample Financial Queries</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {suggestedQuestions.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleSend(q)}
                className="text-xs px-3 py-1.5 rounded-lg bg-white hover:bg-emerald-50 hover:border-emerald-300 text-slate-700 border border-slate-200 shadow-subtle transition-all text-left"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        {/* Input Bar */}
        <div className="p-4 border-t border-slate-200/80 bg-white">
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
              placeholder="Ask about spending by category, comparisons, or what-if scenarios..."
              className="flex-1 text-xs sm:text-sm px-4 py-2.5 rounded-xl border border-slate-200 focus:border-[#0F5132] focus:ring-2 focus:ring-[#0F5132]/20 text-slate-900 outline-none"
            />
            <PrimaryButton
              type="submit"
              icon={Send}
              size="md"
              disabled={!input.trim()}
            >
              Ask
            </PrimaryButton>
          </form>
        </div>
      </div>
    </div>
  );
}
