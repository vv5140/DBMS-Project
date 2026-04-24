-- ============================================================
--  Library Management System — Schema
--  Matches ER Diagram: user, category, book, author, publisher,
--  book_author, book_category, book_copy, transaction,
--  reservation, review, notification, audit_log
-- ============================================================

SET FOREIGN_KEY_CHECKS = 0;
DROP DATABASE IF EXISTS library_db;
CREATE DATABASE library_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE library_db;
SET FOREIGN_KEY_CHECKS = 1;

-- ─────────────────────────────────────────────────────────────
-- 1. PUBLISHER
-- ─────────────────────────────────────────────────────────────
CREATE TABLE publisher (
    publisher_id   INT            NOT NULL AUTO_INCREMENT,
    name           VARCHAR(255)   NOT NULL,
    address        TEXT,
    email          VARCHAR(255)   UNIQUE,
    phone          VARCHAR(30),
    created_at     TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (publisher_id)
) ENGINE=InnoDB;

-- ─────────────────────────────────────────────────────────────
-- 2. CATEGORY (self-referencing for sub-categories)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE category (
    category_id        INT            NOT NULL AUTO_INCREMENT,
    name               VARCHAR(100)   NOT NULL,
    description        TEXT,
    parent_category_id INT            DEFAULT NULL,
    created_at         TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (category_id),
    CONSTRAINT fk_cat_parent FOREIGN KEY (parent_category_id)
        REFERENCES category(category_id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ─────────────────────────────────────────────────────────────
-- 3. AUTHOR
-- ─────────────────────────────────────────────────────────────
CREATE TABLE author (
    author_id    INT            NOT NULL AUTO_INCREMENT,
    name         VARCHAR(255)   NOT NULL,
    biography    TEXT,
    nationality  VARCHAR(100),
    birth_year   YEAR,
    created_at   TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (author_id)
) ENGINE=InnoDB;

-- ─────────────────────────────────────────────────────────────
-- 4. BOOK
-- ─────────────────────────────────────────────────────────────
CREATE TABLE book (
    book_id           INT              NOT NULL AUTO_INCREMENT,
    isbn              VARCHAR(20)      NOT NULL,
    title             VARCHAR(500)     NOT NULL,
    publication_year  YEAR,
    publisher_id      INT,
    description       TEXT,
    language          VARCHAR(50)      NOT NULL DEFAULT 'English',
    page_count        INT              UNSIGNED,
    total_copies      INT              NOT NULL DEFAULT 0,
    available_copies  INT              NOT NULL DEFAULT 0,
    total_checkouts   INT              NOT NULL DEFAULT 0,
    average_rating    DECIMAL(3,2)     DEFAULT 0.00,
    cover_image_url   VARCHAR(500),
    created_at        TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (book_id),
    CONSTRAINT uq_isbn UNIQUE (isbn),
    CONSTRAINT fk_book_publisher FOREIGN KEY (publisher_id)
        REFERENCES publisher(publisher_id) ON DELETE SET NULL,
    CONSTRAINT chk_copies CHECK (available_copies >= 0 AND available_copies <= total_copies)
) ENGINE=InnoDB;

-- ─────────────────────────────────────────────────────────────
-- 5. BOOK_AUTHOR (junction — many-to-many)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE book_author (
    book_id       INT  NOT NULL,
    author_id     INT  NOT NULL,
    author_order  INT  NOT NULL DEFAULT 1,
    PRIMARY KEY (book_id, author_id),
    CONSTRAINT fk_ba_book   FOREIGN KEY (book_id)   REFERENCES book(book_id)     ON DELETE CASCADE,
    CONSTRAINT fk_ba_author FOREIGN KEY (author_id) REFERENCES author(author_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ─────────────────────────────────────────────────────────────
-- 6. BOOK_CATEGORY (junction — many-to-many)
-- ─────────────────────────────────────────────────────────────
CREATE TABLE book_category (
    book_id      INT  NOT NULL,
    category_id  INT  NOT NULL,
    PRIMARY KEY (book_id, category_id),
    CONSTRAINT fk_bc_book     FOREIGN KEY (book_id)     REFERENCES book(book_id)         ON DELETE CASCADE,
    CONSTRAINT fk_bc_category FOREIGN KEY (category_id) REFERENCES category(category_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ─────────────────────────────────────────────────────────────
-- 7. USER
-- ─────────────────────────────────────────────────────────────
CREATE TABLE user (
    user_id        INT            NOT NULL AUTO_INCREMENT,
    email          VARCHAR(255)   NOT NULL,
    name           VARCHAR(200)   NOT NULL,
    role           ENUM('member','librarian','admin') NOT NULL DEFAULT 'member',
    qr_code_token  VARCHAR(100),
    password_hash  VARCHAR(255)   NOT NULL,
    is_active      TINYINT(1)     NOT NULL DEFAULT 1,
    created_at     TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id),
    CONSTRAINT uq_user_email UNIQUE (email)
) ENGINE=InnoDB;

-- ─────────────────────────────────────────────────────────────
-- 8. BOOK_COPY
-- ─────────────────────────────────────────────────────────────
CREATE TABLE book_copy (
    copy_id             INT                  NOT NULL AUTO_INCREMENT,
    book_id             INT                  NOT NULL,
    barcode             VARCHAR(50)          UNIQUE,
    availability_status ENUM('available','borrowed','reserved','lost','maintenance')
                        NOT NULL DEFAULT 'available',
    condition_status    ENUM('new','good','fair','poor','damaged') NOT NULL DEFAULT 'good',
    location_shelf      VARCHAR(50),
    acquisition_date    DATE,
    created_at          TIMESTAMP            NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP            NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (copy_id),
    CONSTRAINT fk_copy_book FOREIGN KEY (book_id) REFERENCES book(book_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ─────────────────────────────────────────────────────────────
-- 9. TRANSACTION
-- ─────────────────────────────────────────────────────────────
CREATE TABLE transaction (
    transaction_id        INT             NOT NULL AUTO_INCREMENT,
    copy_id               INT             NOT NULL,
    user_id               INT             NOT NULL,
    issued_by             INT,
    returned_to           INT,
    checkout_date         TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    due_date              DATE            NOT NULL,
    return_date           TIMESTAMP,
    status                ENUM('active','returned','overdue','lost','renewed') NOT NULL DEFAULT 'active',
    renewal_count         INT             NOT NULL DEFAULT 0,
    max_renewals          INT             NOT NULL DEFAULT 2,
    condition_at_checkout ENUM('new','good','fair','poor','damaged') DEFAULT 'good',
    condition_at_return   ENUM('new','good','fair','poor','damaged'),
    fine_amount           DECIMAL(10,2)   NOT NULL DEFAULT 0.00,
    is_paid               TINYINT(1)      NOT NULL DEFAULT 0,
    paid_amount           DECIMAL(10,2)   NOT NULL DEFAULT 0.00,
    fine_type             ENUM('overdue','damage','lost') DEFAULT 'overdue',
    payment_method        ENUM('cash','card','online','waived'),
    waived_by             INT,
    waived_reason         TEXT,
    notes                 TEXT,
    created_at            TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at            TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (transaction_id),
    CONSTRAINT fk_txn_copy    FOREIGN KEY (copy_id)    REFERENCES book_copy(copy_id) ON DELETE RESTRICT,
    CONSTRAINT fk_txn_user    FOREIGN KEY (user_id)    REFERENCES user(user_id)      ON DELETE RESTRICT,
    CONSTRAINT fk_txn_issued  FOREIGN KEY (issued_by)  REFERENCES user(user_id)      ON DELETE SET NULL,
    CONSTRAINT fk_txn_returned FOREIGN KEY (returned_to) REFERENCES user(user_id)   ON DELETE SET NULL,
    CONSTRAINT fk_txn_waived  FOREIGN KEY (waived_by)  REFERENCES user(user_id)      ON DELETE SET NULL
) ENGINE=InnoDB;

-- ─────────────────────────────────────────────────────────────
-- 10. RESERVATION
-- ─────────────────────────────────────────────────────────────
CREATE TABLE reservation (
    reservation_id    INT       NOT NULL AUTO_INCREMENT,
    book_id           INT       NOT NULL,
    user_id           INT       NOT NULL,
    queue_position    INT       NOT NULL DEFAULT 1,
    status            ENUM('pending','notified','fulfilled','cancelled','expired')
                      NOT NULL DEFAULT 'pending',
    reservation_date  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expiry_date       TIMESTAMP,
    notified_at       TIMESTAMP,
    fulfilled_at      TIMESTAMP,
    cancelled_at      TIMESTAMP,
    created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (reservation_id),
    CONSTRAINT fk_res_book FOREIGN KEY (book_id) REFERENCES book(book_id)   ON DELETE CASCADE,
    CONSTRAINT fk_res_user FOREIGN KEY (user_id) REFERENCES user(user_id)   ON DELETE CASCADE
) ENGINE=InnoDB;

-- ─────────────────────────────────────────────────────────────
-- 11. REVIEW
-- ─────────────────────────────────────────────────────────────
CREATE TABLE review (
    review_id    INT          NOT NULL AUTO_INCREMENT,
    book_id      INT          NOT NULL,
    user_id      INT          NOT NULL,
    approved_by  INT,
    rating       INT          NOT NULL,
    review_text  TEXT,
    is_approved  TINYINT(1)   NOT NULL DEFAULT 0,
    created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (review_id),
    CONSTRAINT uq_review_user_book UNIQUE (book_id, user_id),
    CONSTRAINT chk_rating CHECK (rating BETWEEN 1 AND 5),
    CONSTRAINT fk_rev_book     FOREIGN KEY (book_id)     REFERENCES book(book_id)   ON DELETE CASCADE,
    CONSTRAINT fk_rev_user     FOREIGN KEY (user_id)     REFERENCES user(user_id)   ON DELETE CASCADE,
    CONSTRAINT fk_rev_approved FOREIGN KEY (approved_by) REFERENCES user(user_id)   ON DELETE SET NULL
) ENGINE=InnoDB;

-- ─────────────────────────────────────────────────────────────
-- 12. NOTIFICATION
-- ─────────────────────────────────────────────────────────────
CREATE TABLE notification (
    notification_id  INT           NOT NULL AUTO_INCREMENT,
    user_id          INT           NOT NULL,
    type             ENUM('due_reminder','overdue','reservation_ready','fine_notice',
                          'system','reservation_cancelled') NOT NULL,
    title            VARCHAR(255)  NOT NULL,
    message          TEXT          NOT NULL,
    related_id       INT,
    related_type     VARCHAR(50),
    is_read          TINYINT(1)    NOT NULL DEFAULT 0,
    is_sent          TINYINT(1)    NOT NULL DEFAULT 0,
    sent_via         ENUM('email','sms','push','in_app') DEFAULT 'in_app',
    sent_at          TIMESTAMP,
    read_at          TIMESTAMP,
    created_at       TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (notification_id),
    CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES user(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ─────────────────────────────────────────────────────────────
-- 13. AUDIT_LOG
-- ─────────────────────────────────────────────────────────────
CREATE TABLE audit_log (
    log_id      BIGINT         NOT NULL AUTO_INCREMENT,
    user_id     INT,
    table_name  VARCHAR(100)   NOT NULL,
    record_id   INT            NOT NULL,
    action      ENUM('INSERT','UPDATE','DELETE') NOT NULL,
    old_values  JSON,
    new_values  JSON,
    ip_address  VARCHAR(45),
    created_at  TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (log_id),
    CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES user(user_id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ─────────────────────────────────────────────────────────────
-- INDEXES
-- ─────────────────────────────────────────────────────────────
CREATE INDEX idx_book_title        ON book(title);
CREATE INDEX idx_book_publisher    ON book(publisher_id);
CREATE INDEX idx_copy_book         ON book_copy(book_id);
CREATE INDEX idx_copy_status       ON book_copy(availability_status);
CREATE INDEX idx_txn_user          ON transaction(user_id);
CREATE INDEX idx_txn_status        ON transaction(status);
CREATE INDEX idx_txn_due           ON transaction(due_date);
CREATE INDEX idx_res_book          ON reservation(book_id);
CREATE INDEX idx_res_user          ON reservation(user_id);
CREATE INDEX idx_res_status        ON reservation(status);
CREATE INDEX idx_review_book       ON review(book_id);
CREATE INDEX idx_notif_user        ON notification(user_id);
CREATE INDEX idx_notif_read        ON notification(is_read);
CREATE INDEX idx_audit_table       ON audit_log(table_name, record_id);

-- ─────────────────────────────────────────────────────────────
-- VIEWS
-- ─────────────────────────────────────────────────────────────

-- View: All currently overdue transactions
CREATE OR REPLACE VIEW v_overdue_transactions AS
SELECT
    t.transaction_id,
    u.name          AS borrower_name,
    u.email         AS borrower_email,
    b.title         AS book_title,
    b.isbn,
    bc.barcode,
    t.checkout_date,
    t.due_date,
    DATEDIFF(CURDATE(), t.due_date) AS days_overdue,
    ROUND(DATEDIFF(CURDATE(), t.due_date) * 1.00, 2) AS estimated_fine
FROM transaction t
JOIN user      u  ON t.user_id  = u.user_id
JOIN book_copy bc ON t.copy_id  = bc.copy_id
JOIN book      b  ON bc.book_id = b.book_id
WHERE t.status IN ('active','overdue')
  AND t.due_date < CURDATE();

-- View: Book availability summary
CREATE OR REPLACE VIEW v_book_availability AS
SELECT
    b.book_id,
    b.title,
    b.isbn,
    b.total_copies,
    b.available_copies,
    (b.total_copies - b.available_copies) AS borrowed_copies,
    b.average_rating,
    GROUP_CONCAT(DISTINCT a.name ORDER BY ba.author_order SEPARATOR ', ') AS authors,
    GROUP_CONCAT(DISTINCT c.name SEPARATOR ', ') AS categories
FROM book b
LEFT JOIN book_author   ba ON b.book_id = ba.book_id
LEFT JOIN author        a  ON ba.author_id = a.author_id
LEFT JOIN book_category bcat ON b.book_id = bcat.book_id
LEFT JOIN category      c  ON bcat.category_id = c.category_id
GROUP BY b.book_id;

-- View: Popular books (most checked out)
CREATE OR REPLACE VIEW v_popular_books AS
SELECT
    b.book_id,
    b.title,
    b.isbn,
    b.total_checkouts,
    b.average_rating,
    COUNT(r.review_id) AS review_count,
    GROUP_CONCAT(DISTINCT a.name ORDER BY ba.author_order SEPARATOR ', ') AS authors
FROM book b
LEFT JOIN review      r  ON b.book_id = r.book_id AND r.is_approved = 1
LEFT JOIN book_author ba ON b.book_id = ba.book_id
LEFT JOIN author      a  ON ba.author_id = a.author_id
GROUP BY b.book_id
ORDER BY b.total_checkouts DESC, b.average_rating DESC;

-- ─────────────────────────────────────────────────────────────
-- TRIGGERS
-- ─────────────────────────────────────────────────────────────

DELIMITER //

-- Trigger: After a copy is borrowed → decrement available_copies & mark copy as borrowed
CREATE TRIGGER trg_after_checkout
AFTER INSERT ON transaction
FOR EACH ROW
BEGIN
    UPDATE book_copy
    SET availability_status = 'borrowed'
    WHERE copy_id = NEW.copy_id;

    UPDATE book
    SET available_copies = available_copies - 1,
        total_checkouts  = total_checkouts  + 1
    WHERE book_id = (SELECT book_id FROM book_copy WHERE copy_id = NEW.copy_id);
END //

-- Trigger: After a transaction is updated to 'returned' → increment available_copies
CREATE TRIGGER trg_after_return
AFTER UPDATE ON transaction
FOR EACH ROW
BEGIN
    IF NEW.status = 'returned' AND OLD.status != 'returned' THEN
        UPDATE book_copy
        SET availability_status = 'available'
        WHERE copy_id = NEW.copy_id;

        UPDATE book
        SET available_copies = available_copies + 1
        WHERE book_id = (SELECT book_id FROM book_copy WHERE copy_id = NEW.copy_id);
    END IF;
END //

-- Trigger: Recalculate book average_rating after a review is approved
CREATE TRIGGER trg_update_avg_rating
AFTER UPDATE ON review
FOR EACH ROW
BEGIN
    IF NEW.is_approved = 1 THEN
        UPDATE book
        SET average_rating = (
            SELECT ROUND(AVG(rating), 2)
            FROM review
            WHERE book_id = NEW.book_id AND is_approved = 1
        )
        WHERE book_id = NEW.book_id;
    END IF;
END //

-- Trigger: Recalculate average_rating when a new approved review is inserted
CREATE TRIGGER trg_update_avg_rating_insert
AFTER INSERT ON review
FOR EACH ROW
BEGIN
    IF NEW.is_approved = 1 THEN
        UPDATE book
        SET average_rating = (
            SELECT ROUND(AVG(rating), 2)
            FROM review
            WHERE book_id = NEW.book_id AND is_approved = 1
        )
        WHERE book_id = NEW.book_id;
    END IF;
END //

-- Trigger: Auto-audit INSERT on book table
CREATE TRIGGER trg_audit_book_insert
AFTER INSERT ON book
FOR EACH ROW
BEGIN
    INSERT INTO audit_log(user_id, table_name, record_id, action, new_values)
    VALUES (NULL, 'book', NEW.book_id, 'INSERT',
            JSON_OBJECT('isbn', NEW.isbn, 'title', NEW.title));
END //

-- Trigger: Auto-set overdue status on transactions past due date
-- (This view-based approach; a scheduled event is used for batch)
DELIMITER ;

-- ─────────────────────────────────────────────────────────────
-- SCHEDULED EVENT: Mark overdue transactions daily
-- ─────────────────────────────────────────────────────────────
SET GLOBAL event_scheduler = ON;

CREATE EVENT IF NOT EXISTS evt_mark_overdue
ON SCHEDULE EVERY 1 DAY
STARTS CURRENT_TIMESTAMP
DO
    UPDATE transaction
    SET status = 'overdue'
    WHERE status = 'active'
      AND due_date < CURDATE();
