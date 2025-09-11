const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Middleware to check if user is authenticated
const isAuthenticated = async (req, res, next) => {
  try {
    const token = req.cookies.token;
    
    if (!token) {
      return res.status(401).redirect('/login');
    }
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user) {
      res.clearCookie('token');
      return res.status(401).redirect('/login');
    }
    
    req.user = user;
    next();
  } catch (error) {
    console.error('Authentication error:', error);
    res.clearCookie('token');
    return res.status(401).redirect('/login');
  }
};

// Middleware to check if user is admin
const isAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    return res.status(403).render('error', {
      message: 'Access denied. Admin privileges required.',
      user: req.user
    });
  }
};

// Middleware to check if user owns the resource or is admin
const isOwnerOrAdmin = (resourceModel) => {
  return async (req, res, next) => {
    try {
      const resource = await resourceModel.findById(req.params.id);
      
      if (!resource) {
        return res.status(404).render('error', {
          message: 'Resource not found',
          user: req.user
        });
      }
      
      if (req.user.role === 'admin' || resource.author.toString() === req.user._id.toString()) {
        req.resource = resource;
        next();
      } else {
        return res.status(403).render('error', {
          message: 'Access denied. You can only modify your own content.',
          user: req.user
        });
      }
    } catch (error) {
      console.error('Authorization error:', error);
      return res.status(500).render('error', {
        message: 'Server error',
        user: req.user
      });
    }
  };
};

// Middleware to attach user info to all requests
const attachUser = async (req, res, next) => {
  try {
    const token = req.cookies.token;
    
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId).select('-password');
      req.user = user;
    }
    
    next();
  } catch (error) {
    // Token is invalid, but we don't want to block the request
    next();
  }
};

module.exports = {
  isAuthenticated,
  isAdmin,
  isOwnerOrAdmin,
  attachUser
};