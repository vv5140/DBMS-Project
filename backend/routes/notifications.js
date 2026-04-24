const express      = require('express');
const db           = require('../db');
const authenticate = require('../middleware/auth');
const router       = express.Router();

// ── GET /api/notifications/me ─────────────────────
router.get('/me', authenticate, async (req, res) => {
    try {
        const [notifications] = await db.query(`
            SELECT notification_id, type, title, message, related_id, related_type,
                   is_read, is_sent, sent_via, read_at, created_at
            FROM notification
            WHERE user_id = ?
            ORDER BY created_at DESC
            LIMIT 50`, [req.user.user_id]
        );
        const [[{ unread_count }]] = await db.query(
            'SELECT COUNT(*) AS unread_count FROM notification WHERE user_id=? AND is_read=0',
            [req.user.user_id]
        );
        res.json({ success: true, notifications, unread_count });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ── PUT /api/notifications/:id/read — mark as read ─
router.put('/:id/read', authenticate, async (req, res) => {
    try {
        await db.query(
            'UPDATE notification SET is_read=1, read_at=NOW() WHERE notification_id=? AND user_id=?',
            [req.params.id, req.user.user_id]
        );
        res.json({ success: true, message: 'Marked as read' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ── PUT /api/notifications/read-all ──────────────
router.put('/read-all', authenticate, async (req, res) => {
    try {
        await db.query(
            'UPDATE notification SET is_read=1, read_at=NOW() WHERE user_id=? AND is_read=0',
            [req.user.user_id]
        );
        res.json({ success: true, message: 'All notifications marked as read' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;
