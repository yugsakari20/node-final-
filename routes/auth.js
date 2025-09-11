const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { attachUser } = require('../middleware/auth');

const router = express.Router();

// Apply attachUser middleware to all routes
router.use(attachUser);

// Validation rules
const registerValidation = [
  body('username')
    .isLength({ min: 3, max: 50 })
    .withMessage('Username must be between 3 and 50 characters')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username can only contain letters, numbers, and underscores'),
  body('email')
    .isEmail()
    .withMessage('Please enter a valid email')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
];

const loginValidation = [
  body('email')
    .isEmail()
    .withMessage('Please enter a valid email')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
];

// Routes
router.get('/register', authController.getRegister);
router.post('/register', registerValidation, authController.postRegister);
router.get('/login', authController.getLogin);
router.post('/login', loginValidation, authController.postLogin);
router.post('/logout', authController.logout);

module.exports = router;