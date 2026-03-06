const express = require('express');
const router = express.Router();
const Item = require('../models/Item');

router.post('/', async (req, res) => {
  try {
    const { name, purchaseDate, expiryDate, notes } = req.body;
    const item = new Item({ name, purchaseDate, expiryDate, notes });
    await item.save();
    res.status(201).json(item);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/', async (req, res) => {
  try {
    const items = await Item.find().sort({ expiryDate: 1 });
    res.json(items);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.get('/near-expiry', async (req, res) => {
  try {
    const days = parseInt(req.query.days) || parseInt(process.env.REMINDER_DAYS || '3');
    const now = new Date();
    const upper = new Date();
    upper.setDate(now.getDate() + days);
    const items = await Item.find({ expiryDate: { $gte: now, $lte: upper } }).sort({ expiryDate: 1 });
    res.json(items);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await Item.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
