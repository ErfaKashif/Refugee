const express = require('express');
const router = express.Router();
const controller = require('../controllers/inventoryController');
const verifyToken = require('../middleware/authMiddleware.js');
console.log('Inventory router loaded');

router.get('/', verifyToken, controller.getAllInventory);
router.get('/low-alert', verifyToken, controller.getLowAlertInventory);
router.get('/expiring', verifyToken, controller.getExpiringInventory);
router.get('/shelter/:shelterId', verifyToken, controller.getInventoryForShelter);
router.get('/:id', verifyToken, controller.getInventoryById);
router.post('/', verifyToken, controller.addInventory);
router.put('/:id', verifyToken, controller.editInventory);
router.delete('/:id', verifyToken, controller.deleteInventory);
module.exports = router;