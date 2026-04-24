/**
 * setup-admin.js
 * Creates the admin and sample users directly in the database.
 * Run this if you skipped importing sample_data.sql
 *
 * Usage:
 *   cd "c:\New folder\backend"
 *   node setup-admin.js
 */

require('dotenv').config();
const bcrypt = require('bcrypt');
const db     = require('./db');

async function setup() {
    const hash = await bcrypt.hash('Pass@123', 10);
    console.log('🔑 Hashing passwords…');

    const users = [
        ['admin@library.com',     'Admin User',      'admin',     hash],
        ['librarian@library.com', 'Jane Librarian',  'librarian', hash],
        ['alice@example.com',     'Alice Johnson',   'member',    hash],
        ['bob@example.com',       'Bob Smith',       'member',    hash],
        ['carol@example.com',     'Carol White',     'member',    hash],
        ['david@example.com',     'David Brown',     'member',    hash],
        ['eve@example.com',       'Eve Martinez',    'member',    hash],
    ];

    for (const [email, name, role, password_hash] of users) {
        try {
            await db.query(
                'INSERT INTO user (email, name, role, password_hash) VALUES (?,?,?,?) ON DUPLICATE KEY UPDATE password_hash=?, name=?, role=?',
                [email, name, role, password_hash, password_hash, name, role]
            );
            console.log(`  ✅ ${role.padEnd(10)} ${email}`);
        } catch (err) {
            console.log(`  ⚠️  Skipped ${email}: ${err.message}`);
        }
    }

    console.log('');
    console.log('All done! You can now log in with:');
    console.log('  Admin:     admin@library.com     / Pass@123');
    console.log('  Member:    alice@example.com     / Pass@123');
    console.log('  (or your own registered account)');

    process.exit(0);
}

setup().catch(err => {
    console.error('❌ Error:', err.message);
    process.exit(1);
});
