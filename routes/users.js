const express = require('express');
const User = require('../models/User');
const { isAuthenticated, attachUser } = require('../middleware/auth');

const router = express.Router();

// Apply attachUser middleware to all routes
router.use(attachUser);

// Get user profile
router.get('/profile', isAuthenticated, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('articles')
      .select('-password');
    
    res.render('users/profile', {
      title: 'My Profile',
      user,
      profileUser: user
    });
  } catch (error) {
    console.error('Error loading profile:', error);
    res.render('error', {
      message: 'Error loading profile',
      user: req.user
    });
  }
});

// Get public user profile
router.get('/:id', async (req, res) => {
  try {
    const profileUser = await User.findById(req.params.id)
      .populate('articles')
      .select('-password');
    
    if (!profileUser) {
      return res.status(404).render('error', {
        message: 'User not found',
        user: req.user || null
      });
    }
    
    res.render('users/profile', {
      title: `${profileUser.username}'s Profile`,
      user: req.user || null,
      profileUser
    });
  } catch (error) {
    console.error('Error loading user profile:', error);
    res.render('error', {
      message: 'Error loading user profile',
      user: req.user || null
    });
  }
});

module.exports = router;