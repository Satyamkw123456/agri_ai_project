const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { PrismaClient } = require('@prisma/client');
const { authMiddleware } = require('../middleware/auth');
const { chat: aiChat } = require('../services/aiService');

const router = express.Router();
const prisma = new PrismaClient();

// Configure multer for chat image uploads
const uploadsDir = path.join(__dirname, '../../uploads/chat');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// ============================================
// POST /api/chat/new — Create new chat session
// ============================================
router.post('/new', authMiddleware, async (req, res, next) => {
  try {
    const chat = await prisma.chat.create({
      data: {
        userId: req.user.userId,
        title: req.body.title || 'New Conversation',
      },
    });
    res.json({ success: true, chat });
  } catch (err) {
    next(err);
  }
});

// ============================================
// POST /api/chat/:id/message — Send message + get AI response
// ============================================
router.post('/:id/message', authMiddleware, upload.single('image'), async (req, res, next) => {
  try {
    const chatId = req.params.id;
    const { content } = req.body;

    // Verify chat belongs to user
    const chat = await prisma.chat.findFirst({
      where: { id: chatId, userId: req.user.userId },
    });
    if (!chat) {
      return res.status(404).json({ error: 'Chat not found' });
    }

    // Handle image upload
    let imageUrl = null;
    let imageBuffer = null;
    let mimeType = null;
    if (req.file) {
      imageUrl = `/uploads/chat/${req.file.filename}`;
      imageBuffer = fs.readFileSync(req.file.path);
      mimeType = req.file.mimetype;
    }

    // Save user message
    const userMessage = await prisma.chatMessage.create({
      data: {
        chatId,
        userId: req.user.userId,
        role: 'user',
        content: content || '',
        imageUrl,
      },
    });

    // Get chat history for context
    const history = await prisma.chatMessage.findMany({
      where: { chatId },
      orderBy: { createdAt: 'asc' },
      take: 20, // Last 20 messages for context window
    });

    // Format messages for AI
    const aiMessages = history.map(m => ({
      role: m.role,
      content: m.content,
      ...(m.id === userMessage.id && imageBuffer ? { imageBuffer, mimeType } : {}),
    }));

    // Get user's language preference
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { language: true },
    });

    // Call AI
    const aiResponse = await aiChat(aiMessages, user?.language || 'en');

    // Save AI response
    const assistantMessage = await prisma.chatMessage.create({
      data: {
        chatId,
        role: 'assistant',
        content: aiResponse.response,
      },
    });

    // Auto-update chat title from first message
    if (history.length <= 1) {
      const title = (content || 'Image query').substring(0, 50);
      await prisma.chat.update({
        where: { id: chatId },
        data: { title },
      });
    }

    res.json({
      success: true,
      userMessage: { ...userMessage },
      assistantMessage: { ...assistantMessage },
      provider: aiResponse.provider,
    });
  } catch (err) {
    next(err);
  }
});

// ============================================
// GET /api/chat/history — List user's chat sessions
// ============================================
router.get('/history', authMiddleware, async (req, res, next) => {
  try {
    const chats = await prisma.chat.findMany({
      where: { userId: req.user.userId },
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: { select: { messages: true } },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1, // last message preview
          select: { content: true, createdAt: true },
        },
      },
    });

    res.json(chats);
  } catch (err) {
    next(err);
  }
});

// ============================================
// GET /api/chat/:id — Get full chat with messages
// ============================================
router.get('/:id', authMiddleware, async (req, res, next) => {
  try {
    const chat = await prisma.chat.findFirst({
      where: { id: req.params.id, userId: req.user.userId },
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });

    if (!chat) {
      return res.status(404).json({ error: 'Chat not found' });
    }

    res.json(chat);
  } catch (err) {
    next(err);
  }
});

// ============================================
// DELETE /api/chat/:id — Delete a chat
// ============================================
router.delete('/:id', authMiddleware, async (req, res, next) => {
  try {
    const chat = await prisma.chat.findFirst({
      where: { id: req.params.id, userId: req.user.userId },
    });
    if (!chat) {
      return res.status(404).json({ error: 'Chat not found' });
    }

    await prisma.chat.delete({ where: { id: req.params.id } });
    res.json({ success: true, message: 'Chat deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
