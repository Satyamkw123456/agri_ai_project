const express = require('express');
const multer = require('multer');
const { z } = require('zod');
const { prisma } = require('../lib/prisma');
const { authMiddleware } = require('../middleware/auth');
const { uploadImage, resolveImageUrl, ALLOWED_IMAGE_MIME_TYPES } = require('../lib/storage');
const { chat: aiChat } = require('../services/aiService');
const { buildAgentToolContext } = require('../services/agentService');
const { trackEvent } = require('../lib/telemetry');

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) cb(null, true);
    else cb(Object.assign(new Error('Only JPEG, PNG, and WebP images are allowed'), { status: 400 }));
  },
});

// POST /api/chat/new
router.post('/new', authMiddleware, async (req, res, next) => {
  try {
    const chat = await prisma.chat.create({
      data: {
        userId: req.user.userId,
        title: String(req.body?.title || 'New Conversation').slice(0, 100),
        contextType: String(req.body?.contextType || 'general').slice(0, 40),
      },
    });
    res.json({ success: true, chat });
  } catch (err) {
    next(err);
  }
});

// POST /api/chat/:id/message — Agent-enriched chat with telemetry & feedback support
router.post('/:id/message', authMiddleware, upload.single('image'), async (req, res, next) => {
  try {
    const chatId = req.params.id;
    const content = req.body?.content ? String(req.body.content).trim().slice(0, 4000) : '';

    if (!content && !req.file) {
      return res.status(400).json({ error: 'Message content or image is required' });
    }

    const chat = await prisma.chat.findFirst({
      where: { id: chatId, userId: req.user.userId },
    });
    if (!chat) return res.status(404).json({ error: 'Chat not found' });

    let storedImageKey = null;
    let displayImageUrl = null;
    let imageBuffer = null;
    let mimeType = null;

    if (req.file) {
      const uploaded = await uploadImage({
        buffer: req.file.buffer,
        mimetype: req.file.mimetype,
        size: req.file.size,
        folder: 'chat',
      });
      storedImageKey = uploaded.driver === 's3' ? uploaded.key : uploaded.url;
      displayImageUrl = uploaded.url;
      imageBuffer = req.file.buffer;
      mimeType = req.file.mimetype;
    }

    const userMessage = await prisma.chatMessage.create({
      data: {
        chatId,
        userId: req.user.userId,
        role: 'user',
        content,
        imageUrl: storedImageKey,
      },
    });

    const history = await prisma.chatMessage.findMany({
      where: { chatId },
      orderBy: { createdAt: 'asc' },
      take: 20,
    });

    const aiMessages = history.map((m) => ({
      role: m.role,
      content: m.content,
      ...(m.id === userMessage.id && imageBuffer ? { imageBuffer, mimeType } : {}),
    }));

    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { language: true, state: true },
    });
    const lang = req.body?.language || user?.language || req.user.language || 'en';

    const { toolContext, toolsUsed } = await buildAgentToolContext(req.user.userId, content);

    const startMs = Date.now();
    let aiResponse;
    try {
      aiResponse = await aiChat(aiMessages, lang, toolContext);
    } catch (aiErr) {
      return res.status(503).json({
        error: 'Kisan AI Advisor is currently unavailable. Please verify your AI provider configuration or retry shortly.',
        details: aiErr.message,
        userMessage: { ...userMessage, imageUrl: displayImageUrl },
      });
    }
    const latencyMs = Date.now() - startMs;

    const assistantMessage = await prisma.chatMessage.create({
      data: {
        chatId,
        role: 'assistant',
        content: aiResponse.response,
        provider: aiResponse.provider || null,
        latencyMs,
        toolsUsed: JSON.stringify(toolsUsed || []),
      },
    });

    if (history.length <= 1) {
      const title = (content || 'Image query').substring(0, 50);
      await prisma.chat.update({ where: { id: chatId }, data: { title } });
    } else {
      await prisma.chat.update({ where: { id: chatId }, data: { updatedAt: new Date() } });
    }

    await trackEvent({
      userId: req.user.userId,
      eventType: 'advisor_query',
      feature: 'advisor',
      region: user?.state || null,
      latencyMs,
    });

    res.json({
      success: true,
      userMessage: { ...userMessage, imageUrl: displayImageUrl },
      assistantMessage: {
        ...assistantMessage,
        toolsUsed: toolsUsed || [],
      },
      provider: aiResponse.provider,
      latencyMs,
      toolsUsed,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/chat/:chatId/messages/:messageId/feedback
const msgFeedbackSchema = z.object({
  feedback: z.enum(['up', 'down']).optional(),
  flagged: z.boolean().optional(),
  flagReason: z.string().trim().max(300).optional(),
});

router.patch('/:chatId/messages/:messageId/feedback', authMiddleware, async (req, res, next) => {
  try {
    const parsed = msgFeedbackSchema.parse(req.body || {});
    const chat = await prisma.chat.findFirst({
      where: { id: req.params.chatId, userId: req.user.userId },
    });
    if (!chat) return res.status(404).json({ error: 'Chat not found' });

    const message = await prisma.chatMessage.findFirst({
      where: { id: req.params.messageId, chatId: chat.id, role: 'assistant' },
    });
    if (!message) return res.status(404).json({ error: 'Message not found' });

    const updated = await prisma.chatMessage.update({
      where: { id: message.id },
      data: {
        ...(parsed.feedback !== undefined && { feedback: parsed.feedback }),
        ...(parsed.flagged !== undefined && { flagged: parsed.flagged }),
        ...(parsed.flagReason !== undefined && { flagReason: parsed.flagReason }),
      },
    });
    res.json({ success: true, message: updated });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.issues[0]?.message || 'Invalid feedback' });
    }
    next(err);
  }
});

// GET /api/chat/history
router.get('/history', authMiddleware, async (req, res, next) => {
  try {
    const chats = await prisma.chat.findMany({
      where: { userId: req.user.userId, archived: false },
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: { select: { messages: true } },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { content: true, createdAt: true },
        },
      },
    });
    res.json(chats);
  } catch (err) {
    next(err);
  }
});

// GET /api/chat/:id
router.get('/:id', authMiddleware, async (req, res, next) => {
  try {
    const chat = await prisma.chat.findFirst({
      where: { id: req.params.id, userId: req.user.userId },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
    if (!chat) return res.status(404).json({ error: 'Chat not found' });

    const messages = await Promise.all(
      chat.messages.map(async (m) => {
        let toolsUsed = [];
        try {
          if (m.toolsUsed) toolsUsed = JSON.parse(m.toolsUsed);
        } catch {
          toolsUsed = [];
        }
        return {
          ...m,
          imageUrl: await resolveImageUrl(m.imageUrl),
          toolsUsed,
        };
      })
    );

    res.json({ ...chat, messages });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/chat/:id
router.delete('/:id', authMiddleware, async (req, res, next) => {
  try {
    const chat = await prisma.chat.findFirst({
      where: { id: req.params.id, userId: req.user.userId },
    });
    if (!chat) return res.status(404).json({ error: 'Chat not found' });
    await prisma.chat.delete({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Chat deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
