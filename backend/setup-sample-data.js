/**
 * setup-sample-data.js
 * Inserts all sample books, authors, categories, publishers, and copies
 * directly into the database — no MySQL Workbench needed.
 *
 * Usage:
 *   cd "c:\New folder\backend"
 *   node setup-sample-data.js
 */

require('dotenv').config();
const db = require('./db');

async function seed() {
    console.log('🌱 Seeding sample data…\n');

    // ── Publishers ────────────────────────────────────
    console.log('📦 Inserting publishers…');
    await db.query(`
        INSERT IGNORE INTO publisher (publisher_id, name, address, email, phone) VALUES
        (1, 'Penguin Random House', '1745 Broadway, New York, NY 10019', 'contact@penguinrandomhouse.com', '+1-212-782-9000'),
        (2, 'HarperCollins',        '195 Broadway, New York, NY 10007',  'info@harpercollins.com',         '+1-212-207-7000'),
        (3, 'Simon & Schuster',     '1230 Avenue of the Americas, NY',   'contact@simonschuster.com',      '+1-212-698-7000'),
        (4, 'Oxford University Press','Great Clarendon St, Oxford OX2 6DP','info@oup.com',                '+44-1865-556767'),
        (5, 'Scholastic Press',     '557 Broadway, New York, NY 10012',  'contact@scholastic.com',         '+1-212-343-6100')
    `);

    // ── Categories ────────────────────────────────────
    console.log('🗂️  Inserting categories…');
    await db.query(`
        INSERT IGNORE INTO category (category_id, name, description, parent_category_id) VALUES
        (1,  'Fiction',     'Novels and short stories',               NULL),
        (2,  'Non-Fiction', 'Factual and informational books',        NULL),
        (3,  'Science',     'Natural sciences, physics, biology',     2),
        (4,  'Technology',  'Computing, AI, engineering',             2),
        (5,  'History',     'Historical accounts and analysis',       2),
        (6,  'Fantasy',     'Magic, mythical worlds and characters',  1),
        (7,  'Mystery',     'Detective fiction and thrillers',        1),
        (8,  'Self-Help',   'Personal development and motivation',    2),
        (9,  'Biography',   'Life stories of notable individuals',    2),
        (10, 'Children',    'Books for young readers',                NULL)
    `);

    // ── Authors ───────────────────────────────────────
    console.log('✍️  Inserting authors…');
    await db.query(`
        INSERT IGNORE INTO author (author_id, name, biography, nationality, birth_year) VALUES
        (1,  'J.K. Rowling',            'Author of the Harry Potter fantasy series.',       'British',   1965),
        (2,  'George Orwell',           'English novelist, essayist and social critic.',    'British',   1903),
        (3,  'J.R.R. Tolkien',          'Author of The Lord of the Rings.',                 'British',   1892),
        (4,  'Stephen Hawking',         'Theoretical physicist and cosmologist.',            'British',   1942),
        (5,  'Agatha Christie',         'Best-selling mystery writer.',                     'British',   1890),
        (6,  'Yuval Noah Harari',       'Author of Sapiens and Homo Deus.',                 'Israeli',   1976),
        (7,  'Frank Herbert',           'Author of the Dune science fiction series.',       'American',  1920),
        (8,  'Dan Brown',               'Author of thriller novels.',                       'American',  1964),
        (9,  'Gabriel Garcia Marquez',  'Nobel laureate, magical realism novelist.',        'Colombian', 1927),
        (10, 'Malcolm Gladwell',        'Journalist and bestselling non-fiction author.',   'Canadian',  1963)
    `);

    // ── Books ─────────────────────────────────────────
    console.log('📚 Inserting books…');
    await db.query(`
        INSERT IGNORE INTO book (book_id, isbn, title, publication_year, publisher_id, description, language, page_count, total_copies, available_copies, total_checkouts, average_rating) VALUES
        (1,  '9780439708180', 'Harry Potter and the Sorcerer''s Stone',  1997, 1, 'The first book in the Harry Potter series following a young wizard''s journey.',   'English', 309,  5, 5, 12, 4.80),
        (2,  '9780451524935', '1984',                                    1949, 2, 'A chilling dystopian novel about a totalitarian surveillance society.',             'English', 328,  4, 4,  8, 4.90),
        (3,  '9780618640157', 'The Lord of the Rings',                   1954, 1, 'An epic high-fantasy adventure set in the world of Middle-earth.',                 'English',1178,  3, 3,  5, 4.95),
        (4,  '9780553380163', 'A Brief History of Time',                 1988, 2, 'Stephen Hawking explains the cosmos in language for the general reader.',           'English', 212,  3, 3,  4, 4.70),
        (5,  '9780062073488', 'And Then There Were None',                1939, 2, 'Ten strangers are lured to an island and start getting murdered one by one.',       'English', 264,  4, 4,  6, 4.50),
        (6,  '9780062316097', 'Sapiens: A Brief History of Humankind',   2011, 3, 'A sweeping history of the human species from the Stone Age to today.',             'English', 443,  5, 5,  9, 4.75),
        (7,  '9780441013593', 'Dune',                                    1965, 3, 'A science fiction epic set on a desert planet with planetary-scale politics.',     'English', 688,  3, 3,  7, 4.60),
        (8,  '9780307474278', 'The Da Vinci Code',                       2003, 1, 'A fast-paced thriller involving secret societies and hidden history.',              'English', 454,  4, 4,  3, 3.80),
        (9,  '9780060883287', 'One Hundred Years of Solitude',           1967, 2, 'A magical realism masterpiece following seven generations of the Buendia family.', 'English', 417,  2, 2,  2, 4.85),
        (10, '9780316346627', 'The Tipping Point',                       2000, 3, 'How small actions can trigger large social changes.',                               'English', 301,  3, 3,  4, 4.10),
        (11, '9780439064873', 'Harry Potter and the Chamber of Secrets', 1998, 1, 'Harry returns to Hogwarts for his second year and faces a deadly monster.',        'English', 341,  4, 4,  6, 4.60),
        (12, '9780385490818', 'The Handmaid''s Tale',                    1985, 4, 'A dystopian novel about women living under a totalitarian theocracy.',              'English', 311,  3, 3,  3, 4.40),
        (13, '9780743273565', 'The Great Gatsby',                        1925, 2, 'The story of the fabulously wealthy Jay Gatsby and the Jazz Age.',                 'English', 180,  5, 5,  7, 4.20),
        (14, '9780062409850', 'Homo Deus',                               2015, 3, 'A historian looks at what might become of intelligence, consciousness and free will.','English',443, 3, 3,  5, 4.30),
        (15, '9780141439518', 'Pride and Prejudice',                     1813, 4, 'Jane Austen''s timeless romantic novel of manners.',                               'English', 432,  4, 4,  8, 4.70)
    `);

    // ── Book–Author links ─────────────────────────────
    console.log('🔗 Linking books to authors…');
    await db.query(`
        INSERT IGNORE INTO book_author (book_id, author_id, author_order) VALUES
        (1,1,1),(2,2,1),(3,3,1),(4,4,1),(5,5,1),
        (6,6,1),(7,7,1),(8,8,1),(9,9,1),(10,10,1),
        (11,1,1),(12,1,1),(13,2,1),(14,6,1),(15,3,1)
    `);

    // ── Book–Category links ───────────────────────────
    console.log('🏷️  Linking books to categories…');
    await db.query(`
        INSERT IGNORE INTO book_category (book_id, category_id) VALUES
        (1,6),(1,10),(2,1),(2,5),(3,6),(4,3),(5,7),
        (6,2),(6,5),(7,1),(8,7),(9,1),(10,2),(10,8),
        (11,6),(12,1),(13,1),(14,2),(15,1)
    `);

    // ── Book Copies ───────────────────────────────────
    console.log('📋 Inserting book copies…');
    await db.query(`
        INSERT IGNORE INTO book_copy (copy_id, book_id, barcode, availability_status, condition_status, location_shelf, acquisition_date) VALUES
        (1,  1,'LIB-001-A','available','good', 'A-01','2022-01-10'),
        (2,  1,'LIB-001-B','available','good', 'A-01','2022-01-10'),
        (3,  1,'LIB-001-C','available','fair', 'A-01','2020-05-15'),
        (4,  1,'LIB-001-D','available','good', 'A-01','2023-03-20'),
        (5,  1,'LIB-001-E','available','new',  'A-01','2024-01-01'),
        (6,  2,'LIB-002-A','available','good', 'A-02','2021-06-01'),
        (7,  2,'LIB-002-B','available','fair', 'A-02','2019-11-20'),
        (8,  2,'LIB-002-C','available','good', 'A-02','2022-08-14'),
        (9,  2,'LIB-002-D','available','new',  'A-02','2024-02-28'),
        (10, 3,'LIB-003-A','available','good', 'B-01','2021-03-12'),
        (11, 3,'LIB-003-B','available','fair', 'B-01','2018-07-07'),
        (12, 3,'LIB-003-C','available','new',  'B-01','2024-01-15'),
        (13, 4,'LIB-004-A','available','good', 'B-02','2020-02-20'),
        (14, 4,'LIB-004-B','available','good', 'B-02','2022-05-01'),
        (15, 4,'LIB-004-C','available','fair', 'B-02','2019-09-30'),
        (16, 5,'LIB-005-A','available','good', 'C-01','2021-01-05'),
        (17, 5,'LIB-005-B','available','new',  'C-01','2024-03-01'),
        (18, 5,'LIB-005-C','available','good', 'C-01','2020-06-18'),
        (19, 5,'LIB-005-D','available','fair', 'C-01','2018-12-12'),
        (20, 6,'LIB-006-A','available','new',  'C-02','2024-01-20'),
        (21, 6,'LIB-006-B','available','good', 'C-02','2022-07-07'),
        (22, 6,'LIB-006-C','available','fair', 'C-02','2020-10-10'),
        (23, 6,'LIB-006-D','available','good', 'C-02','2021-11-11'),
        (24, 6,'LIB-006-E','available','new',  'C-02','2023-05-25'),
        (25, 7,'LIB-007-A','available','good', 'D-01','2022-02-14'),
        (26, 7,'LIB-007-B','available','fair', 'D-01','2019-08-20'),
        (27, 7,'LIB-007-C','available','new',  'D-01','2024-02-01'),
        (28, 8,'LIB-008-A','available','good', 'D-02','2021-04-05'),
        (29, 8,'LIB-008-B','available','good', 'D-02','2022-09-09'),
        (30, 8,'LIB-008-C','available','fair', 'D-02','2020-03-17'),
        (31, 8,'LIB-008-D','available','new',  'D-02','2024-01-30'),
        (32, 9,'LIB-009-A','available','good', 'E-01','2021-05-10'),
        (33, 9,'LIB-009-B','available','fair', 'E-01','2019-07-20'),
        (34,10,'LIB-010-A','available','good', 'E-02','2022-03-15'),
        (35,10,'LIB-010-B','available','new',  'E-02','2024-01-05'),
        (36,10,'LIB-010-C','available','good', 'E-02','2020-11-11'),
        (37,11,'LIB-011-A','available','good', 'F-01','2022-02-01'),
        (38,11,'LIB-011-B','available','fair', 'F-01','2020-09-15'),
        (39,11,'LIB-011-C','available','new',  'F-01','2024-02-20'),
        (40,11,'LIB-011-D','available','good', 'F-01','2021-06-30'),
        (41,12,'LIB-012-A','available','good', 'F-02','2021-08-01'),
        (42,12,'LIB-012-B','available','fair', 'F-02','2019-05-10'),
        (43,12,'LIB-012-C','available','new',  'F-02','2023-11-20'),
        (44,13,'LIB-013-A','available','good', 'G-01','2022-04-12'),
        (45,13,'LIB-013-B','available','good', 'G-01','2021-01-18'),
        (46,13,'LIB-013-C','available','fair', 'G-01','2019-03-25'),
        (47,13,'LIB-013-D','available','new',  'G-01','2024-03-01'),
        (48,13,'LIB-013-E','available','good', 'G-01','2023-07-07'),
        (49,14,'LIB-014-A','available','good', 'G-02','2022-06-15'),
        (50,14,'LIB-014-B','available','new',  'G-02','2024-01-12'),
        (51,14,'LIB-014-C','available','fair', 'G-02','2020-08-20'),
        (52,15,'LIB-015-A','available','good', 'H-01','2021-09-10'),
        (53,15,'LIB-015-B','available','good', 'H-01','2022-12-05'),
        (54,15,'LIB-015-C','available','fair', 'H-01','2019-04-18'),
        (55,15,'LIB-015-D','available','new',  'H-01','2024-02-14')
    `);

    // ── Approved Reviews ──────────────────────────────
    console.log('⭐ Inserting sample reviews…');

    // Find admin user_id to use as approved_by
    const [[adminUser]] = await db.query("SELECT user_id FROM user WHERE role='admin' LIMIT 1");
    const [[alice]]     = await db.query("SELECT user_id FROM user WHERE email='alice@example.com' LIMIT 1");
    const [[bob]]       = await db.query("SELECT user_id FROM user WHERE email='bob@example.com' LIMIT 1");

    if (adminUser && alice && bob) {
        const reviews = [
            [1, alice.user_id,  5, 'Absolutely magical! A timeless classic that everyone should read.', 1, adminUser.user_id],
            [1, bob.user_id,    4, 'Great story but felt too simple for adults. Still very enjoyable.', 1, adminUser.user_id],
            [2, alice.user_id,  5, 'Chilling and incredibly relevant to the modern world.',             1, adminUser.user_id],
            [3, bob.user_id,    5, 'An epic journey like no other. World-building beyond compare.',     1, adminUser.user_id],
            [6, alice.user_id,  5, 'Changed the way I think about human history. Mind-blowing.',       1, adminUser.user_id],
            [7, bob.user_id,    4, 'Dense but extremely rewarding. A true sci-fi masterpiece.',        1, adminUser.user_id],
        ];
        for (const [book_id, user_id, rating, review_text, is_approved, approved_by] of reviews) {
            await db.query(
                `INSERT IGNORE INTO review (book_id, user_id, rating, review_text, is_approved, approved_by)
                 VALUES (?,?,?,?,?,?)`,
                [book_id, user_id, rating, review_text, is_approved, approved_by]
            ).catch(() => {}); // Skip if duplicate
        }
    }

    // ── Notifications ─────────────────────────────────
    console.log('🔔 Inserting sample notifications…');
    if (alice) {
        await db.query(
            `INSERT IGNORE INTO notification (user_id, type, title, message, is_sent, sent_via)
             VALUES (?, 'system', 'Welcome to LibraryMS!', 'Your account is active. Start browsing our catalog!', 1, 'in_app')`,
            [alice.user_id]
        ).catch(() => {});
    }
    if (bob) {
        await db.query(
            `INSERT IGNORE INTO notification (user_id, type, title, message, is_sent, sent_via)
             VALUES (?, 'system', 'Welcome to LibraryMS!', 'Your account is active. Browse and borrow books today!', 1, 'in_app')`,
            [bob.user_id]
        ).catch(() => {});
    }

    console.log('');
    console.log('✅ Sample data seeded successfully!');
    console.log('');
    console.log('  📚 15 books inserted');
    console.log('  📋 55 book copies inserted');
    console.log('  ✍️  10 authors inserted');
    console.log('  🗂️  10 categories inserted');
    console.log('  📦  5 publishers inserted');
    console.log('  ⭐  sample reviews inserted');
    console.log('');
    console.log('👉 Refresh http://localhost:3000/catalog.html to see all books!');

    process.exit(0);
}

seed().catch(err => {
    console.error('\n❌ Error seeding data:', err.message);
    console.error('   Make sure the database schema was imported first.');
    process.exit(1);
});
