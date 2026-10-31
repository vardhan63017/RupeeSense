import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/apiError.js';
import { answerQuestion } from '../services/aiService.js';
import { activeLlmProvider } from '../config/index.js';

const router = Router();
router.use(requireAuth);

// POST /api/ai/chat  { message, history?: [{role, content}] }
router.post(
  '/chat',
  asyncHandler(async (req, res) => {
    const { message, history } = req.body || {};
    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'message is required' },
      });
    }
    if (message.length > 500) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'message must be under 500 characters' },
      });
    }
    const result = await answerQuestion(req.user, message.trim(), Array.isArray(history) ? history : []);
    const provider = activeLlmProvider();
    res.json({
      success: true,
      data: {
        reply: result.reply,
        engine: result.engine,
        tool: result.tool,
        llmConfigured: Boolean(provider),
        notice: provider
          ? undefined
          : 'Running in deterministic mode: answers come from verified backend calculations. Configure an LLM API key (GEMINI_API_KEY or OPENAI_API_KEY, backend env only) for full natural-language conversation.',
        ...(result.llmError ? { notice: 'LLM provider was unreachable; answered using verified backend calculations instead.' } : {}),
      },
    });
  }),
);

export default router;
