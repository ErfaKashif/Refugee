const express = require('express');
const router = express.Router();
const controller = require('../controllers/donationController');
const verifyToken = require('../middleware/authMiddleware.js');
console.log('donation router loaded');

// CREATE
router.post('/', verifyToken, controller.addDonation);

// GET ALL
router.get('/', verifyToken, controller.getAllDonations);

// GET BY ID
router.get('/:id', verifyToken, controller.getDonationById);

// GET BY ORG
router.get('/org/:id', verifyToken, controller.getAllDonationsByOrgId);

module.exports = router;