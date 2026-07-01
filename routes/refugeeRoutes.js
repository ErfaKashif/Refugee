const express = require('express');
const router = express.Router();
const verifyToken = require('../middleware/authMiddleware');
const {
  getAllRefugees,
  getRefugeeById,
  addRefugee,
  updateRefugee,
  deleteRefugee,
  searchRefugees,
  assignShelter,
  getCriticalPatients
} = require('../controllers/refugeeController');

router.get('/search',  verifyToken,searchRefugees);
router.get('/',         verifyToken, getAllRefugees);
router.get('/critical', verifyToken, getCriticalPatients);
router.get('/:id',      verifyToken, getRefugeeById);
router.post('/',        verifyToken, addRefugee);
router.put('/:id',      verifyToken, updateRefugee);
router.put('/:id/assign-shelter', verifyToken, assignShelter);
router.delete('/:id',   verifyToken, deleteRefugee);

module.exports = router;