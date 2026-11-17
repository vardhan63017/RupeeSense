import { formatRupees } from '../utils/money.js';
import {
  getBalance,
  getIncomeSummary,
  getExpenseSummary,
  getCategorySpending,
  getDailyBudgetStatus,
  getMonthlyBudgetVariance,
  getRecentTransactions,
  compareWeekly,
} from './aiTools.js';
import { todayLocal } from '../utils/time.js';
import { ASSISTANT_ENGINE_DETERMINISTIC, ASSISTANT_ENGINE_LLM } from './aiConstants.js';
import { activeLlmProvider, config } from '../config/index.js';

// Rule-based intent detection. Maps the supported common questions to deterministic tools.
const INTENTS = [
  {
    tool: 'getBalance',
    test: /(balance|how much (do i have|money|left in my account)|available)/i,
  },
  {
    tool: 'getDailyBudgetStatus',
    test: /(daily|today).*(allowance|budget|spen)|((allowance|budget).*today|did i (go )?(over|exceed)|within.*today|how much.*left.*today|spent today|unspent)/i,
  },
  {
    tool: 'getMonthlyBudgetVariance',
    test: /(cumulative|monthly (position|variance|plan)|ahead of plan|behind plan|vs|versus|against).*plan|(plan.*vs)|variance|how am i (doing|tracking)/i,
  },
  {
    tool: 'getCategorySpending',
    test: /(spent|spending|expense).*(on|by|this month|category)|category|categories|highest|most|transport|food|snacks|education|bills|personal/i,
  },
  {
    tool: 'compareWeekly',
    test: /(this week|last week|week compare|weekly)/i,
  },
  {
    tool: 'getIncomeSummary',
    test: /(income|salary|earn)/i,
  },
  {
    tool: 'getExpenseSummary',
    test: /(expense|spend|spent)/i,
  },
  {
    tool: 'getRecentTransactions',
    test: /(recent|last|latest).*(transaction|records?)|transactions?/i,
  },
];

export function detectIntent(message) {
  for (const intent of INTENTS) {
    if (intent.test.test(message)) return intent.tool;
  }
  return null;
}

export async function runTool(tool, user, args = {}) {
  switch (tool) {
    case 'getBalance': return getBalance(user.id, user);
    case 'getIncomeSummary': return getIncomeSummary(user.id, user);
    case 'getExpenseSummary': return getExpenseSummary(user.id, user);
    case 'getCategorySpending': return getCategorySpending(user.id, user, categoryArgs(args, user));
    case 'getDailyBudgetStatus': return getDailyBudgetStatus(user.id, user);
    case 'getMonthlyBudgetVariance': return getMonthlyBudgetVariance(user.id, user);
    case 'getRecentTransactions': return getRecentTransactions(user.id, user, { limit: 5 });
    case 'compareWeekly': return compareWeekly(user.id, user);
    default: throw new Error(`Unknown tool: ${tool}`);
  }
}

function categoryArgs(args, user) {
  const picked = {};
  const categoryMatch = args.source && /(transport|food|snacks|education|bills|personal|other)/i.exec(args.source);
  if (categoryMatch) picked.category = categoryMatch[1];
  return picked;
}

function fmt(n) {
  return formatRupees(n ?? 0);
}

// Deterministic, trustworthy answers built from tool data. Never estimates; only reports actual data.
function deterministicReply(tool, data, user) {
  const tz = user.settings.timezone;
  const today = todayLocal(tz);
  switch (tool) {
    case 'getBalance': {
      if (data.totalIncomePaise === 0 && data.totalExpensePaise === 0) {
        return "Your main balance is ₹0.00 — you haven't recorded any income yet. Add your income to get started.";
      }
      return `Your current main balance is ${fmt(data.balancePaise)} — total income ${fmt(data.totalIncomePaise)} minus total expenses ${fmt(data.totalExpensePaise)}.`;
    }
    case 'getIncomeSummary': {
      if (!data.bySource.length) return `You haven't recorded any income yet for this cycle (from ${today.slice(0, 8)}01).`;
      const parts = data.bySource.map((s) => `${fmt(s.totalPaise)} from ${s.source}`).join(', ');
      return `Your income so far this cycle totals ${fmt(data.bySource.reduce((s, r) => s + r.totalPaise, 0))} (${parts}).`;
    }
    case 'getExpenseSummary': {
      const parts = [`today ${fmt(data.todayExpensePaise)}`];
      if (data.cycleExpensePaise !== data.todayExpensePaise) parts.push(`${fmt(data.cycleExpensePaise)} so far this budget cycle`);
      return `Your recorded expenses: ${parts.join(', ')}.`;
    }
    case 'getCategorySpending': {
      if (data.category) {
        return data.totalPaise > 0
          ? `You spent ${fmt(data.totalPaise)} on ${data.category} this month (${data.share}% of your spending).`
          : `You haven't recorded any ${data.category} spending this month.`;
      }
      if (!data.items.length) return 'No expenses recorded for this period yet.';
      const top = data.items[0];
      const rest = data.items.slice(1, 4).map((i) => `\n- ${i.name}: ${fmt(i.totalPaise)} (${i.share}%)`).join('');
      return ` ${data.dateFrom} to ${data.dateTo} your highest spending category is ${top.name} with ${fmt(top.totalPaise)} (${top.share}%).${rest}`;
    }
    case 'getDailyBudgetStatus': {
      if (!data.hasPlan) return "You haven't set up a budget plan yet. Create one in Settings to track your daily allowance.";
      if (data.dayNumber === null) {
        return `Your budget cycle runs ${data.cycleStartDate ?? '—'} to ${data.cycleEndDate ?? '—'} (day ${data.dayNumber ?? '—'}). Today is outside the cycle, so no daily allowance applies.`;
      }
      if (data.variancePaise < 0) {
        const over = Math.abs(data.variancePaise);
        const cum = fmt(Math.abs(data.cumulativeVariancePaise));
        const cumText = data.cumulativeVariancePaise >= 0
          ? `Your cumulative monthly position is still ${cum} ahead of plan.`
          : `Your cumulative monthly position is ${cum} behind plan.`;
        return `You spent ${fmt(data.spentPaise)} today against your ${fmt(data.allowancePaise)} allowance. You exceeded today's allowance by ${fmt(over)}. ${cumText}`;
      }
      const cum = fmt(Math.abs(data.cumulativeVariancePaise));
      return `You spent ${fmt(data.spentPaise)} today from your ${fmt(data.allowancePaise)} allowance. You have ${fmt(data.variancePaise)} of your daily allowance unspent. Good job staying within your plan.`;
    }
    case 'getMonthlyBudgetVariance': {
      if (!data.hasPlan) return "You haven't set up a budget plan yet. Create one in Settings to track your cumulative plan position.";
      const cum = data.cumulativeVariancePaise;
      return `You're on day ${data.dayNumber} of ${data.cycleDays}. Planned spending so far: ${fmt(data.plannedCumulativePaise)}. Actual: ${fmt(data.actualCumulativePaise)}. ${cum >= 0 ? `You are ${fmt(cum)} ahead of plan.` : `You are ${fmt(Math.abs(cum))} behind plan.`}`;
    }
    case 'getRecentTransactions': {
      if (!data.items.length) return 'No transactions yet.';
      const lines = data.items
        .map((t) => `- ${t.transactionDate}: ${t.type === 'income' ? '+' : '-'}${fmt(t.amountPaise)} ${t.type === 'income' ? '(income' + (t.categoryName ? ` · ${t.categoryName})` : ')') : (t.categoryName || 'expense')}${t.description ? ` — ${t.description}` : ''}`)
        .join('\n');
      return `Your ${data.items.length} most recent transactions:\n${lines}`;
    }
    case 'compareWeekly': {
      const diff = data.changePaise;
      const direction = diff < 0 ? 'less than' : diff > 0 ? 'more than' : 'exactly the same as';
      return `Over the last 7 days (${data.thisWeek.from} to ${data.thisWeek.to}) you spent ${fmt(data.thisWeek.totalPaise)}, which is ${diff === 0 ? 'exactly the same as' : fmt(Math.abs(diff))}${diff === 0 ? '' : ' '}${diff === 0 ? '' : direction} the previous 7 days (${fmt(data.lastWeek.totalPaise)}).${data.thisWeek.topCategory && diff !== 0 ? ` Your top category this week: ${data.thisWeek.topCategory}.` : ''}`;
    }
    default:
      return null;
  }
}

export const NO_TOOL_REPLY =
  'I can answer questions about your balance, spending by category, daily allowance, budget variance, weekly comparison and recent transactions. Try "What is my current balance?" or "How much did I spend today?"';

const NO_PROVIDER_NOTICE =
  'Running in deterministic mode: answers come from verified backend calculations. Configure an LLM API key (GEMINI_API_KEY or OPENAI_API_KEY, backend env only) for full natural-language conversation.';

const LLM_UNREACHABLE_NOTICE = 'LLM provider was unreachable; answered using verified backend calculations instead.';

export async function answerQuestion(user, message, history = []) {
  const provider = activeLlmProvider();
  const tool = detectIntent(message);
  if (!tool) {
    return { reply: NO_TOOL_REPLY, engine: ASSISTANT_ENGINE_DETERMINISTIC, tool: null };
  }
  const data = await runTool(tool, user, { source: message });
  const deterministic = deterministicReply(tool, data, user);

  if (!provider) {
    return { reply: deterministic, engine: ASSISTANT_ENGINE_DETERMINISTIC, tool };
  }

  try {
    const reply = await callLlm(provider, user, message, tool, data, history);
    return { reply, engine: ASSISTANT_ENGINE_LLM, tool };
  } catch (err) {
    console.warn('[ai] LLM call failed, falling back to deterministic reply:', err.message);
    return { reply: deterministic, engine: ASSISTANT_ENGINE_DETERMINISTIC, tool, llmError: true };
  }
}

/*
 * Streaming variant of answerQuestion. Runs the same deterministic tool for
 * grounding, then streams the Gemini answer token-by-token through `emit`.
 * Every event is a plain object: { type: 'meta'|'delta'|'done'|'error', ... }.
 * Falls back to the deterministic reply when no provider is configured or the
 * provider fails — the streamed answer is always real model output, never
 * simulated.
 */
export async function streamAnswer(user, message, history = [], emit) {
  const provider = activeLlmProvider();
  const tool = detectIntent(message);
  const engine = provider && tool ? ASSISTANT_ENGINE_LLM : ASSISTANT_ENGINE_DETERMINISTIC;
  emit({ type: 'meta', engine, tool });

  if (!tool) {
    emit({ type: 'delta', text: NO_TOOL_REPLY });
    emit({ type: 'done', engine: ASSISTANT_ENGINE_DETERMINISTIC, tool: null });
    return;
  }

  const data = await runTool(tool, user, { source: message });
  emit({ type: 'tool', tool });
  const deterministic = deterministicReply(tool, data, user);

  if (!provider) {
    emit({ type: 'delta', text: deterministic });
    emit({ type: 'done', engine: ASSISTANT_ENGINE_DETERMINISTIC, tool, notice: NO_PROVIDER_NOTICE });
    return;
  }

  try {
    await streamLlm(provider, user, message, tool, data, history, emit);
    emit({ type: 'done', engine: ASSISTANT_ENGINE_LLM, tool });
  } catch (err) {
    console.warn('[ai] LLM stream failed, falling back to deterministic reply:', err.message);
    // If partial model output was already streamed, separate it from the fallback.
    emit({ type: 'delta', text: '\n\n' + deterministic });
    emit({ type: 'done', engine: ASSISTANT_ENGINE_DETERMINISTIC, tool, notice: LLM_UNREACHABLE_NOTICE });
  }
}

function truncateHistory(history, max = 6) {
  return (history || [])
    .filter((m) => m && typeof m.content === 'string')
    .slice(-max)
    .map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content.slice(0, 400) }));
}

async function callLlm(provider, user, message, tool, toolData, history) {
  const { systemPrompt } = buildPrompt(user, message, tool, toolData);
  const context = truncateHistory(history);
  if (provider === 'gemini') {
    return callGemini(systemPrompt, message, context);
  }
  return callOpenai(systemPrompt, message, context);
}

async function streamLlm(provider, user, message, tool, toolData, history, emit) {
  const { systemPrompt } = buildPrompt(user, message, tool, toolData);
  const context = truncateHistory(history);
  if (provider === 'gemini') {
    return streamGemini(systemPrompt, message, context, emit);
  }
  // OpenAI: no streaming wired — fetch the full completion and emit it once.
  const reply = await callOpenai(systemPrompt, message, context);
  emit({ type: 'delta', text: reply });
}

// Shared system prompt: the model must write a detailed explanation from
// scratch, grounded strictly in the verified tool data (never invented numbers).
function buildPrompt(user, message, tool, toolData) {
  const systemPrompt = [
    'You are RupeeSense, a precise daily money coach for an Indian personal-finance app.',
    'All amounts are in INR. You MUST compose your answer using ONLY the verified tool data provided below.',
    'Never invent or alter financial numbers. If the data does not fully answer the question, say exactly what the data does and does not cover.',
    '',
    'Write your answer from scratch as a detailed, step-by-step explanation:',
    '1. Open with the direct answer — the exact figure, in rupees.',
    '2. Explain how it is derived: walk through the component numbers from the verified data (income, expenses, allowance, variance, shares) in your own words.',
    '3. Close with one short practical insight or suggestion based strictly on those numbers.',
    '',
    'Format: plain text, short paragraphs or hyphen bullets, no markdown headings. Keep the full reply under 220 words.',
    `Today is ${todayLocal(user.settings.timezone)}.`,
    `Verified data from tool "${tool}": ${JSON.stringify(toolData)}`,
  ].join('\n');
  return { systemPrompt };
}

function geminiContents(message, context) {
  const contents = [];
  for (const m of context) {
    contents.push({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] });
  }
  contents.push({ role: 'user', parts: [{ text: message }] });
  return contents;
}

function geminiPayload(system, userMessage, context) {
  return {
    systemInstruction: { parts: [{ text: system }] },
    contents: geminiContents(userMessage, context),
    generationConfig: { temperature: 0.4, maxOutputTokens: 1024 },
  };
}

function geminiUrl(model, streaming) {
  const method = streaming ? 'streamGenerateContent?alt=sse' : 'generateContent';
  return `https://generativelanguage.googleapis.com/v1beta/models/${model}:${method}`;
}

// Streams the Gemini answer over SSE and forwards each text delta to `emit`.
async function streamGemini(system, userMessage, context, emit) {
  const model = config.llm.geminiModel;
  const res = await fetch(geminiUrl(model, true), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': config.llm.geminiKey },
    body: JSON.stringify(geminiPayload(system, userMessage, context)),
  });
  if (!res.ok) throw new Error(`Gemini API error ${res.status}: ${(await res.text()).slice(0, 200)}`);
  if (!res.body) throw new Error('Gemini returned no response stream');

  // Response is SSE: lines of "data: {json}" separated by blank lines. Each
  // json carries candidates[0].content.parts[*].text — a small text delta.
  const decoder = new TextDecoder();
  let buffer = '';
  let received = false;
  for await (const chunk of res.body) {
    buffer += decoder.decode(chunk, { stream: true });
    const events = buffer.split('\n\n');
    buffer = events.pop();
    for (const evt of events) {
      for (const line of evt.split('\n')) {
        if (!line.startsWith('data:')) continue;
        const raw = line.slice(5).trim();
        if (!raw || raw === '[DONE]') continue;
        let json;
        try {
          json = JSON.parse(raw);
        } catch {
          continue;
        }
        const text = json?.candidates?.[0]?.content?.parts?.map((p) => p.text).filter(Boolean).join('');
        if (text) {
          received = true;
          emit({ type: 'delta', text });
        }
      }
    }
  }
  if (!received) throw new Error('Gemini returned no content');
}

async function callGemini(system, userMessage, context) {
  const model = config.llm.geminiModel;
  const res = await fetch(geminiUrl(model, false), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': config.llm.geminiKey },
    body: JSON.stringify(geminiPayload(system, userMessage, context)),
  });
  if (!res.ok) throw new Error(`Gemini API error ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const json = await res.json();
  const text = json?.candidates?.[0]?.content?.parts?.map((p) => p.text).filter(Boolean).join(' ');
  if (!text) throw new Error('Gemini returned no content');
  return text.trim();
}

async function callOpenai(system, message, context) {
  const model = config.llm.openaiModel;
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.llm.openaiKey}` },
    body: JSON.stringify({
      model,
      temperature: 0.3,
      max_tokens: 300,
      messages: [{ role: 'system', content: system }, ...context, { role: 'user', content: message }],
    }),
  });
  if (!res.ok) throw new Error(`OpenAI API error ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const json = await res.json();
  const text = json?.choices?.[0]?.message?.content;
  if (!text) throw new Error('OpenAI returned no content');
  return text.trim();
}
