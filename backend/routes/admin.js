const express      = require('express');
const db           = require('../db');
const authenticate = require('../middleware/auth');
const { requireRole } = require('../middleware/auth');
const router       = express.Router();

// All admin routes require authentication + admin/librarian role
router.use(authenticate, requireRole('admin', 'librarian'));

// ── GET /api/admin/stats — dashboard overview ─────
router.get('/stats', async (req, res) => {
    try {
        const [[{ total_books }]]       = await db.query('SELECT COUNT(*) AS total_books FROM book');
        const [[{ total_users }]]       = await db.query("SELECT COUNT(*) AS total_users FROM user WHERE role='member'");
        const [[{ active_loans }]]      = await db.query("SELECT COUNT(*) AS active_loans FROM transaction WHERE status IN ('active','overdue')");
        const [[{ overdue_loans }]]     = await db.query("SELECT COUNT(*) AS overdue_loans FROM transaction WHERE status='overdue'");
        const [[{ total_fines }]]       = await db.query('SELECT COALESCE(SUM(fine_amount),0) AS total_fines FROM transaction WHERE fine_amount > 0');
        const [[{ pending_reviews }]]   = await db.query('SELECT COUNT(*) AS pending_reviews FROM review WHERE is_approved=0');
        const [[{ total_reservations }]]= await db.query("SELECT COUNT(*) AS total_reservations FROM reservation WHERE status IN ('pending','notified')");

        res.json({
            success: true,
            stats: { total_books, total_users, active_loans, overdue_loans, total_fines, pending_reviews, total_reservations }
        });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ── GET /api/admin/audit-log ──────────────────────
router.get('/audit-log', async (req, res) => {
    try {
        const { page = 1, limit = 30 } = req.query;
        const offset = (parseInt(page) - 1) * parseInt(limit);
        const [logs] = await db.query(`
            SELECT al.log_id, al.table_name, al.record_id, al.action,
                   al.old_values, al.new_values, al.ip_address, al.created_at,
                   u.name AS performed_by, u.email
            FROM audit_log al
            LEFT JOIN user u ON al.user_id = u.user_id
            ORDER BY al.created_at DESC
            LIMIT ? OFFSET ?`, [parseInt(limit), offset]
        );
        res.json({ success: true, logs });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ── GET /api/admin/users ──────────────────────────
router.get('/users', async (req, res) => {
    try {
        const [users] = await db.query(`
            SELECT u.user_id, u.email, u.name, u.role, u.is_active, u.created_at,
                   COUNT(DISTINCT t.transaction_id) AS total_borrows,
                   SUM(CASE WHEN t.status IN ('active','overdue') THEN 1 ELSE 0 END) AS active_borrows,
                   COALESCE(SUM(t.fine_amount),0) AS total_fines
            FROM user u
            LEFT JOIN transaction t ON u.user_id = t.user_id
            GROUP BY u.user_id
            ORDER BY u.created_at DESC`
        );
        res.json({ success: true, users });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ── PUT /api/admin/users/:id/toggle ──────────────
router.put('/users/:id/toggle', requireRole('admin'), async (req, res) => {
    try {
        await db.query('UPDATE user SET is_active = NOT is_active WHERE user_id=?', [req.params.id]);
        res.json({ success: true, message: 'User status toggled' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ── GET /api/admin/overdue ────────────────────────
router.get('/overdue', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM v_overdue_transactions ORDER BY days_overdue DESC');
        res.json({ success: true, overdue: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ── POST /api/admin/books/:id/copies — add copy ───
router.post('/books/:id/copies', async (req, res) => {
    const { barcode, condition_status = 'new', location_shelf, acquisition_date } = req.body;
    try {
        const [result] = await db.query(
            'INSERT INTO book_copy (book_id, barcode, availability_status, condition_status, location_shelf, acquisition_date) VALUES (?,?,\'available\',?,?,?)',
            [req.params.id, barcode || null, condition_status, location_shelf || null, acquisition_date || null]
        );
        await db.query('UPDATE book SET total_copies=total_copies+1, available_copies=available_copies+1 WHERE book_id=?', [req.params.id]);
        res.status(201).json({ success: true, copy_id: result.insertId, message: 'Copy added' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ── POST /api/admin/transactions/:id/waive-fine ───
router.post('/transactions/:id/waive-fine', requireRole('admin'), async (req, res) => {
    const { reason } = req.body;
    try {
        await db.query(
            "UPDATE transaction SET fine_amount=0, is_paid=1, payment_method='waived', waived_by=?, waived_reason=? WHERE transaction_id=?",
            [req.user.user_id, reason || 'Admin waiver', req.params.id]
        );
        res.json({ success: true, message: 'Fine waived' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;
