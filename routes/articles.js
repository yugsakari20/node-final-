const express = require('express');
const { body } = require('express-validator');
const articleController = require('../controllers/articleController');
const { isAuthenticated, isOwnerOrAdmin, attachUser } = require('../middleware/auth');
const Article = require('../models/Article');

const router = express.Router();

// Apply attachUser middleware to all routes
router.use(attachUser);

// Validation rules
const articleValidation = [
  body('title')
    .isLength({ min: 5, max: 200 })
    .withMessage('Title must be between 5 and 200 characters')
    .trim(),
  body('content')
    .isLength({ min: 50 })
    .withMessage('Content must be at least 50 characters long')
    .trim(),
  body('summary')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Summary cannot exceed 500 characters')
    .trim()
];

// Routes
router.get('/', articleController.getAllArticles);
router.get('/my', isAuthenticated, articleController.getUserArticles);
router.get('/new', isAuthenticated, articleController.getArticleForm);
router.post('/new', isAuthenticated, articleValidation, articleController.createArticle);
router.get('/:id', articleController.getArticle);
router.get('/:id/edit', isAuthenticated, isOwnerOrAdmin(Article), articleController.getEditForm);
router.post('/:id/edit', isAuthenticated, isOwnerOrAdmin(Article), articleValidation, articleController.updateArticle);
router.post('/:id/delete', isAuthenticated, isOwnerOrAdmin(Article), articleController.deleteArticle);
router.post('/:id/comment', isAuthenticated, articleController.addComment);

module.exports = router;