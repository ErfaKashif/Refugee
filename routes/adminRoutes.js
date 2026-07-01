const express = require('express');
const router  = express.Router();
const ac      = require('../controllers/adminController');
const verifyToken=require('../middleware/authMiddleware.js');
console.log('Admin router loaded');

// Dashboard
router.get('/dashboard', verifyToken, ac.getDashboardStats);

// Refugees CRUD
router.get('/refugees', verifyToken, ac.getAllRefugees);
router.get('/refugees/:id', verifyToken, ac.getRefugeeById);
router.post('/refugees', verifyToken, ac.createRefugee);
router.put('/refugees/:id', verifyToken, ac.updateRefugee);
router.delete('/refugees/:id', verifyToken, ac.deleteRefugee);

// Doctors CRUD
router.get('/doctors', verifyToken, ac.getAllDoctors);
router.get('/doctors/:id', verifyToken, ac.getDoctorById);
router.post('/doctors', verifyToken, ac.createDoctor);
router.put('/doctors/:id', verifyToken, ac.updateDoctor);
router.delete('/doctors/:id', verifyToken, ac.deleteDoctor);

// Organizations CRUD
router.get('/orgs', verifyToken, ac.getAllOrgs);
router.get('/orgs/:id', verifyToken, ac.getOrgById);
router.post('/orgs', verifyToken, ac.createOrg);
router.put('/orgs/:id', verifyToken, ac.updateOrg);
router.delete('/orgs/:id', verifyToken, ac.deleteOrg);

// Coordinators CRUD
router.get('/coordinators', verifyToken, ac.getAllCoordinators);
router.post('/coordinators', verifyToken, ac.createCoordinator);
router.put('/coordinators/:id', verifyToken, ac.updateCoordinator);
router.delete('/coordinators/:id', verifyToken, ac.deleteCoordinator);

// Shelters (view)
router.get('/shelters', verifyToken, ac.getAllShelters);

// Volunteers (view)
router.get('/volunteers', verifyToken, ac.getAllVolunteers);

// Camps (view)
router.get('/camps', verifyToken, ac.getAllCamps);

// Inventory CRUD
router.get('/inventory', verifyToken, ac.getAllInventory);
router.post('/inventory', verifyToken, ac.createInventory);
router.put('/inventory/:id', verifyToken, ac.updateInventory);
router.delete('/inventory/:id', verifyToken, ac.deleteInventory);

// Aid Distribution (view + delete)
router.get('/aid', verifyToken, ac.getAllAidDistributions);
router.delete('/aid/:id', verifyToken, ac.deleteAidDistribution);

// Medical Records (view)
router.get('/medical-records', verifyToken, ac.getAllMedicalRecords);

// Incidents (view)
router.get('/incidents', verifyToken, ac.getAllIncidents);

module.exports = router;