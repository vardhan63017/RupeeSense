import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/apiError.js';
import { answerQuestion, streamAnswer } from '../services/aiService.js';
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

// POST /api/ai/chat/stream — Server-Sent Events. Emits { type: meta|delta|done|error }
// payloads; the answer is generated live by Gemini and streamed as it is written.
router.post(
  '/chat/stream',
  asyncHandler(async (req, res) => {
    const { message, history } = req.body || {};
    if (!message || typeof message !== 'string' || message.trim().length === 0 || message.length > 500) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'message is required (under 500 characters)' },
      });
    }

    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    const emit = (payload) => {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      await streamAnswer(req.user, message.trim(), Array.isArray(history) ? history : [], emit);
    } catch (err) {
      console.error('[ai] stream handler failed:', err.message);
      emit({ type: 'error', message: 'The assistant could not respond right now.' });
    }
    res.end();
  }),
);

export default router;
