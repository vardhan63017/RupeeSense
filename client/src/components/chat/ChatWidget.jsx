import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Bot, Send, X, Loader2, Cpu, Sparkles } from 'lucide-react';
import { apiBase, getToken, ApiRequestError } from '../../lib/api';
import { CHAT_OPEN_EVENT } from '../../app/chatBus';

const LOGO = '/rupeesense-logo.png';

const WELCOME = {
  id: 'msg_welcome',
  sender: 'assistant',
  text: "Hi! I'm your RupeeSense Money Assistant. Ask me anything about your balance, daily allowance, or spending — every answer is generated from your verified records, never guessed.",
};

const SUGGESTED = [
  'What is my current balance?',
  'How much did I spend today?',
  'What is my remaining daily allowance?',
  'Which category has the highest spending?',
];

const now = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([WELCOME]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [unread, setUnread] = useState(false);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  const abortRef = useRef(null);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(CHAT_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(CHAT_OPEN_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (open) {
      setUnread(false);
      setTimeout(() => inputRef.current?.focus(), 250);
    }
  }, [open]);

  // Stop any in-flight stream on close/unmount.
  useEffect(() => {
    if (!open) abortRef.current?.abort();
    return () => abortRef.current?.abort();
  }, [open]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, sending, open]);

  const patchLast = (patch) =>
    setMessages((prev) => {
      if (!prev.length) return prev;
      const next = [...prev];
      next[next.length - 1] = { ...next[next.length - 1], ...patch };
      return next;
    });

  const appendToLast = (text) =>
    setMessages((prev) => {
      if (!prev.length) return prev;
      const next = [...prev];
      const last = next[next.length - 1];
      next[next.length - 1] = { ...last, text: (last.text || '') + text };
      return next;
    });

  // Consumes the backend SSE stream — the answer is generated live by Gemini
  // and rendered token-by-token as it is actually written.
  const handleSend = useCallback(
    async (textToSend) => {
      const query = (textToSend || input).trim();
      if (!query || sending) return;

      setMessages((prev) => [
        ...prev,
        { id: `msg_user_${Date.now()}`, sender: 'user', text: query, time: now() },
        { id: `msg_ai_${Date.now()}`, sender: 'assistant', text: '', engine: null, streaming: true, time: now() },
      ]);
      setInput('');
      setSending(true);
      setError('');

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const history = messages.slice(-8).map((m) => ({ role: m.sender === 'user' ? 'user' : 'assistant', content: m.text }));
        const token = getToken();
        const res = await fetch(`${apiBase}/api/ai/chat/stream`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({ message: query, history }),
          signal: controller.signal,
        });

        if (!res.ok || !res.body) {
          let message = `Request failed with status ${res.status}`;
          try {
            const json = await res.json();
            message = json?.error?.message || message;
          } catch {
            // keep default
          }
          throw new ApiRequestError(res.status, 'ERROR', message);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        const handleEvent = (evt) => {
          if (evt.type === 'meta') {
            patchLast({ engine: evt.engine });
          } else if (evt.type === 'tool') {
            patchLast({ toolReady: true });
          } else if (evt.type === 'delta') {
            appendToLast(evt.text || '');
          } else if (evt.type === 'done') {
            patchLast({ streaming: false, engine: evt.engine });
            if (evt.notice) setError(evt.notice);
          } else if (evt.type === 'error') {
            patchLast({ streaming: false });
            setError(evt.message || 'The assistant could not respond right now.');
          }
        };

        // SSE frames are "data: {json}" blocks separated by a blank line.
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split('\n\n');
          buffer = frames.pop();
          for (const frame of frames) {
            for (const line of frame.split('\n')) {
              if (!line.startsWith('data:')) continue;
              const raw = line.slice(5).trim();
              if (!raw) continue;
              try {
                handleEvent(JSON.parse(raw));
              } catch {
                // skip malformed frame
              }
            }
          }
        }
        patchLast({ streaming: false });
      } catch (err) {
        patchLast({ streaming: false });
        if (err?.name !== 'AbortError') {
          setError(err instanceof ApiRequestError ? err.message : 'The assistant could not respond right now.');
        }
      } finally {
        abortRef.current = null;
        setSending(false);
      }
    },
    [input, sending, messages],
  );

  return (
    <>
      {/* Chat Panel */}
      {open && (
        <div
          className="fixed bottom-24 right-4 sm:right-6 z-50 w-[380px] max-w-[calc(100vw-2rem)] h-[540px] max-h-[calc(100dvh-7rem)] flex flex-col bg-surface rounded-2xl border border-slate-200 shadow-[0_24px_64px_-16px_rgba(43,0,96,0.35)] overflow-hidden chat-widget-in"
          role="dialog"
          aria-label="RupeeSense AI Money Assistant"
        >
          {/* Header */}
          <div className="shrink-0 px-4 py-3 bg-gradient-to-r from-[#2B0060] via-[#6A00F4] to-[#9B3DFF] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center shrink-0 shadow-xs">
                <img src={LOGO} alt="RupeeSense" className="w-7 h-auto" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white truncate">RupeeSense AI</p>
                <p className="text-[10px] text-violet-200 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                  Online · grounded in your records
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="p-1.5 rounded-lg text-violet-200 hover:text-white hover:bg-white/10 transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3.5 min-h-0 bg-surface-subtle/60">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex items-start gap-2.5 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                {msg.sender === 'assistant' && (
                  <div className="w-7 h-7 rounded-lg bg-[#6A00F4] text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Bot className="w-3.5 h-3.5" />
                  </div>
                )}
                <div
                  className={`max-w-[270px] rounded-2xl p-3 text-xs leading-relaxed whitespace-pre-line ${
                    msg.sender === 'user'
                      ? 'bg-[#6A00F4] text-white rounded-tr-none'
                      : 'bg-surface border border-slate-200 text-slate-800 rounded-tl-none'
                  }`}
                >
                  {msg.engine && !msg.streaming && (
                    <span
                      className={`inline-flex items-center gap-1 text-[9px] font-semibold uppercase px-1.5 py-0.5 rounded mb-1.5 ${
                        msg.engine === 'llm' ? 'bg-violet-500/15 text-violet-700' : 'bg-emerald-500/15 text-emerald-700'
                      }`}
                    >
                      <Cpu className="w-2.5 h-2.5" />
                      {msg.engine === 'llm' ? 'Generated live by Gemini' : 'Verified backend calculation'}
                    </span>
                  )}
                  {msg.text && <p>{msg.text}</p>}
                  {msg.streaming && !msg.text && (
                    <span className="inline-flex items-center gap-2 text-slate-500">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>
                        {msg.engine === 'llm'
                          ? msg.toolReady
                            ? 'Verified data ready — Gemini is writing your answer…'
                            : 'Running your verified financial tools…'
                          : 'Checking your records…'}
                      </span>
                    </span>
                  )}
                  {msg.streaming && msg.text && (
                    <span className="inline-block w-1.5 h-3.5 ml-0.5 align-text-bottom bg-[#6A00F4] animate-pulse rounded-sm" />
                  )}
                  <span className={`block text-[9px] mt-1.5 ${msg.sender === 'user' ? 'text-violet-200' : 'text-slate-400'}`}>{msg.time}</span>
                </div>
              </div>
            ))}

            {error && (
              <div className="p-2.5 rounded-xl bg-amber-400/10 border border-amber-500/30 text-amber-800 text-[11px] flex items-start gap-2">
                <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                <span className="leading-relaxed">{error}</span>
              </div>
            )}
          </div>

          {/* Suggestions */}
          <div className="shrink-0 px-4 py-2 border-t border-slate-200/70 bg-surface">
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleSend(q)}
                  disabled={sending}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-violet-500/10 hover:border-violet-500/50 text-slate-700 border border-slate-200 transition-all text-left disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Input */}
          <div className="shrink-0 p-3 border-t border-slate-200 bg-surface">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about your money…"
                maxLength={500}
                className="flex-1 text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-violet-500 focus:ring-2 focus:ring-[#6A00F4]/20 text-slate-900 outline-none"
              />
              <button
                type="submit"
                disabled={!input.trim() || sending}
                aria-label="Send message"
                className="w-10 h-10 shrink-0 rounded-xl bg-[#6A00F4] text-white flex items-center justify-center hover:bg-[#5800CC] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Floating Agent Button */}
      <button
        type="button"
        onClick={() => {
          if (open) return setOpen(false);
          setOpen(true);
          setUnread(false);
        }}
        aria-label={open ? 'Close RupeeSense AI chat' : 'Open RupeeSense AI chat'}
        className="fixed bottom-5 right-4 sm:right-6 z-50 w-14 h-14 rounded-full bg-surface border border-slate-200 shadow-[0_12px_32px_-8px_rgba(43,0,96,0.4)] flex items-center justify-center hover:scale-105 active:scale-95 transition-transform group"
      >
        <span className="absolute inset-0 rounded-full bg-gradient-to-br from-[#6A00F4]/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
        <img src={LOGO} alt="RupeeSense AI" className="w-9 h-auto relative" />
        <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#6A00F4] border-2 border-surface flex items-center justify-center">
          <Bot className="w-2.5 h-2.5 text-white" />
        </span>
        {unread && !open && <span className="absolute inset-0 rounded-full ring-2 ring-[#6A00F4]/40 animate-ping" />}
      </button>
    </>
  );
}
