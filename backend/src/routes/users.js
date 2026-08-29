const express = require('express');
const User = require('../models/User');
const router = express.Router();

// Get all users
router.get('/', async(req, res) => {
    try {
        const users = await User.find().select('-password');

        res.json({
            success: true,
            data: users,
            count: users.length
        });
    } catch (error) {
        console.error('User fetch error:', error);
        res.status(500).json({ success: false, message: 'Server Error' });
    }
});

module.exports = router;