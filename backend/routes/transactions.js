const express      = require('express');
const db           = require('../db');
const authenticate = require('../middleware/auth');
const { requireRole } = require('../middleware/auth');
const router       = express.Router();

// ── POST /api/transactions/borrow ─────────────────
router.post('/borrow', authenticate, async (req, res) => {
    const { copy_id, days = 14 } = req.body;
    if (!copy_id) return res.status(400).json({ success: false, message: 'copy_id required' });

    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        // Lock copy row
        const [[copy]] = await conn.query(
            'SELECT bc.availability_status, bc.book_id, b.available_copies FROM book_copy bc JOIN book b ON bc.book_id=b.book_id WHERE bc.copy_id=? FOR UPDATE',
            [copy_id]
        );

        if (!copy) { await conn.rollback(); return res.status(404).json({ success: false, message: 'Copy not found' }); }
        if (copy.availability_status !== 'available') {
            await conn.rollback();
            return res.status(409).json({ success: false, message: `Copy is not available (status: ${copy.availability_status})` });
        }

        // Check active loan limit (max 5)
        const [[{ loan_count }]] = await conn.query(
            "SELECT COUNT(*) AS loan_count FROM transaction WHERE user_id=? AND status IN ('active','overdue')",
            [req.user.user_id]
        );
        if (loan_count >= 5) {
            await conn.rollback();
            return res.status(409).json({ success: false, message: 'Maximum active loan limit (5) reached' });
        }

        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + parseInt(days));
        const dueDateStr = dueDate.toISOString().slice(0, 10);

        const [txnResult] = await conn.query(
            "INSERT INTO transaction (copy_id, user_id, issued_by, due_date, status, condition_at_checkout) VALUES (?,?,?,?,'active','good')",
            [copy_id, req.user.user_id, req.user.user_id, dueDateStr]
        );

        await conn.query(
            "UPDATE book_copy SET availability_status='borrowed', updated_at=NOW() WHERE copy_id=?",
            [copy_id]
        );
        await conn.query(
            "UPDATE book SET available_copies=available_copies-1, total_checkouts=total_checkouts+1, updated_at=NOW() WHERE book_id=?",
            [copy.book_id]
        );

        // Notification
        await conn.query(
            "INSERT INTO notification (user_id, type, title, message, related_id, related_type, is_sent, sent_via) VALUES (?,'due_reminder','Book Checked Out',?,?,'transaction',1,'in_app')",
            [req.user.user_id, `Book due on ${dueDateStr}`, txnResult.insertId]
        );

        await conn.commit();
        res.status(201).json({ success: true, message: 'Book borrowed successfully', transaction_id: txnResult.insertId, due_date: dueDateStr });
    } catch (err) {
        await conn.rollback();
        console.error('Borrow error:', err);
        res.status(500).json({ success: false, message: 'Server error' });
    } finally {
        conn.release();
    }
});

// ── POST /api/transactions/return ─────────────────
router.post('/return', authenticate, async (req, res) => {
    const { transaction_id, condition = 'good' } = req.body;
    if (!transaction_id) return res.status(400).json({ success: false, message: 'transaction_id required' });

    const conn = await db.getConnection();
    try {
        await conn.beginTransaction();

        const [[txn]] = await conn.query(
            'SELECT t.*, bc.book_id FROM transaction t JOIN book_copy bc ON t.copy_id=bc.copy_id WHERE t.transaction_id=? FOR UPDATE',
            [transaction_id]
        );

        if (!txn) { await conn.rollback(); return res.status(404).json({ success: false, message: 'Transaction not found' }); }
        if (txn.status === 'returned') { await conn.rollback(); return res.status(409).json({ success: false, message: 'Book already returned' }); }
        if (txn.user_id !== req.user.user_id && !['admin','librarian'].includes(req.user.role)) {
            await conn.rollback();
            return res.status(403).json({ success: false, message: 'Not your transaction' });
        }

        // Calculate fine ($1/day)
        const today = new Date();
        const dueDate = new Date(txn.due_date);
        let fine = 0;
        if (today > dueDate) {
            const diffMs = today - dueDate;
            const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
            fine = diffDays * 1.00;
        }

        await conn.query(
            "UPDATE transaction SET status='returned', return_date=NOW(), returned_to=?, condition_at_return=?, fine_amount=?, updated_at=NOW() WHERE transaction_id=?",
            [req.user.user_id, condition, fine, transaction_id]
        );
        await conn.query("UPDATE book_copy SET availability_status='available', condition_status=?, updated_at=NOW() WHERE copy_id=?", [condition, txn.copy_id]);
        await conn.query("UPDATE book SET available_copies=available_copies+1, updated_at=NOW() WHERE book_id=?", [txn.book_id]);

        if (fine > 0) {
            await conn.query(
                "INSERT INTO notification (user_id, type, title, message, related_id, related_type, is_sent, sent_via) VALUES (?,'fine_notice','Fine Applied',?,?,'transaction',1,'in_app')",
                [txn.user_id, `A fine of $${fine.toFixed(2)} has been applied for late return.`, transaction_id]
            );
        }

        await conn.commit();
        res.json({ success: true, message: 'Book returned successfully', fine_amount: fine });
    } catch (err) {
        await conn.rollback();
        res.status(500).json({ success: false, message: 'Server error' });
    } finally {
        conn.release();
    }
});

// ── GET /api/transactions/user/me ─────────────────
router.get('/user/me', authenticate, async (req, res) => {
    try {
        const [txns] = await db.query(`
            SELECT t.transaction_id, t.status, t.checkout_date, t.due_date,
                   t.return_date, t.fine_amount, t.is_paid, t.renewal_count,
                   b.book_id, b.title, b.isbn, b.cover_image_url, bc.barcode,
                   GROUP_CONCAT(DISTINCT a.name SEPARATOR ', ') AS authors
            FROM transaction t
            JOIN book_copy bc ON t.copy_id = bc.copy_id
            JOIN book      b  ON bc.book_id = b.book_id
            LEFT JOIN book_author ba ON b.book_id = ba.book_id
            LEFT JOIN author      a  ON ba.author_id = a.author_id
            WHERE t.user_id = ?
            GROUP BY t.transaction_id
            ORDER BY t.checkout_date DESC`, [req.user.user_id]
        );
        res.json({ success: true, transactions: txns });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ── GET /api/transactions — all (admin/librarian) ─
router.get('/', authenticate, requireRole('admin', 'librarian'), async (req, res) => {
    try {
        const { status, page = 1, limit = 20 } = req.query;
        const offset = (parseInt(page) - 1) * parseInt(limit);
        let whereSQL = '';
        const params = [];
        if (status) { whereSQL = 'WHERE t.status = ?'; params.push(status); }

        const [txns] = await db.query(`
            SELECT t.transaction_id, t.status, t.checkout_date, t.due_date,
                   t.return_date, t.fine_amount, t.is_paid,
                   u.name AS borrower, u.email, b.title, b.isbn, bc.barcode
            FROM transaction t
            JOIN user      u  ON t.user_id = u.user_id
            JOIN book_copy bc ON t.copy_id = bc.copy_id
            JOIN book      b  ON bc.book_id = b.book_id
            ${whereSQL}
            ORDER BY t.created_at DESC
            LIMIT ? OFFSET ?`,
            [...params, parseInt(limit), offset]
        );
        res.json({ success: true, transactions: txns });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ── POST /api/transactions/:id/renew ─────────────
router.post('/:id/renew', authenticate, async (req, res) => {
    try {
        const [[txn]] = await db.query('SELECT * FROM transaction WHERE transaction_id=?', [req.params.id]);
        if (!txn) return res.status(404).json({ success: false, message: 'Transaction not found' });
        if (txn.user_id !== req.user.user_id) return res.status(403).json({ success: false, message: 'Not authorized' });
        if (txn.renewal_count >= txn.max_renewals) return res.status(409).json({ success: false, message: 'Max renewals reached' });
        if (txn.status === 'returned') return res.status(409).json({ success: false, message: 'Book already returned' });

        const newDue = new Date(txn.due_date);
        newDue.setDate(newDue.getDate() + 14);
        const newDueStr = newDue.toISOString().slice(0, 10);

        await db.query(
            "UPDATE transaction SET due_date=?, renewal_count=renewal_count+1, status='active', updated_at=NOW() WHERE transaction_id=?",
            [newDueStr, req.params.id]
        );
        res.json({ success: true, message: 'Book renewed', new_due_date: newDueStr });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;
