const express      = require('express');
const db           = require('../db');
const authenticate = require('../middleware/auth');
const router       = express.Router();

// ── POST /api/reservations — create reservation ───
router.post('/', authenticate, async (req, res) => {
    const { book_id } = req.body;
    if (!book_id) return res.status(400).json({ success: false, message: 'book_id required' });

    try {
        // Check book exists
        const [[book]] = await db.query('SELECT book_id, available_copies FROM book WHERE book_id=?', [book_id]);
        if (!book) return res.status(404).json({ success: false, message: 'Book not found' });

        // Check if already reserved/active
        const [[existing]] = await db.query(
            "SELECT reservation_id FROM reservation WHERE book_id=? AND user_id=? AND status IN ('pending','notified')",
            [book_id, req.user.user_id]
        );
        if (existing) return res.status(409).json({ success: false, message: 'You already have an active reservation for this book' });

        // Check if user already has this book borrowed
        const [[borrowed]] = await db.query(
            "SELECT t.transaction_id FROM transaction t JOIN book_copy bc ON t.copy_id=bc.copy_id WHERE bc.book_id=? AND t.user_id=? AND t.status IN ('active','overdue')",
            [book_id, req.user.user_id]
        );
        if (borrowed) return res.status(409).json({ success: false, message: 'You currently have this book borrowed' });

        // Get next queue position
        const [[{ max_pos }]] = await db.query(
            "SELECT COALESCE(MAX(queue_position), 0) AS max_pos FROM reservation WHERE book_id=? AND status IN ('pending','notified')",
            [book_id]
        );
        const queuePos = max_pos + 1;

        const expiryDate = new Date();
        expiryDate.setDate(expiryDate.getDate() + 30);

        const [result] = await db.query(
            "INSERT INTO reservation (book_id, user_id, queue_position, status, expiry_date) VALUES (?,?,?,'pending',?)",
            [book_id, req.user.user_id, queuePos, expiryDate.toISOString().slice(0, 10)]
        );

        // Notification
        await db.query(
            "INSERT INTO notification (user_id, type, title, message, related_id, related_type, is_sent, sent_via) VALUES (?,'system','Reservation Confirmed','Your reservation has been placed. Queue position: '+?+'.', ?,'reservation',1,'in_app')",
            [req.user.user_id, queuePos, result.insertId]
        );

        res.status(201).json({
            success: true,
            message: 'Reservation created',
            reservation_id: result.insertId,
            queue_position: queuePos
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ── GET /api/reservations/me — user's reservations ─
router.get('/me', authenticate, async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT r.reservation_id, r.queue_position, r.status,
                   r.reservation_date, r.expiry_date, r.notified_at,
                   b.book_id, b.title, b.isbn, b.cover_image_url,
                   GROUP_CONCAT(DISTINCT a.name SEPARATOR ', ') AS authors
            FROM reservation r
            JOIN book b ON r.book_id = b.book_id
            LEFT JOIN book_author ba ON b.book_id = ba.book_id
            LEFT JOIN author      a  ON ba.author_id = a.author_id
            WHERE r.user_id = ?
            GROUP BY r.reservation_id
            ORDER BY r.reservation_date DESC`, [req.user.user_id]
        );
        res.json({ success: true, reservations: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ── DELETE /api/reservations/:id — cancel ─────────
router.delete('/:id', authenticate, async (req, res) => {
    try {
        const [[res_rec]] = await db.query('SELECT * FROM reservation WHERE reservation_id=?', [req.params.id]);
        if (!res_rec) return res.status(404).json({ success: false, message: 'Reservation not found' });
        if (res_rec.user_id !== req.user.user_id && req.user.role === 'member')
            return res.status(403).json({ success: false, message: 'Not authorized' });

        await db.query(
            "UPDATE reservation SET status='cancelled', cancelled_at=NOW(), updated_at=NOW() WHERE reservation_id=?",
            [req.params.id]
        );
        res.json({ success: true, message: 'Reservation cancelled' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;
