const express      = require('express');
const db           = require('../db');
const authenticate = require('../middleware/auth');
const { requireRole } = require('../middleware/auth');
const router       = express.Router();

// ── POST /api/reviews — submit review ─────────────
router.post('/', authenticate, async (req, res) => {
    const { book_id, rating, review_text } = req.body;
    if (!book_id || !rating) return res.status(400).json({ success: false, message: 'book_id and rating required' });
    if (rating < 1 || rating > 5) return res.status(400).json({ success: false, message: 'Rating must be 1–5' });

    try {
        // User must have borrowed this book
        const [[borrowed]] = await db.query(
            "SELECT t.transaction_id FROM transaction t JOIN book_copy bc ON t.copy_id=bc.copy_id WHERE bc.book_id=? AND t.user_id=? AND t.status='returned' LIMIT 1",
            [book_id, req.user.user_id]
        );
        if (!borrowed) return res.status(403).json({ success: false, message: 'You can only review books you have borrowed and returned' });

        const [result] = await db.query(
            'INSERT INTO review (book_id, user_id, rating, review_text, is_approved) VALUES (?,?,?,?,0)',
            [book_id, req.user.user_id, rating, review_text || null]
        );
        res.status(201).json({ success: true, review_id: result.insertId, message: 'Review submitted and pending approval' });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY')
            return res.status(409).json({ success: false, message: 'You have already reviewed this book' });
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ── GET /api/reviews/book/:id ─────────────────────
router.get('/book/:id', async (req, res) => {
    try {
        const [reviews] = await db.query(`
            SELECT r.review_id, r.rating, r.review_text, r.created_at, u.name AS reviewer
            FROM review r JOIN user u ON r.user_id = u.user_id
            WHERE r.book_id = ? AND r.is_approved = 1
            ORDER BY r.created_at DESC`, [req.params.id]
        );
        res.json({ success: true, reviews });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ── GET /api/reviews/pending — admin ─────────────
router.get('/pending', authenticate, requireRole('admin', 'librarian'), async (req, res) => {
    try {
        const [reviews] = await db.query(`
            SELECT r.review_id, r.rating, r.review_text, r.created_at,
                   u.name AS reviewer, u.email, b.title AS book_title
            FROM review r
            JOIN user u ON r.user_id = u.user_id
            JOIN book b ON r.book_id = b.book_id
            WHERE r.is_approved = 0
            ORDER BY r.created_at ASC`
        );
        res.json({ success: true, reviews });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ── PUT /api/reviews/:id/approve — admin ──────────
router.put('/:id/approve', authenticate, requireRole('admin', 'librarian'), async (req, res) => {
    try {
        const [[review]] = await db.query('SELECT * FROM review WHERE review_id=?', [req.params.id]);
        if (!review) return res.status(404).json({ success: false, message: 'Review not found' });

        await db.query(
            'UPDATE review SET is_approved=1, approved_by=?, updated_at=NOW() WHERE review_id=?',
            [req.user.user_id, req.params.id]
        );

        // Recalculate avg rating
        await db.query(`
            UPDATE book SET average_rating=(
                SELECT ROUND(AVG(rating),2) FROM review WHERE book_id=? AND is_approved=1
            ) WHERE book_id=?`, [review.book_id, review.book_id]
        );

        res.json({ success: true, message: 'Review approved' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ── DELETE /api/reviews/:id — admin ──────────────
router.delete('/:id', authenticate, requireRole('admin'), async (req, res) => {
    try {
        await db.query('DELETE FROM review WHERE review_id=?', [req.params.id]);
        res.json({ success: true, message: 'Review deleted' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;
