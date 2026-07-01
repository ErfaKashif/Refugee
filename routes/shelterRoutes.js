// shelterRoutes.js
const oracledb = require('oracledb');
const express = require('express');
const router = express.Router();
const controller = require('../controllers/shelterController');
const verifyToken = require('../middleware/authMiddleware.js');
console.log('Shelter router loaded');

// GET all shelters
router.get('/', verifyToken, controller.getAllShelters);

// Search shelters (must come before /:id)
router.get('/search', verifyToken, controller.searchShelters);

// GET shelter by ID
router.get('/:id', verifyToken, controller.getShelterById);

// CREATE shelter
router.post('/', verifyToken, controller.addShelter);

// UPDATE shelter
router.put('/:id', verifyToken, controller.updateShelter);

// DELETE shelter
router.delete('/:id', verifyToken, controller.deleteShelter);

module.exports = router;