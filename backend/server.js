const express   = require('express');
const cors      = require('cors');
const path      = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ────────────────────────────────────
app.use(cors({
    origin: '*',           // Tighten in production
    methods: ['GET','POST','PUT','DELETE','PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve frontend from /frontend at root
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// ── Routes ────────────────────────────────────────
app.use('/api/auth',          require('./routes/auth'));
app.use('/api/books',         require('./routes/books'));
app.use('/api/transactions',  require('./routes/transactions'));
app.use('/api/reservations',  require('./routes/reservations'));
app.use('/api/reviews',       require('./routes/reviews'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/admin',         require('./routes/admin'));

// ── Health check ──────────────────────────────────
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
});

// ── 404 handler ───────────────────────────────────
app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Route not found' });
});

// ── Global error handler ──────────────────────────
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ success: false, message: 'Internal server error', error: err.message });
});

app.listen(PORT, () => {
    console.log(`🚀  Library API running on http://localhost:${PORT}`);
});
