//userRoutes.js    
const oracledb = require('oracledb');
                                                                                                                                                                                  const express = require('express');
const router = express.Router();
const controller = require('../controllers/userController');

console.log('User router loaded');
router.post('/register', controller.registerUser);
router.post('/login', controller.loginUser);
module.exports = router;