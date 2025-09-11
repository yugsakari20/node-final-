const Article = require('../models/Article');
const User = require('../models/User');
const { validationResult } = require('express-validator');

// Get all articles
exports.getAllArticles = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 6;
    const skip = (page - 1) * limit;
    
    const articles = await Article.find({ published: true })
      .populate('author', 'username profile')
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip);
    
    const totalArticles = await Article.countDocuments({ published: true });
    const totalPages = Math.ceil(totalArticles / limit);
    
    res.render('articles/articleList', {
      title: 'All Articles',
      articles,
      user: req.user || null,
      currentPage: page,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
      nextPage: page + 1,
      previousPage: page - 1
    });
  } catch (error) {
    console.error('Error fetching articles:', error);
    res.render('error', {
      message: 'Error loading articles',
      user: req.user || null
    });
  }
};

// Get user's articles
exports.getUserArticles = async (req, res) => {
  try {
    const articles = await Article.find({ author: req.user._id })
      .populate('author', 'username profile')
      .sort({ createdAt: -1 });
    
    res.render('articles/myArticles', {
      title: 'My Articles',
      articles,
      user: req.user
    });
  } catch (error) {
    console.error('Error fetching user articles:', error);
    res.render('error', {
      message: 'Error loading your articles',
      user: req.user
    });
  }
};

// Get single article
exports.getArticle = async (req, res) => {
  try {
    const article = await Article.findById(req.params.id)
      .populate('author', 'username profile')
      .populate('comments.author', 'username profile');
    
    if (!article) {
      return res.status(404).render('error', {
        message: 'Article not found',
        user: req.user || null
      });
    }
    
    // Increment views
    article.views += 1;
    await article.save();
    
    res.render('articles/articleItem', {
      title: article.title,
      article,
      user: req.user || null
    });
  } catch (error) {
    console.error('Error fetching article:', error);
    res.render('error', {
      message: 'Error loading article',
      user: req.user || null
    });
  }
};

// Get article form
exports.getArticleForm = (req, res) => {
  res.render('articles/articleForm', {
    title: 'Create New Article',
    user: req.user,
    article: null,
    errors: [],
    isEdit: false
  });
};

// Create new article
exports.createArticle = async (req, res) => {
  try {
    const errors = validationResult(req);
    
    if (!errors.isEmpty()) {
      return res.render('articles/articleForm', {
        title: 'Create New Article',
        user: req.user,
        article: req.body,
        errors: errors.array(),
        isEdit: false
      });
    }
    
    const { title, content, summary, tags, published } = req.body;
    
    const article = new Article({
      title,
      content,
      summary,
      author: req.user._id,
      tags: tags ? tags.split(',').map(tag => tag.trim()) : [],
      published: published === 'on'
    });
    
    await article.save();
    
    // Add article to user's articles array
    await User.findByIdAndUpdate(req.user._id, {
      $push: { articles: article._id }
    });
    
    res.redirect(`/articles/${article._id}`);
  } catch (error) {
    console.error('Error creating article:', error);
    res.render('articles/articleForm', {
      title: 'Create New Article',
      user: req.user,
      article: req.body,
      errors: [{ msg: 'Error creating article. Please try again.' }],
      isEdit: false
    });
  }
};

// Get edit article form
exports.getEditForm = async (req, res) => {
  try {
    const article = req.resource; // From isOwnerOrAdmin middleware
    
    res.render('articles/articleForm', {
      title: 'Edit Article',
      user: req.user,
      article,
      errors: [],
      isEdit: true
    });
  } catch (error) {
    console.error('Error loading edit form:', error);
    res.render('error', {
      message: 'Error loading edit form',
      user: req.user
    });
  }
};

// Update article
exports.updateArticle = async (req, res) => {
  try {
    const errors = validationResult(req);
    const article = req.resource;
    
    if (!errors.isEmpty()) {
      return res.render('articles/articleForm', {
        title: 'Edit Article',
        user: req.user,
        article: { ...article.toObject(), ...req.body },
        errors: errors.array(),
        isEdit: true
      });
    }
    
    const { title, content, summary, tags, published } = req.body;
    
    article.title = title;
    article.content = content;
    article.summary = summary;
    article.tags = tags ? tags.split(',').map(tag => tag.trim()) : [];
    article.published = published === 'on';
    
    await article.save();
    
    res.redirect(`/articles/${article._id}`);
  } catch (error) {
    console.error('Error updating article:', error);
    res.render('articles/articleForm', {
      title: 'Edit Article',
      user: req.user,
      article: req.body,
      errors: [{ msg: 'Error updating article. Please try again.' }],
      isEdit: true
    });
  }
};

// Delete article
exports.deleteArticle = async (req, res) => {
  try {
    const article = req.resource;
    
    await Article.findByIdAndDelete(article._id);
    
    // Remove article from user's articles array
    await User.findByIdAndUpdate(req.user._id, {
      $pull: { articles: article._id }
    });
    
    res.redirect('/articles/my');
  } catch (error) {
    console.error('Error deleting article:', error);
    res.render('error', {
      message: 'Error deleting article',
      user: req.user
    });
  }
};

// Add comment
exports.addComment = async (req, res) => {
  try {
    const { content } = req.body;
    
    if (!content || content.trim().length === 0) {
      return res.redirect(`/articles/${req.params.id}#comments`);
    }
    
    const article = await Article.findById(req.params.id);
    
    if (!article) {
      return res.status(404).render('error', {
        message: 'Article not found',
        user: req.user
      });
    }
    
    article.comments.push({
      content: content.trim(),
      author: req.user._id
    });
    
    await article.save();
    
    res.redirect(`/articles/${req.params.id}#comments`);
  } catch (error) {
    console.error('Error adding comment:', error);
    res.redirect(`/articles/${req.params.id}`);
  }
};