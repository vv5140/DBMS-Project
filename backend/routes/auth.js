const express  = require('express');
const bcrypt   = require('bcrypt');
const jwt      = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const db       = require('../db');
const router   = express.Router();

const SALT_ROUNDS = 10;

// ── POST /api/auth/register ───────────────────────
router.post(
    '/register',
    [
        body('email').isEmail().normalizeEmail(),
        body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
        body('name').trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters')
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

        const { email, password, name } = req.body;
        try {
            const [existing] = await db.query('SELECT user_id FROM user WHERE email = ?', [email]);
            if (existing.length > 0)
                return res.status(409).json({ success: false, message: 'Email already registered' });

            const hash = await bcrypt.hash(password, SALT_ROUNDS);
            const [result] = await db.query(
                'INSERT INTO user (email, name, role, password_hash) VALUES (?, ?, ?, ?)',
                [email, name, 'member', hash]
            );

            const token = jwt.sign(
                { user_id: result.insertId, email, role: 'member' },
                process.env.JWT_SECRET,
                { expiresIn: '7d' }
            );

            res.status(201).json({
                success: true,
                message: 'Registration successful',
                token,
                user: { user_id: result.insertId, email, name, role: 'member' }
            });
        } catch (err) {
            console.error('Register error:', err);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    }
);

// ── POST /api/auth/login ──────────────────────────
router.post(
    '/login',
    [
        body('email').isEmail().normalizeEmail(),
        body('password').notEmpty()
    ],
    async (req, res) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

        const { email, password } = req.body;
        try {
            const [rows] = await db.query(
                'SELECT user_id, email, name, role, password_hash, is_active FROM user WHERE email = ?',
                [email]
            );
            if (rows.length === 0)
                return res.status(401).json({ success: false, message: 'Invalid credentials' });

            const user = rows[0];
            if (!user.is_active)
                return res.status(403).json({ success: false, message: 'Account is disabled' });

            const match = await bcrypt.compare(password, user.password_hash);
            if (!match)
                return res.status(401).json({ success: false, message: 'Invalid credentials' });

            const token = jwt.sign(
                { user_id: user.user_id, email: user.email, role: user.role },
                process.env.JWT_SECRET,
                { expiresIn: '7d' }
            );

            res.json({
                success: true,
                token,
                user: { user_id: user.user_id, email: user.email, name: user.name, role: user.role }
            });
        } catch (err) {
            console.error('Login error:', err);
            res.status(500).json({ success: false, message: 'Server error' });
        }
    }
);

// ── GET /api/auth/me ──────────────────────────────
const authenticate = require('../middleware/auth');
router.get('/me', authenticate, async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT user_id, email, name, role, created_at FROM user WHERE user_id = ?',
            [req.user.user_id]
        );
        if (rows.length === 0) return res.status(404).json({ success: false, message: 'User not found' });
        res.json({ success: true, user: rows[0] });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;
