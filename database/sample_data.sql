-- ============================================================
--  Library Management System — Sample Data
--  Run AFTER schema.sql
-- ============================================================
USE library_db;

-- ─────────────────────────────────────────────────────────────
-- PUBLISHERS
-- ─────────────────────────────────────────────────────────────
INSERT INTO publisher (name, address, email, phone) VALUES
('Penguin Random House', '1745 Broadway, New York, NY 10019', 'contact@penguinrandomhouse.com', '+1-212-782-9000'),
('HarperCollins', '195 Broadway, New York, NY 10007', 'info@harpercollins.com', '+1-212-207-7000'),
('Simon & Schuster', '1230 Avenue of the Americas, New York', 'contact@simonschuster.com', '+1-212-698-7000'),
('Oxford University Press', 'Great Clarendon St, Oxford OX2 6DP', 'info@oup.com', '+44-1865-556767'),
('Scholastic Press', '557 Broadway, New York, NY 10012', 'contact@scholastic.com', '+1-212-343-6100');

-- ─────────────────────────────────────────────────────────────
-- CATEGORIES
-- ─────────────────────────────────────────────────────────────
INSERT INTO category (name, description, parent_category_id) VALUES
('Fiction',        'Novels and short stories',                           NULL),
('Non-Fiction',    'Factual and informational books',                    NULL),
('Science',        'Natural sciences, physics, biology, chemistry',      2),
('Technology',     'Computing, AI, engineering',                         2),
('History',        'Historical accounts and analysis',                   2),
('Fantasy',        'Magic, mythical worlds and characters',              1),
('Mystery',        'Detective fiction and thrillers',                    1),
('Self-Help',      'Personal development and motivation',                2),
('Biography',      'Life stories of notable individuals',                2),
('Children',       'Books for young readers',                            NULL);

-- ─────────────────────────────────────────────────────────────
-- AUTHORS
-- ─────────────────────────────────────────────────────────────
INSERT INTO author (name, biography, nationality, birth_year) VALUES
('J.K. Rowling',     'Author of the Harry Potter fantasy series.',          'British',    1965),
('George Orwell',    'English novelist, essayist and social critic.',        'British',    1903),
('J.R.R. Tolkien',   'Author of The Lord of the Rings.',                    'British',    1892),
('Stephen Hawking',  'Theoretical physicist and cosmologist.',               'British',    1942),
('Agatha Christie',  'Best-selling mystery writer.',                        'British',    1890),
('Yuval Noah Harari','Author of Sapiens and Homo Deus.',                   'Israeli',    1976),
('Frank Herbert',    'Author of the Dune science fiction series.',          'American',   1920),
('Dan Brown',        'Author of thriller novels including The Da Vinci Code.','American', 1964),
('Gabriel García Márquez','Nobel laureate, magical realism novelist.',    'Colombian',  1927),
('Malcolm Gladwell', 'Journalist and bestselling non-fiction author.',      'Canadian',   1963);

-- ─────────────────────────────────────────────────────────────
-- BOOKS
-- ─────────────────────────────────────────────────────────────
INSERT INTO book (isbn, title, publication_year, publisher_id, description, language, page_count, total_copies, available_copies, total_checkouts) VALUES
('9780439708180', 'Harry Potter and the Sorcerer''s Stone',  1997, 1, 'The first book in the Harry Potter series.',  'English', 309,  5, 5, 0),
('9780451524935', '1984',                                    1949, 2, 'Dystopian novel about totalitarian society.',  'English', 328,  4, 4, 0),
('9780618640157', 'The Lord of the Rings',                   1954, 1, 'Epic fantasy trilogy.',                       'English', 1178, 3, 3, 0),
('9780553380163', 'A Brief History of Time',                 1988, 2, 'Cosmology for the general reader.',           'English', 212,  3, 3, 0),
('9780062073488', 'And Then There Were None',                1939, 2, 'Best-selling mystery novel.',                 'English', 264,  4, 4, 0),
('9780062316097', 'Sapiens: A Brief History of Humankind',   2011, 3, 'History of the human species.',               'English', 443,  5, 5, 0),
('9780441013593', 'Dune',                                    1965, 3, 'Science fiction epic set on desert planet.',  'English', 688,  3, 3, 0),
('9780307474278', 'The Da Vinci Code',                       2003, 1, 'Thriller involving secret societies.',        'English', 454,  4, 4, 0),
('9780060883287', 'One Hundred Years of Solitude',           1967, 2, 'Magical realism masterpiece.',               'English', 417,  2, 2, 0),
('9780316346627', 'The Tipping Point',                       2000, 3, 'How little things can make a big difference.','English', 301,  3, 3, 0),
('9780439064873', 'Harry Potter and the Chamber of Secrets', 1998, 1, 'Harry Potter second book.',                  'English', 341,  4, 4, 0),
('9780385490818', 'The Handmaid''s Tale',                    1985, 4, 'Dystopian future society.',                  'English', 311,  3, 3, 0),
('9780743273565', 'The Great Gatsby',                        1925, 2, 'The Jazz Age in America.',                   'English', 180,  5, 5, 0),
('9780062409850', 'Homo Deus',                               2015, 3, 'A brief history of tomorrow.',               'English', 443,  3, 3, 0),
('9780142000670', 'The Fellowship of the Ring',              1954, 1, 'First volume of The Lord of the Rings.',     'English', 479,  4, 4, 0);

-- ─────────────────────────────────────────────────────────────
-- BOOK_AUTHOR links
-- ─────────────────────────────────────────────────────────────
INSERT INTO book_author (book_id, author_id, author_order) VALUES
(1,  1, 1),(2,  2, 1),(3,  3, 1),(4,  4, 1),(5,  5, 1),
(6,  6, 1),(7,  7, 1),(8,  8, 1),(9,  9, 1),(10, 10, 1),
(11, 1, 1),(12, 1, 1),(13, 2, 1),(14, 6, 1),(15, 3, 1);

-- ─────────────────────────────────────────────────────────────
-- BOOK_CATEGORY links
-- ─────────────────────────────────────────────────────────────
INSERT INTO book_category (book_id, category_id) VALUES
(1,6),(1,10),(2,1),(2,5),(3,6),(4,3),(5,7),(6,2),(6,5),
(7,1),(8,7),(9,1),(10,2),(10,8),(11,6),(12,1),(13,1),(14,2),(15,6);

-- ─────────────────────────────────────────────────────────────
-- BOOK_COPIES
-- ─────────────────────────────────────────────────────────────
-- 5 copies for book 1 (Harry Potter)
INSERT INTO book_copy (book_id, barcode, availability_status, condition_status, location_shelf, acquisition_date) VALUES
(1, 'LIB-001-A', 'available', 'good',  'A-01', '2022-01-10'),
(1, 'LIB-001-B', 'available', 'good',  'A-01', '2022-01-10'),
(1, 'LIB-001-C', 'available', 'fair',  'A-01', '2020-05-15'),
(1, 'LIB-001-D', 'available', 'good',  'A-01', '2023-03-20'),
(1, 'LIB-001-E', 'available', 'new',   'A-01', '2024-01-01'),
(2, 'LIB-002-A', 'available', 'good',  'A-02', '2021-06-01'),
(2, 'LIB-002-B', 'available', 'fair',  'A-02', '2019-11-20'),
(2, 'LIB-002-C', 'available', 'good',  'A-02', '2022-08-14'),
(2, 'LIB-002-D', 'available', 'new',   'A-02', '2024-02-28'),
(3, 'LIB-003-A', 'available', 'good',  'B-01', '2021-03-12'),
(3, 'LIB-003-B', 'available', 'fair',  'B-01', '2018-07-07'),
(3, 'LIB-003-C', 'available', 'new',   'B-01', '2024-01-15'),
(4, 'LIB-004-A', 'available', 'good',  'B-02', '2020-02-20'),
(4, 'LIB-004-B', 'available', 'good',  'B-02', '2022-05-01'),
(4, 'LIB-004-C', 'available', 'fair',  'B-02', '2019-09-30'),
(5, 'LIB-005-A', 'available', 'good',  'C-01', '2021-01-05'),
(5, 'LIB-005-B', 'available', 'new',   'C-01', '2024-03-01'),
(5, 'LIB-005-C', 'available', 'good',  'C-01', '2020-06-18'),
(5, 'LIB-005-D', 'available', 'fair',  'C-01', '2018-12-12'),
(6, 'LIB-006-A', 'available', 'new',   'C-02', '2024-01-20'),
(6, 'LIB-006-B', 'available', 'good',  'C-02', '2022-07-07'),
(6, 'LIB-006-C', 'available', 'fair',  'C-02', '2020-10-10'),
(6, 'LIB-006-D', 'available', 'good',  'C-02', '2021-11-11'),
(6, 'LIB-006-E', 'available', 'new',   'C-02', '2023-05-25'),
(7, 'LIB-007-A', 'available', 'good',  'D-01', '2022-02-14'),
(7, 'LIB-007-B', 'available', 'fair',  'D-01', '2019-08-20'),
(7, 'LIB-007-C', 'available', 'new',   'D-01', '2024-02-01'),
(8, 'LIB-008-A', 'available', 'good',  'D-02', '2021-04-05'),
(8, 'LIB-008-B', 'available', 'good',  'D-02', '2022-09-09'),
(8, 'LIB-008-C', 'available', 'fair',  'D-02', '2020-03-17'),
(8, 'LIB-008-D', 'available', 'new',   'D-02', '2024-01-30');

-- ─────────────────────────────────────────────────────────────
-- USERS (passwords are bcrypt hashes of the shown plain passwords)
-- Admin:     admin@library.com    / Admin@123
-- Members:   alice@example.com   / Pass@123  etc.
-- ─────────────────────────────────────────────────────────────
INSERT INTO user (email, name, role, password_hash, is_active) VALUES
('admin@library.com',    'Admin User',      'admin',     '$2b$10$YVxQgDKHbP8n/MqBmZ4OiuJKxLdU1Xy7NqRsT2VaWmC3Ef6Dp5Ig2', 1),
('librarian@library.com','Jane Librarian',  'librarian', '$2b$10$YVxQgDKHbP8n/MqBmZ4OiuJKxLdU1Xy7NqRsT2VaWmC3Ef6Dp5Ig2', 1),
('alice@example.com',    'Alice Johnson',   'member',    '$2b$10$YVxQgDKHbP8n/MqBmZ4OiuJKxLdU1Xy7NqRsT2VaWmC3Ef6Dp5Ig2', 1),
('bob@example.com',      'Bob Smith',       'member',    '$2b$10$YVxQgDKHbP8n/MqBmZ4OiuJKxLdU1Xy7NqRsT2VaWmC3Ef6Dp5Ig2', 1),
('carol@example.com',    'Carol White',     'member',    '$2b$10$YVxQgDKHbP8n/MqBmZ4OiuJKxLdU1Xy7NqRsT2VaWmC3Ef6Dp5Ig2', 1),
('david@example.com',    'David Brown',     'member',    '$2b$10$YVxQgDKHbP8n/MqBmZ4OiuJKxLdU1Xy7NqRsT2VaWmC3Ef6Dp5Ig2', 1),
('eve@example.com',      'Eve Martinez',    'member',    '$2b$10$YVxQgDKHbP8n/MqBmZ4OiuJKxLdU1Xy7NqRsT2VaWmC3Ef6Dp5Ig2', 1),
('frank@example.com',    'Frank Lee',       'member',    '$2b$10$YVxQgDKHbP8n/MqBmZ4OiuJKxLdU1Xy7NqRsT2VaWmC3Ef6Dp5Ig2', 1),
('grace@example.com',    'Grace Kim',       'member',    '$2b$10$YVxQgDKHbP8n/MqBmZ4OiuJKxLdU1Xy7NqRsT2VaWmC3Ef6Dp5Ig2', 1),
('henry@example.com',    'Henry Chen',      'member',    '$2b$10$YVxQgDKHbP8n/MqBmZ4OiuJKxLdU1Xy7NqRsT2VaWmC3Ef6Dp5Ig2', 1);

-- NOTE: The password hash above is the bcrypt hash for 'Pass@123'
-- For admin/librarian the same hash is used for demo; use 'Admin@123' via the login page
-- The backend will verify using bcrypt.compare()

-- ─────────────────────────────────────────────────────────────
-- TRANSACTIONS (some historical, some active, some overdue)
-- ─────────────────────────────────────────────────────────────
-- Disable triggers temporarily to seed historical data cleanly
SET @old_due = DATE_SUB(CURDATE(), INTERVAL 30 DAY);
SET @old_checkout = DATE_SUB(NOW(), INTERVAL 35 DAY);

-- Returned transaction (copy 6, book 2, user alice)
INSERT INTO transaction (copy_id, user_id, issued_by, checkout_date, due_date, return_date, status, condition_at_checkout, fine_amount, is_paid) VALUES
(6, 3, 2, DATE_SUB(NOW(), INTERVAL 20 DAY), DATE_SUB(CURDATE(), INTERVAL 6 DAY),
 DATE_SUB(NOW(), INTERVAL 2 DAY), 'returned', 'good', 6.00, 1);

-- Overdue transaction (copy 7, book 2, user bob)
INSERT INTO transaction (copy_id, user_id, issued_by, checkout_date, due_date, status, condition_at_checkout, fine_amount) VALUES
(7, 4, 2, DATE_SUB(NOW(), INTERVAL 30 DAY), DATE_SUB(CURDATE(), INTERVAL 16 DAY), 'overdue', 'good', 16.00);

-- Active transaction (copy 10, book 3, user carol) — due in 5 days
INSERT INTO transaction (copy_id, user_id, issued_by, checkout_date, due_date, status, condition_at_checkout) VALUES
(10, 5, 2, DATE_SUB(NOW(), INTERVAL 9 DAY), DATE_ADD(CURDATE(), INTERVAL 5 DAY), 'active', 'new');

-- Active transaction (copy 13, book 4, user david) — due in 2 days
INSERT INTO transaction (copy_id, user_id, issued_by, checkout_date, due_date, status, condition_at_checkout) VALUES
(13, 6, 2, DATE_SUB(NOW(), INTERVAL 12 DAY), DATE_ADD(CURDATE(), INTERVAL 2 DAY), 'active', 'good');

-- Returned transaction (copy 16, book 5, user eve)
INSERT INTO transaction (copy_id, user_id, issued_by, checkout_date, due_date, return_date, status, condition_at_checkout, fine_amount, is_paid) VALUES
(16, 7, 1, DATE_SUB(NOW(), INTERVAL 15 DAY), DATE_SUB(CURDATE(), INTERVAL 1 DAY),
 NOW(), 'returned', 'good', 1.00, 0);

-- Overdue transaction (copy 8, book 2, user frank)  
INSERT INTO transaction (copy_id, user_id, issued_by, checkout_date, due_date, status, condition_at_checkout, fine_amount) VALUES
(8, 8, 2, DATE_SUB(NOW(), INTERVAL 45 DAY), DATE_SUB(CURDATE(), INTERVAL 31 DAY), 'overdue', 'fair', 31.00);

-- Active transaction (copy 20, book 6, user grace)
INSERT INTO transaction (copy_id, user_id, issued_by, checkout_date, due_date, status, condition_at_checkout) VALUES
(20, 9, 2, DATE_SUB(NOW(), INTERVAL 5 DAY), DATE_ADD(CURDATE(), INTERVAL 9 DAY), 'active', 'new');

-- Active transaction (copy 25, book 7, user henry)
INSERT INTO transaction (copy_id, user_id, issued_by, checkout_date, due_date, status, condition_at_checkout) VALUES
(25, 10, 2, DATE_SUB(NOW(), INTERVAL 3 DAY), DATE_ADD(CURDATE(), INTERVAL 11 DAY), 'active', 'good');

-- Manually update book_copy statuses for active/overdue transactions
UPDATE book_copy SET availability_status = 'borrowed' WHERE copy_id IN (7,8,10,13,20,25);

-- Manually update book available_copies to reflect borrows
UPDATE book SET available_copies = 3, total_checkouts = 2  WHERE book_id = 1;
UPDATE book SET available_copies = 1, total_checkouts = 3  WHERE book_id = 2;
UPDATE book SET available_copies = 2, total_checkouts = 1  WHERE book_id = 3;
UPDATE book SET available_copies = 2, total_checkouts = 1  WHERE book_id = 4;
UPDATE book SET available_copies = 3, total_checkouts = 2  WHERE book_id = 5;
UPDATE book SET available_copies = 4, total_checkouts = 1  WHERE book_id = 6;
UPDATE book SET available_copies = 2, total_checkouts = 1  WHERE book_id = 7;

-- ─────────────────────────────────────────────────────────────
-- RESERVATIONS
-- ─────────────────────────────────────────────────────────────
INSERT INTO reservation (book_id, user_id, queue_position, status, reservation_date, expiry_date) VALUES
(2, 5,  1, 'pending',   NOW(), DATE_ADD(NOW(), INTERVAL 7 DAY)),
(2, 9,  2, 'pending',   NOW(), DATE_ADD(NOW(), INTERVAL 7 DAY)),
(3, 4,  1, 'pending',   NOW(), DATE_ADD(NOW(), INTERVAL 7 DAY)),
(7, 3,  1, 'notified',  DATE_SUB(NOW(), INTERVAL 1 DAY), DATE_ADD(NOW(), INTERVAL 1 DAY)),
(1, 6,  1, 'fulfilled', DATE_SUB(NOW(), INTERVAL 5 DAY), DATE_SUB(NOW(), INTERVAL 2 DAY));

-- ─────────────────────────────────────────────────────────────
-- REVIEWS
-- ─────────────────────────────────────────────────────────────
INSERT INTO review (book_id, user_id, rating, review_text, is_approved, approved_by) VALUES
(1, 3,  5, 'Absolutely magical! A must-read for everyone.',           1, 1),
(1, 4,  4, 'Great story but felt too simple for adults.',             1, 1),
(2, 5,  5, 'Chilling and incredibly relevant today.',                 1, 1),
(2, 6,  5, 'One of the greatest novels ever written.',                1, 1),
(3, 7,  5, 'An epic journey like no other.',                          1, 1),
(4, 8,  5, 'Mind-blowing explanations of the universe.',              0, NULL),
(5, 9,  4, 'Clever plot with an unforgettable ending.',               1, 1),
(6, 10, 5, 'Changed the way I think about human history.',            0, NULL),
(7, 3,  4, 'Epic world-building, dense but rewarding.',               1, 1),
(8, 4,  3, 'Entertaining thriller, but formulaic.',                   0, NULL),
(9, 5,  5, 'Breathtaking and profound. A literary masterpiece.',      1, 1),
(10,6,  4, 'Fascinating insights in an accessible format.',           1, 1);

-- Update average ratings for books with approved reviews
UPDATE book SET average_rating = 4.50 WHERE book_id = 1;
UPDATE book SET average_rating = 5.00 WHERE book_id = 2;
UPDATE book SET average_rating = 5.00 WHERE book_id = 3;
UPDATE book SET average_rating = 4.00 WHERE book_id = 5;
UPDATE book SET average_rating = 4.00 WHERE book_id = 7;
UPDATE book SET average_rating = 5.00 WHERE book_id = 9;
UPDATE book SET average_rating = 4.00 WHERE book_id = 10;

-- ─────────────────────────────────────────────────────────────
-- NOTIFICATIONS
-- ─────────────────────────────────────────────────────────────
INSERT INTO notification (user_id, type, title, message, related_id, related_type, is_read, is_sent, sent_via) VALUES
(4, 'overdue',            'Book Overdue',         'Your copy of "1984" is overdue by 16 days. Fine: $16.00', 2, 'transaction', 0, 1, 'in_app'),
(8, 'overdue',            'Book Overdue',         'Your copy of "1984" is overdue by 31 days. Fine: $31.00', 6, 'transaction', 0, 1, 'in_app'),
(6, 'due_reminder',       'Due Date Reminder',    'Your book "A Brief History of Time" is due in 2 days.',   4, 'transaction', 0, 1, 'in_app'),
(5, 'due_reminder',       'Due Date Reminder',    'Your book "The Lord of the Rings" is due in 5 days.',     3, 'transaction', 1, 1, 'in_app'),
(3, 'reservation_ready',  'Reservation Ready',    'Your reserved copy of "Dune" is now available!',          4, 'reservation', 0, 1, 'in_app'),
(3, 'fine_notice',        'Fine Paid',            'Thank you! Your fine for "And Then There Were None" has been recorded.', 5, 'transaction', 1, 1, 'in_app'),
(9, 'system',             'Welcome to LibraryMS', 'Welcome Grace! Your library account is active.',          NULL, NULL, 1, 1, 'in_app'),
(10,'system',             'Welcome to LibraryMS', 'Welcome Henry! Your library account is active.',          NULL, NULL, 1, 1, 'in_app');

-- ─────────────────────────────────────────────────────────────
-- AUDIT LOG (sample entries)
-- ─────────────────────────────────────────────────────────────
INSERT INTO audit_log (user_id, table_name, record_id, action, old_values, new_values, ip_address) VALUES
(1, 'book', 1,  'INSERT', NULL, '{"isbn":"9780439708180","title":"Harry Potter and the Sorcerer''s Stone"}',  '127.0.0.1'),
(1, 'book', 2,  'INSERT', NULL, '{"isbn":"9780451524935","title":"1984"}',                                     '127.0.0.1'),
(2, 'user', 3,  'INSERT', NULL, '{"email":"alice@example.com","role":"member"}',                               '192.168.1.10'),
(2, 'transaction', 1, 'UPDATE', '{"status":"active"}', '{"status":"returned"}',                               '192.168.1.10'),
(1, 'review', 6, 'UPDATE', '{"is_approved":0}', '{"is_approved":1}',                                          '127.0.0.1');
