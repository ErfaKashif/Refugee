const express = require('express');
const router = express.Router();
const controller = require('../controllers/incidentController');
const verifyToken = require('../middleware/authMiddleware.js');
console.log('Incident router loaded');
router.get('/', verifyToken, controller.getAllIncidents);
router.get('/:id', verifyToken, controller.getIncidentById);
router.post('/', verifyToken, controller.createIncident);
router.put('/:id', verifyToken, controller.editIncident);
router.delete('/:id', verifyToken, controller.deleteIncident);
router.get('/shelter/:shelter_id', verifyToken, controller.getIncidentsByShelter);

module.exports = router;