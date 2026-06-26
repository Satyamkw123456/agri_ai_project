const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

router.use(authMiddleware);

// ============================================
// GET /api/farms — Get all farms for user
// ============================================
router.get('/', async (req, res, next) => {
  try {
    const farms = await prisma.farm.findMany({
      where: { userId: req.user.userId },
      orderBy: { createdAt: 'desc' },
    });

    const enrichedFarms = farms.map(f => ({
      ...f,
      polygon: f.polygon ? JSON.parse(f.polygon) : null,
    }));

    res.json(enrichedFarms);
  } catch (err) {
    console.error('❌ GET /api/farms Error:', err.message);
    next(err);
  }
});

// ============================================
// POST /api/farms — Create a new farm
// ============================================
router.post('/', async (req, res, next) => {
  try {
    const { name, area, latitude, longitude, polygon } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Farm name is required' });
    }

    const newFarm = await prisma.farm.create({
      data: {
        userId: req.user.userId,
        name,
        area: area ? parseFloat(area) : null,
        latitude: latitude ? parseFloat(latitude) : null,
        longitude: longitude ? parseFloat(longitude) : null,
        polygon: polygon ? JSON.stringify(polygon) : null,
      },
    });

    res.status(201).json({
      ...newFarm,
      polygon: newFarm.polygon ? JSON.parse(newFarm.polygon) : null,
    });
  } catch (err) {
    console.error('❌ POST /api/farms Error:', err.message);
    next(err);
  }
});

// ============================================
// PUT /api/farms/:id — Update a farm
// ============================================
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, area, latitude, longitude, polygon } = req.body;

    const existingFarm = await prisma.farm.findUnique({ where: { id } });

    if (!existingFarm) {
      return res.status(404).json({ error: 'Farm not found' });
    }

    if (existingFarm.userId !== req.user.userId) {
      return res.status(403).json({ error: 'Unauthorized to update this farm' });
    }

    const dataToUpdate = {};
    if (name !== undefined) dataToUpdate.name = name;
    if (area !== undefined) dataToUpdate.area = area !== null ? parseFloat(area) : null;
    if (latitude !== undefined) dataToUpdate.latitude = latitude !== null ? parseFloat(latitude) : null;
    if (longitude !== undefined) dataToUpdate.longitude = longitude !== null ? parseFloat(longitude) : null;
    if (polygon !== undefined) dataToUpdate.polygon = polygon !== null ? JSON.stringify(polygon) : null;

    const updatedFarm = await prisma.farm.update({
      where: { id },
      data: dataToUpdate,
    });

    res.json({
      ...updatedFarm,
      polygon: updatedFarm.polygon ? JSON.parse(updatedFarm.polygon) : null,
    });
  } catch (err) {
    console.error('❌ PUT /api/farms/:id Error:', err.message);
    next(err);
  }
});

// ============================================
// DELETE /api/farms/:id — Delete a farm
// ============================================
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const existingFarm = await prisma.farm.findUnique({ where: { id } });

    if (!existingFarm) {
      return res.status(404).json({ error: 'Farm not found' });
    }

    if (existingFarm.userId !== req.user.userId) {
      return res.status(403).json({ error: 'Unauthorized to delete this farm' });
    }

    await prisma.farm.delete({ where: { id } });

    res.json({ message: 'Farm deleted successfully' });
  } catch (err) {
    console.error('❌ DELETE /api/farms/:id Error:', err.message);
    next(err);
  }
});

module.exports = router;
