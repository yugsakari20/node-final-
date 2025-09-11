const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const User = require('../models/User');

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

// Register page
exports.getRegister = (req, res) => {
  res.render('auth/register', { 
    title: 'Register',
    user: req.user || null,
    errors: [],
    formData: {}
  });
};

// Register user
exports.postRegister = async (req, res) => {
  try {
    const errors = validationResult(req);
    
    if (!errors.isEmpty()) {
      return res.render('auth/register', {
        title: 'Register',
        user: req.user || null,
        errors: errors.array(),
        formData: req.body
      });
    }
    
    const { username, email, password, role } = req.body;
    
    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ email }, { username }]
    });
    
    if (existingUser) {
      return res.render('auth/register', {
        title: 'Register',
        user: req.user || null,
        errors: [{ msg: 'User with this email or username already exists' }],
        formData: req.body
      });
    }
    
    // Create new user
    const newUser = new User({
      username,
      email,
      password,
      role: role || 'user'
    });
    
    await newUser.save();
    
    // Generate token and set cookie
    const token = generateToken(newUser._id);
    res.cookie('token', token, {
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      secure: process.env.NODE_ENV === 'production'
    });
    
    res.redirect('/articles');
  } catch (error) {
    console.error('Registration error:', error);
    res.render('auth/register', {
      title: 'Register',
      user: req.user || null,
      errors: [{ msg: 'Registration failed. Please try again.' }],
      formData: req.body
    });
  }
};

// Login page
exports.getLogin = (req, res) => {
  res.render('auth/login', { 
    title: 'Login',
    user: req.user || null,
    errors: [],
    formData: {}
  });
};

// Login user
exports.postLogin = async (req, res) => {
  try {
    const errors = validationResult(req);
    
    if (!errors.isEmpty()) {
      return res.render('auth/login', {
        title: 'Login',
        user: req.user || null,
        errors: errors.array(),
        formData: req.body
      });
    }
    
    const { email, password } = req.body;
    
    // Find user
    const user = await User.findOne({ email });
    
    if (!user) {
      return res.render('auth/login', {
        title: 'Login',
        user: req.user || null,
        errors: [{ msg: 'Invalid email or password' }],
        formData: req.body
      });
    }
    
    // Check password
    const isMatch = await user.comparePassword(password);
    
    if (!isMatch) {
      return res.render('auth/login', {
        title: 'Login',
        user: req.user || null,
        errors: [{ msg: 'Invalid email or password' }],
        formData: req.body
      });
    }
    
    // Generate token and set cookie
    const token = generateToken(user._id);
    res.cookie('token', token, {
      httpOnly: true,
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      secure: process.env.NODE_ENV === 'production'
    });
    
    res.redirect('/articles');
  } catch (error) {
    console.error('Login error:', error);
    res.render('auth/login', {
      title: 'Login',
      user: req.user || null,
      errors: [{ msg: 'Login failed. Please try again.' }],
      formData: req.body
    });
  }
};

// Logout user
exports.logout = (req, res) => {
  res.clearCookie('token');
  res.redirect('/');
};