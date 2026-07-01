// routes/loginRoutes.js
const express = require('express');
const router = express.Router();
const path = require('path');
const loginController = require('../controllers/loginController');
console.log('Login router loaded');
console.log('login function type:', typeof loginController.login);

// Serve login page
router.get('/', (req, res) => {
  res.sendFile(path.join(__dirname,'../views/login.html'));
});
router.post('/', loginController.login);

module.exports = router;