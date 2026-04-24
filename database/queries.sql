-- ============================================================
--  Library Management System — Complex Queries
--  Run AFTER schema.sql and sample_data.sql
-- ============================================================
USE library_db;

-- ─────────────────────────────────────────────────────────────
-- SECTION 1: JOINS
-- ─────────────────────────────────────────────────────────────

-- Query 1: All books with their authors, publisher, and categories
SELECT
    b.book_id,
    b.isbn,
    b.title,
    b.publication_year,
    p.name                  AS publisher,
    GROUP_CONCAT(DISTINCT a.name  ORDER BY ba.author_order SEPARATOR ', ') AS authors,
    GROUP_CONCAT(DISTINCT c.name  SEPARATOR ', ')                          AS categories,
    b.available_copies,
    b.total_copies,
    b.average_rating
FROM book b
LEFT JOIN publisher    p    ON b.publisher_id  = p.publisher_id
LEFT JOIN book_author  ba   ON b.book_id       = ba.book_id
LEFT JOIN author       a    ON ba.author_id    = a.author_id
LEFT JOIN book_category bc  ON b.book_id       = bc.book_id
LEFT JOIN category     c    ON bc.category_id  = c.category_id
GROUP BY b.book_id, p.name
ORDER BY b.title;

-- Query 2: All books currently borrowed by a specific user (e.g., user_id = 4)
SELECT
    u.name          AS borrower,
    b.title         AS book_title,
    b.isbn,
    bc.barcode,
    t.checkout_date,
    t.due_date,
    t.status,
    DATEDIFF(CURDATE(), t.due_date) AS days_since_due,
    t.fine_amount
FROM transaction t
JOIN user      u  ON t.user_id  = u.user_id
JOIN book_copy bc ON t.copy_id  = bc.copy_id
JOIN book      b  ON bc.book_id = b.book_id
WHERE t.user_id = 4
  AND t.status IN ('active','overdue')
ORDER BY t.due_date;

-- Query 3: Full borrow history for a user with return info
SELECT
    u.name          AS borrower,
    b.title,
    t.checkout_date,
    t.due_date,
    t.return_date,
    t.status,
    t.fine_amount,
    t.is_paid
FROM transaction t
JOIN user      u  ON t.user_id  = u.user_id
JOIN book_copy bc ON t.copy_id  = bc.copy_id
JOIN book      b  ON bc.book_id = b.book_id
WHERE t.user_id = 3
ORDER BY t.checkout_date DESC;

-- Query 4: Books with pending reservations and queue positions
SELECT
    b.title,
    u.name           AS reserved_by,
    r.queue_position,
    r.reservation_date,
    r.status,
    r.expiry_date
FROM reservation r
JOIN book b ON r.book_id = b.book_id
JOIN user u ON r.user_id = u.user_id
WHERE r.status IN ('pending','notified')
ORDER BY b.title, r.queue_position;

-- Query 5: Top 5 most borrowed books with author info
SELECT
    b.title,
    GROUP_CONCAT(a.name SEPARATOR ', ') AS authors,
    b.total_checkouts,
    b.average_rating,
    b.available_copies
FROM book b
JOIN book_author ba ON b.book_id = ba.book_id
JOIN author      a  ON ba.author_id = a.author_id
GROUP BY b.book_id
ORDER BY b.total_checkouts DESC, b.average_rating DESC
LIMIT 5;

-- Query 6: All approved reviews with reviewer name and book title
SELECT
    b.title      AS book,
    u.name       AS reviewer,
    r.rating,
    r.review_text,
    r.created_at,
    approved.name AS approved_by
FROM review r
JOIN book b             ON r.book_id     = b.book_id
JOIN user u             ON r.user_id     = u.user_id
LEFT JOIN user approved ON r.approved_by = approved.user_id
WHERE r.is_approved = 1
ORDER BY b.title, r.created_at DESC;

-- Query 7: Search books by title or author name (parameterized example)
SET @search_term = 'Harry';
SELECT DISTINCT
    b.book_id,
    b.title,
    b.isbn,
    b.available_copies,
    b.average_rating,
    GROUP_CONCAT(DISTINCT a.name ORDER BY ba.author_order SEPARATOR ', ') AS authors
FROM book b
JOIN book_author ba ON b.book_id   = ba.book_id
JOIN author      a  ON ba.author_id = a.author_id
WHERE b.title LIKE CONCAT('%', @search_term, '%')
   OR a.name  LIKE CONCAT('%', @search_term, '%')
GROUP BY b.book_id;

-- ─────────────────────────────────────────────────────────────
-- SECTION 2: CONSTRAINT DEMONSTRATION
-- ─────────────────────────────────────────────────────────────

-- Demonstrate UNIQUE ISBN constraint (will fail):
-- INSERT INTO book (isbn, title, publication_year, publisher_id, total_copies, available_copies)
-- VALUES ('9780439708180', 'Duplicate Book', 2020, 1, 1, 1);
-- ERROR 1062: Duplicate entry '9780439708180' for key 'uq_isbn'

-- Demonstrate CHECK constraint (will fail):
-- INSERT INTO book (isbn, title, publication_year, publisher_id, total_copies, available_copies)
-- VALUES ('9999999999999', 'Bad Copies', 2020, 1, 2, 5);
-- ERROR 3819: Check constraint violated (available_copies > total_copies)

-- ─────────────────────────────────────────────────────────────
-- SECTION 3: VIEWS USAGE
-- ─────────────────────────────────────────────────────────────

-- View overdue transactions
SELECT * FROM v_overdue_transactions;

-- View book availability
SELECT book_id, title, available_copies, total_copies, authors, categories
FROM v_book_availability;

-- View popular books
SELECT book_id, title, total_checkouts, average_rating, authors
FROM v_popular_books
LIMIT 10;

-- ─────────────────────────────────────────────────────────────
-- SECTION 4: CURSOR — Batch Fine Processing
-- ─────────────────────────────────────────────────────────────
DELIMITER //

DROP PROCEDURE IF EXISTS sp_process_overdue_fines //

CREATE PROCEDURE sp_process_overdue_fines(IN fine_per_day DECIMAL(10,2))
BEGIN
    -- Variables
    DECLARE v_done         INT DEFAULT FALSE;
    DECLARE v_txn_id       INT;
    DECLARE v_user_id      INT;
    DECLARE v_days_overdue INT;
    DECLARE v_fine         DECIMAL(10,2);
    DECLARE v_processed    INT DEFAULT 0;

    -- Cursor selects all overdue, unpaid transactions
    DECLARE cur_overdue CURSOR FOR
        SELECT
            transaction_id,
            user_id,
            DATEDIFF(CURDATE(), due_date) AS days_overdue
        FROM transaction
        WHERE status = 'overdue'
          AND is_paid = 0;

    DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = TRUE;

    START TRANSACTION;

    OPEN cur_overdue;

    read_loop: LOOP
        FETCH cur_overdue INTO v_txn_id, v_user_id, v_days_overdue;
        IF v_done THEN
            LEAVE read_loop;
        END IF;

        SET v_fine = v_days_overdue * fine_per_day;

        -- Update fine amount
        UPDATE transaction
        SET fine_amount = v_fine,
            updated_at  = NOW()
        WHERE transaction_id = v_txn_id;

        -- Insert overdue notification if not already sent today
        INSERT IGNORE INTO notification (user_id, type, title, message, related_id, related_type, is_sent, sent_via)
        SELECT v_user_id, 'overdue',
               CONCAT('Overdue Fine Updated'),
               CONCAT('Your overdue fine is now $', v_fine, ' (', v_days_overdue, ' days overdue).'),
               v_txn_id, 'transaction', 1, 'in_app'
        FROM DUAL;

        SET v_processed = v_processed + 1;
    END LOOP;

    CLOSE cur_overdue;

    COMMIT;

    SELECT CONCAT('Processed ', v_processed, ' overdue transactions.') AS result;
END //

DELIMITER ;

-- Execute the stored procedure
CALL sp_process_overdue_fines(1.00);   -- $1.00 fine per day

-- ─────────────────────────────────────────────────────────────
-- SECTION 5: TRANSACTIONS — Concurrency Control with COMMIT/ROLLBACK
-- ─────────────────────────────────────────────────────────────
DELIMITER //

DROP PROCEDURE IF EXISTS sp_borrow_book //

CREATE PROCEDURE sp_borrow_book(
    IN  p_copy_id    INT,
    IN  p_user_id    INT,
    IN  p_issued_by  INT,
    IN  p_days       INT,       -- loan period
    OUT p_result     VARCHAR(200)
)
BEGIN
    DECLARE v_avail_status  VARCHAR(20);
    DECLARE v_book_id       INT;
    DECLARE v_avail_copies  INT;
    DECLARE v_txn_id        INT;
    DECLARE v_active_loans  INT;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        SET p_result = 'ERROR: Transaction failed and rolled back.';
    END;

    START TRANSACTION;

    -- Lock the copy row for update (prevents double-borrow)
    SELECT bc.availability_status, bc.book_id, b.available_copies
    INTO   v_avail_status, v_book_id, v_avail_copies
    FROM   book_copy bc
    JOIN   book b ON bc.book_id = b.book_id
    WHERE  bc.copy_id = p_copy_id
    FOR UPDATE;

    -- Check if copy is available
    IF v_avail_status != 'available' THEN
        ROLLBACK;
        SET p_result = CONCAT('FAILED: Copy is not available (status: ', v_avail_status, ')');
    ELSE
        -- Check user has no more than 5 active loans
        SELECT COUNT(*) INTO v_active_loans
        FROM transaction
        WHERE user_id = p_user_id AND status IN ('active','overdue');

        IF v_active_loans >= 5 THEN
            ROLLBACK;
            SET p_result = 'FAILED: User has reached maximum loan limit (5 books).';
        ELSE
            -- Insert transaction record
            INSERT INTO transaction (copy_id, user_id, issued_by, due_date, status, condition_at_checkout)
            VALUES (p_copy_id, p_user_id, p_issued_by, DATE_ADD(CURDATE(), INTERVAL p_days DAY), 'active', 'good');

            SET v_txn_id = LAST_INSERT_ID();

            -- Update copy status
            UPDATE book_copy
            SET availability_status = 'borrowed',
                updated_at = NOW()
            WHERE copy_id = p_copy_id;

            -- Update book counters
            UPDATE book
            SET available_copies = available_copies - 1,
                total_checkouts  = total_checkouts  + 1,
                updated_at       = NOW()
            WHERE book_id = v_book_id;

            -- Create due-date notification
            INSERT INTO notification (user_id, type, title, message, related_id, related_type, is_sent, sent_via)
            VALUES (p_user_id, 'due_reminder',
                    'Book Checked Out',
                    CONCAT('You have borrowed a book. Due date: ', DATE_ADD(CURDATE(), INTERVAL p_days DAY)),
                    v_txn_id, 'transaction', 1, 'in_app');

            COMMIT;
            SET p_result = CONCAT('SUCCESS: Transaction ID = ', v_txn_id);
        END IF;
    END IF;
END //

DROP PROCEDURE IF EXISTS sp_return_book //

CREATE PROCEDURE sp_return_book(
    IN  p_transaction_id  INT,
    IN  p_returned_to     INT,
    IN  p_condition       ENUM('new','good','fair','poor','damaged'),
    OUT p_result          VARCHAR(200)
)
BEGIN
    DECLARE v_status    VARCHAR(20);
    DECLARE v_copy_id   INT;
    DECLARE v_book_id   INT;
    DECLARE v_due_date  DATE;
    DECLARE v_days_late INT;
    DECLARE v_fine      DECIMAL(10,2) DEFAULT 0.00;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        SET p_result = 'ERROR: Return transaction failed and rolled back.';
    END;

    START TRANSACTION;

    SELECT t.status, t.copy_id, bc.book_id, t.due_date
    INTO   v_status, v_copy_id, v_book_id, v_due_date
    FROM   transaction t
    JOIN   book_copy bc ON t.copy_id = bc.copy_id
    WHERE  t.transaction_id = p_transaction_id
    FOR UPDATE;

    IF v_status = 'returned' THEN
        ROLLBACK;
        SET p_result = 'FAILED: Book already returned.';
    ELSE
        -- Calculate fine if overdue
        IF v_due_date < CURDATE() THEN
            SET v_days_late = DATEDIFF(CURDATE(), v_due_date);
            SET v_fine = v_days_late * 1.00;   -- $1/day
        END IF;

        -- Update transaction
        UPDATE transaction
        SET status              = 'returned',
            return_date         = NOW(),
            returned_to         = p_returned_to,
            condition_at_return = p_condition,
            fine_amount         = v_fine,
            updated_at          = NOW()
        WHERE transaction_id = p_transaction_id;

        -- Update copy availability
        UPDATE book_copy
        SET availability_status = 'available',
            condition_status    = p_condition,
            updated_at          = NOW()
        WHERE copy_id = v_copy_id;

        -- Update book available copies
        UPDATE book
        SET available_copies = available_copies + 1,
            updated_at       = NOW()
        WHERE book_id = v_book_id;

        COMMIT;
        SET p_result = CONCAT('SUCCESS: Book returned. Fine: $', v_fine);
    END IF;
END //

DELIMITER ;

-- Example usage:
-- CALL sp_borrow_book(1, 3, 2, 14, @result); SELECT @result;
-- CALL sp_return_book(1, 2, 'good', @result); SELECT @result;

-- ─────────────────────────────────────────────────────────────
-- SECTION 6: ADDITIONAL ANALYTICAL QUERIES
-- ─────────────────────────────────────────────────────────────

-- Revenue from fines collected
SELECT
    SUM(paid_amount)    AS total_collected,
    SUM(fine_amount)    AS total_fines,
    SUM(fine_amount - paid_amount) AS outstanding_balance,
    COUNT(*)            AS total_transactions_with_fines
FROM transaction
WHERE fine_amount > 0;

-- Monthly checkout statistics
SELECT
    YEAR(checkout_date)  AS year,
    MONTH(checkout_date) AS month,
    COUNT(*)             AS total_checkouts
FROM transaction
GROUP BY YEAR(checkout_date), MONTH(checkout_date)
ORDER BY year DESC, month DESC;

-- Users with outstanding overdue fines
SELECT
    u.user_id,
    u.name,
    u.email,
    COUNT(t.transaction_id) AS overdue_count,
    SUM(t.fine_amount)      AS total_fines_owed
FROM user u
JOIN transaction t ON u.user_id = t.user_id
WHERE t.status = 'overdue' AND t.is_paid = 0
GROUP BY u.user_id
ORDER BY total_fines_owed DESC;
