const express = require('express');
const { z } = require('zod');
const { prisma } = require('../lib/prisma');

const router = express.Router();

router.get('/stats', async (req, res, next) => {
  try {
    const stats = await prisma.impactStat.findMany();
    res.json(stats);
  } catch (err) {
    next(err);
  }
});

router.get('/solutions', async (req, res, next) => {
  try {
    const solutions = await prisma.solution.findMany();
    res.json(solutions);
  } catch (err) {
    next(err);
  }
});

router.get('/solutions/:slug', async (req, res, next) => {
  try {
    const solution = await prisma.solution.findUnique({ where: { slug: req.params.slug } });
    if (!solution) return res.status(404).json({ error: 'Solution not found' });
    res.json(solution);
  } catch (err) {
    next(err);
  }
});

router.get('/features', async (req, res, next) => {
  try {
    const features = await prisma.aiFeature.findMany({ where: { isActive: true } });
    res.json(features);
  } catch (err) {
    next(err);
  }
});

router.get('/impact', async (req, res, next) => {
  try {
    const [stats, testimonials] = await Promise.all([
      prisma.impactStat.findMany(),
      prisma.testimonial.findMany(),
    ]);
    res.json({ stats, testimonials });
  } catch (err) {
    next(err);
  }
});

router.get('/team', async (req, res, next) => {
  try {
    const team = await prisma.teamMember.findMany();
    res.json(team);
  } catch (err) {
    next(err);
  }
});

// Public published CMS content (FAQs, help, advisories, articles)
router.get('/content', async (req, res, next) => {
  try {
    const { type } = req.query;
    const items = await prisma.contentItem.findMany({
      where: {
        status: 'published',
        ...(type && { type: String(type) }),
      },
      orderBy: [{ publishedAt: 'desc' }, { updatedAt: 'desc' }],
      take: 50,
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

// Public published government schemes summary
router.get('/schemes/public', async (req, res, next) => {
  try {
    const schemes = await prisma.governmentScheme.findMany({
      where: { status: 'published' },
      orderBy: { updatedAt: 'desc' },
      take: 50,
    });
    res.json({ schemes });
  } catch (err) {
    next(err);
  }
});

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters long').max(120),
  email: z.string().trim().email('Invalid email address').max(150),
  phone: z.string().trim().min(10, 'Phone number must be at least 10 characters long').max(20),
  message: z.string().trim().min(10, 'Message must be at least 10 characters long').max(2000),
});

router.post('/contact', async (req, res, next) => {
  try {
    const validatedData = contactSchema.parse(req.body);
    const submission = await prisma.contactSubmission.create({ data: validatedData });
    res.status(201).json({
      success: true,
      message: 'Contact submission saved successfully',
      data: { id: submission.id, status: submission.status, submittedAt: submission.submittedAt },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: 'Validation Failed', details: err.issues });
    }
    next(err);
  }
});

module.exports = router;
