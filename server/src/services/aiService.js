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

export async function answerQuestion(user, message, history = []) {
  const provider = activeLlmProvider();
  const tool = detectIntent(message);
  if (!tool) {
    return {
      reply: `I can answer questions about your balance, spending by category, daily allowance, budget variance, weekly comparison and recent transactions. Try "What is my current balance?" or "How much did I spend today?"`,
      engine: ASSISTANT_ENGINE_DETERMINISTIC,
      tool: null,
    };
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

function truncateHistory(history, max = 6) {
  return (history || [])
    .filter((m) => m && typeof m.content === 'string')
    .slice(-max)
    .map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content.slice(0, 400) }));
}

async function callLlm(provider, user, message, tool, toolData, history) {
  const systemPrompt = [
    'You are RupeeSense, a precise daily money coach for an Indian personal-finance app.',
    'All amounts are in INR. You MUST compose your answer using ONLY the verified tool data provided below.',
    'Never invent or alter financial numbers. If the data does not answer the question, say what you can with the data you have.',
    'Keep replies under 120 words, warm but factual.',
    `Today is ${todayLocal(user.settings.timezone)}.`,
    `Verified data from tool "${tool}": ${JSON.stringify(toolData)}`,
  ].join(' ');
  const context = truncateHistory(history);
  if (provider === 'gemini') {
    return callGemini(systemPrompt, message, context);
  }
  return callOpenai(systemPrompt, message, context);
}

async function callGemini(system, userMessage, context) {
  const model = config.llm.geminiModel;
  const contents = [];
  for (const m of context) {
    contents.push({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] });
  }
  contents.push({ role: 'user', parts: [{ text: userMessage }] });
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': config.llm.geminiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents,
        generationConfig: { temperature: 0.3, maxOutputTokens: 300 },
      }),
    },
  );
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
