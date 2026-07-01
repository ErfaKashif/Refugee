const express = require('express');
const router  = express.Router();
const cc      = require('../controllers/coordinatorController');
const rc      = require('../controllers/refugeeController');
const verifyToken = require('../middleware/authMiddleware.js');
console.log('Coordinator router loaded');
// ─── DEBUG ────────────────────────────────────────────
console.log('=== COORDINATOR CONTROLLER ===');
Object.keys(cc).forEach(key => {
  console.log(`cc.${key}: ${typeof cc[key]}`);
});

console.log('=== REFUGEE CONTROLLER ===');
Object.keys(rc).forEach(key => {
  console.log(`rc.${key}: ${typeof rc[key]}`);
});
// ─── Coordinator CRUD ─────────────────────────────────────────────────
router.get('/search', verifyToken, cc.searchCoordinators);
router.get('/',        verifyToken, cc.getAllCoordinators);
router.post('/',       verifyToken, cc.addCoordinator);
router.get('/:id',     verifyToken, cc.getCoordinatorById);
router.put('/:id',     verifyToken, cc.updateCoordinator);
router.delete('/:id',  verifyToken, cc.deleteCoordinator);

// ─── My Shelter (from token) ──────────────────────────────────────────
router.get('/my/shelter', verifyToken, cc.getMyShelf);

// ─── Dashboard Stats ──────────────────────────────────────────────────
router.get('/:shelterId/dashboard', verifyToken, cc.getDashboardStats);

// ─── Shelter Info ─────────────────────────────────────────────────────
router.get('/:coordinatorId/shelter', verifyToken, cc.getCoordinatorShelter);

// ─── Refugees ─────────────────────────────────────────────────────────
router.get( '/:shelterId/refugees',                        verifyToken, cc.getRefugeesByShelterId);
router.post('/:shelterId/refugees',                        verifyToken, cc.addRefugee);
router.get( '/:shelterId/refugees/critical',               verifyToken, cc.getCriticalPatients);
router.get( '/:shelterId/refugees/status/:status',         verifyToken, cc.getRefugeesByStatus);
router.get('/:shelterId/refugees/nationality/:nationality', verifyToken, cc.getRefugeesByNationality);
router.get( '/:shelterId/refugees/vulnerability/:vuln',    verifyToken, rc.getRefugeesByVulnerability);
router.get( '/:shelterId/refugees/:refugeeId',             verifyToken, cc.getRefugeesByID);
router.post('/:shelterId/refugees/:refugeeId/assign-camp', verifyToken, cc.assignRefugeeToCamp);
router.post('/:shelterId/refugees/:refugeeId/discharge', verifyToken, cc.dischargeRefugee);

// Medical records per refugee
router.get('/:shelterId/refugees/:refugeeId/medical-records',
  verifyToken, cc.getMedicalRecordsByRefugeeId);

// ─── Doctors ──────────────────────────────────────────────────────────
router.get('/:shelterId/doctors',           verifyToken, cc.getDoctorsByShelterId);
router.get('/:shelterId/doctors/:doctorId', verifyToken, cc.getDoctorById);

// ─── Volunteers ───────────────────────────────────────────────────────
router.get('/:shelterId/volunteers',               verifyToken, cc.getVolunteersByShelterId);
router.get('/:shelterId/volunteers/:volunteerId',  verifyToken, cc.getVolunteerById);

// ─── Camps ────────────────────────────────────────────────────────────
router.get('/:shelterId/camps', verifyToken, cc.getCampsByShelterId);

// ─── Inventory ────────────────────────────────────────────────────────
router.get('/:shelterId/inventory', verifyToken, cc.getInventoryByShelterId);
router.put('/:shelterId/inventory/:productId',     verifyToken, cc.updateInventory);

// ─── Aid Distribution ─────────────────────────────────────────────────
router.get( '/:shelterId/aid',          verifyToken, cc.getAidDistributions);
router.post('/:shelterId/aid', verifyToken, cc.createAidDistribution);
router.put('/:shelterId/aid/:distributionId', verifyToken, cc.updateAidDistribution);

// ─── Medical Records (all) ────────────────────────────────────────────
router.get('/:shelterId/medical-records', verifyToken, cc.getMedicalRecordsByShelterId);

// ─── Incidents ────────────────────────────────────────────────────────
router.get('/:shelterId/incidents', verifyToken, cc.getIncidentsByShelterId);

module.exports = router;