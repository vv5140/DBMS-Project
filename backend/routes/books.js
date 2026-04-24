const express       = require('express');
const { body, query, param, validationResult } = require('express-validator');
const db            = require('../db');
const authenticate  = require('../middleware/auth');
const { requireRole } = require('../middleware/auth');
const router        = express.Router();

// ── GET /api/books — search / list ────────────────
router.get('/', async (req, res) => {
    try {
        const { q, author, category, page = 1, limit = 12 } = req.query;
        const offset = (parseInt(page) - 1) * parseInt(limit);
        let whereClauses = [];
        let params = [];

        if (q) {
            whereClauses.push('(b.title LIKE ? OR b.isbn = ?)');
            params.push(`%${q}%`, q);
        }
        if (author) {
            whereClauses.push('a.name LIKE ?');
            params.push(`%${author}%`);
        }
        if (category) {
            whereClauses.push('c.name LIKE ?');
            params.push(`%${category}%`);
        }

        const whereSQL = whereClauses.length ? 'WHERE ' + whereClauses.join(' AND ') : '';

        const sql = `
            SELECT DISTINCT
                b.book_id, b.isbn, b.title, b.publication_year,
                b.available_copies, b.total_copies, b.average_rating,
                b.cover_image_url, b.language, b.page_count,
                p.name AS publisher,
                GROUP_CONCAT(DISTINCT a.name ORDER BY ba.author_order SEPARATOR ', ') AS authors,
                GROUP_CONCAT(DISTINCT c.name SEPARATOR ', ') AS categories
            FROM book b
            LEFT JOIN publisher     p    ON b.publisher_id = p.publisher_id
            LEFT JOIN book_author   ba   ON b.book_id = ba.book_id
            LEFT JOIN author        a    ON ba.author_id = a.author_id
            LEFT JOIN book_category bcat ON b.book_id = bcat.book_id
            LEFT JOIN category      c    ON bcat.category_id = c.category_id
            ${whereSQL}
            GROUP BY b.book_id
            ORDER BY b.title
            LIMIT ? OFFSET ?`;

        params.push(parseInt(limit), offset);
        const [books] = await db.query(sql, params);

        // Count total for pagination
        const countSQL = `
            SELECT COUNT(DISTINCT b.book_id) AS total
            FROM book b
            LEFT JOIN book_author   ba   ON b.book_id = ba.book_id
            LEFT JOIN author        a    ON ba.author_id = a.author_id
            LEFT JOIN book_category bcat ON b.book_id = bcat.book_id
            LEFT JOIN category      c    ON bcat.category_id = c.category_id
            ${whereSQL}`;
        const [countRow] = await db.query(countSQL, params.slice(0, -2));

        res.json({ success: true, books, total: countRow[0].total, page: parseInt(page), limit: parseInt(limit) });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ── GET /api/books/:id — book detail ─────────────
router.get('/:id', async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT b.*,
                p.name AS publisher_name,
                GROUP_CONCAT(DISTINCT a.name ORDER BY ba.author_order SEPARATOR ', ') AS authors,
                GROUP_CONCAT(DISTINCT c.name SEPARATOR ', ') AS categories
            FROM book b
            LEFT JOIN publisher     p    ON b.publisher_id = p.publisher_id
            LEFT JOIN book_author   ba   ON b.book_id = ba.book_id
            LEFT JOIN author        a    ON ba.author_id = a.author_id
            LEFT JOIN book_category bcat ON b.book_id = bcat.book_id
            LEFT JOIN category      c    ON bcat.category_id = c.category_id
            WHERE b.book_id = ?
            GROUP BY b.book_id`, [req.params.id]);

        if (rows.length === 0) return res.status(404).json({ success: false, message: 'Book not found' });

        // Fetch approved reviews for this book
        const [reviews] = await db.query(`
            SELECT r.review_id, r.rating, r.review_text, r.created_at, u.name AS reviewer
            FROM review r JOIN user u ON r.user_id = u.user_id
            WHERE r.book_id = ? AND r.is_approved = 1
            ORDER BY r.created_at DESC`, [req.params.id]);

        res.json({ success: true, book: { ...rows[0], reviews } });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ── POST /api/books — add book (admin/librarian) ──
router.post('/', authenticate, requireRole('admin', 'librarian'), [
    body('isbn').notEmpty().trim(),
    body('title').notEmpty().trim(),
    body('publisher_id').optional().isInt(),
    body('total_copies').isInt({ min: 0 })
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

    const { isbn, title, publication_year, publisher_id, description, language, page_count, total_copies } = req.body;
    try {
        const [result] = await db.query(
            `INSERT INTO book (isbn, title, publication_year, publisher_id, description, language, page_count, total_copies, available_copies)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [isbn, title, publication_year || null, publisher_id || null, description || null,
             language || 'English', page_count || null, total_copies, total_copies]
        );
        // Log to audit
        await db.query(
            `INSERT INTO audit_log (user_id, table_name, record_id, action, new_values, ip_address)
             VALUES (?, 'book', ?, 'INSERT', ?, ?)`,
            [req.user.user_id, result.insertId, JSON.stringify({ isbn, title }), req.ip]
        );
        res.status(201).json({ success: true, book_id: result.insertId, message: 'Book added' });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY')
            return res.status(409).json({ success: false, message: 'A book with this ISBN already exists' });
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ── PUT /api/books/:id — update book ─────────────
router.put('/:id', authenticate, requireRole('admin', 'librarian'), async (req, res) => {
    const { title, description, language, page_count, total_copies, publisher_id, cover_image_url } = req.body;
    try {
        const [old] = await db.query('SELECT * FROM book WHERE book_id = ?', [req.params.id]);
        if (old.length === 0) return res.status(404).json({ success: false, message: 'Book not found' });

        await db.query(
            `UPDATE book SET title=?, description=?, language=?, page_count=?,
             total_copies=?, publisher_id=?, cover_image_url=?, updated_at=NOW()
             WHERE book_id=?`,
            [title || old[0].title, description ?? old[0].description, language || old[0].language,
             page_count ?? old[0].page_count, total_copies ?? old[0].total_copies,
             publisher_id ?? old[0].publisher_id, cover_image_url ?? old[0].cover_image_url, req.params.id]
        );

        await db.query(
            `INSERT INTO audit_log (user_id, table_name, record_id, action, old_values, new_values, ip_address)
             VALUES (?, 'book', ?, 'UPDATE', ?, ?, ?)`,
            [req.user.user_id, req.params.id, JSON.stringify(old[0]), JSON.stringify(req.body), req.ip]
        );

        res.json({ success: true, message: 'Book updated' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ── DELETE /api/books/:id ─────────────────────────
router.delete('/:id', authenticate, requireRole('admin'), async (req, res) => {
    try {
        const [result] = await db.query('DELETE FROM book WHERE book_id = ?', [req.params.id]);
        if (result.affectedRows === 0) return res.status(404).json({ success: false, message: 'Book not found' });

        await db.query(
            `INSERT INTO audit_log (user_id, table_name, record_id, action, ip_address)
             VALUES (?, 'book', ?, 'DELETE', ?)`,
            [req.user.user_id, req.params.id, req.ip]
        );
        res.json({ success: true, message: 'Book deleted' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ── GET /api/books/:id/copies ─────────────────────
router.get('/:id/copies', async (req, res) => {
    try {
        const [copies] = await db.query(
            `SELECT copy_id, barcode, availability_status, condition_status, location_shelf
             FROM book_copy WHERE book_id = ?`, [req.params.id]
        );
        res.json({ success: true, copies });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

// ── GET /api/books/categories/all ────────────────
router.get('/categories/all', async (req, res) => {
    try {
        const [cats] = await db.query('SELECT category_id, name, parent_category_id FROM category ORDER BY name');
        res.json({ success: true, categories: cats });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;
