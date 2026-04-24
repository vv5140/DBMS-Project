/**
 * reset-passwords.js
 * Run this ONCE to fix all sample-data user passwords.
 * 
 * Usage:
 *   cd "c:\New folder\backend"
 *   node reset-passwords.js
 */

require('dotenv').config();
const bcrypt = require('bcrypt');
const db     = require('./db');

async function resetPasswords() {
    const password = 'Pass@123';
    const hash = await bcrypt.hash(password, 10);

    console.log('🔑 Generated hash for "Pass@123":', hash);

    const [result] = await db.query(
        'UPDATE user SET password_hash = ?',
        [hash]
    );

    console.log(`✅ Updated passwords for ${result.affectedRows} users.`);
    console.log('');
    console.log('All accounts now use the password: Pass@123');
    console.log('');
    console.log('  Admin:     admin@library.com     / Pass@123');
    console.log('  Librarian: librarian@library.com / Pass@123');
    console.log('  Member:    alice@example.com     / Pass@123');
    console.log('  Member:    bob@example.com       / Pass@123');
    console.log('  (and all other sample users)');

    process.exit(0);
}

resetPasswords().catch(err => {
    console.error('❌ Error:', err.message);
    process.exit(1);
});
