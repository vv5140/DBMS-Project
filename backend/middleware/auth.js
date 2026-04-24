const jwt = require('jsonwebtoken');

module.exports = function authenticate(req, res, next) {
    const header = req.headers['authorization'];
    if (!header) return res.status(401).json({ success: false, message: 'No token provided' });

    const token = header.split(' ')[1];
    if (!token) return res.status(401).json({ success: false, message: 'Malformed authorization header' });

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;   // { user_id, email, role }
        next();
    } catch (err) {
        return res.status(401).json({ success: false, message: 'Invalid or expired token' });
    }
};

// Role-based guard factory
module.exports.requireRole = (...roles) => (req, res, next) => {
    if (!req.user) return res.status(401).json({ success: false, message: 'Unauthenticated' });
    if (!roles.includes(req.user.role))
        return res.status(403).json({ success: false, message: 'Forbidden: insufficient permissions' });
    next();
};
