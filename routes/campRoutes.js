// campRoutes.js

const express = require('express');
const router = express.Router();
const controller = require('../controllers/campController');
const authMiddleware = require('../middleware/authMiddleware.js');
console.log('Camp router loaded');

// GET all camps
router.get('/', authMiddleware, controller.getAllCamps);

// GET camp by ID
router.get('/:id', authMiddleware, controller.getCampsById);

// CREATE camp
router.post('/', authMiddleware, controller.createCamp);

// UPDATE camp
router.put('/:id', authMiddleware, controller.updateCamp);

// DELETE camp
router.delete('/:id', authMiddleware, controller.deleteCamp);

module.exports = router;