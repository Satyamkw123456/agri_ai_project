const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { z } = require('zod');

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/stats -> return all ImpactStat records
router.get('/stats', async (req, res, next) => {
  try {
    const stats = await prisma.impactStat.findMany();
    res.json(stats);
  } catch (err) {
    next(err);
  }
});

// GET /api/solutions -> return all Solution records
router.get('/solutions', async (req, res, next) => {
  try {
    const solutions = await prisma.solution.findMany();
    res.json(solutions);
  } catch (err) {
    next(err);
  }
});

// GET /api/solutions/:slug -> return single Solution by slug
router.get('/solutions/:slug', async (req, res, next) => {
  try {
    const solution = await prisma.solution.findUnique({
      where: { slug: req.params.slug }
    });
    if (!solution) return res.status(404).json({ error: 'Solution not found' });
    res.json(solution);
  } catch (err) {
    next(err);
  }
});

// GET /api/features -> return all active AiFeature records
router.get('/features', async (req, res, next) => {
  try {
    const features = await prisma.aiFeature.findMany({
      where: { isActive: true }
    });
    res.json(features);
  } catch (err) {
    next(err);
  }
});

// GET /api/impact -> return ImpactStat + Testimonial records combined
router.get('/impact', async (req, res, next) => {
  try {
    const stats = await prisma.impactStat.findMany();
    const testimonials = await prisma.testimonial.findMany();
    res.json({ stats, testimonials });
  } catch (err) {
    next(err);
  }
});

// GET /api/team -> return all TeamMember records
router.get('/team', async (req, res, next) => {
  try {
    const team = await prisma.teamMember.findMany();
    res.json(team);
  } catch (err) {
    next(err);
  }
});

// POST /api/contact -> validate and save ContactSubmission
const contactSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters long"),
  email: z.string().email("Invalid email address"),
  phone: z.string().min(10, "Phone number must be at least 10 characters long"),
  message: z.string().min(10, "Message must be at least 10 characters long")
});

router.post('/contact', async (req, res, next) => {
  try {
    // Validate request body
    const validatedData = contactSchema.parse(req.body);
    
    // Save to DB
    const submission = await prisma.contactSubmission.create({
      data: validatedData
    });
    
    res.status(201).json({ success: true, message: "Contact submission saved successfully", data: submission });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: "Validation Failed", details: err.issues });
    }
    next(err);
  }
});

module.exports = router;
