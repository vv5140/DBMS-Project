# CHAPTER 6: FRONT-END AND BACK-END CODE
## Library Management System

### 6.1 Front-End Module Codes

The front-end uses a centralized API utility and individual pages for core modules. Key modules and their code snippets are shown below.

#### 6.1.1 Shared Utility – js/api.js
Provides the `api.fetch()` wrapper that automatically injects the JWT token, handles authentication guards, and contains UI helpers like toast notifications. Used globally across every page.

```javascript
// js/api.js – Shared Utilities & API Wrapper
const API_URL = 'http://localhost:3000/api';

const api = {
    // Core fetch wrapper for all authenticated API requests
    async fetch(endpoint, options = {}) {
        const token = localStorage.getItem('token');
        const headers = {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
            ...options.headers
        };

        const response = await fetch(`${API_URL}${endpoint}`, { ...options, headers });
        const data = await response.json();
        
        if (!response.ok) {
            // Auto logout if unauthenticated
            if (response.status === 401 && !endpoint.includes('login')) {
                api.logout();
            }
            throw new Error(data.error || 'Something went wrong');
        }
        return data;
    },

    // Auth methods
    login: (credentials) => api.fetch('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
    register: (userData) => api.fetch('/auth/register', { method: 'POST', body: JSON.stringify(userData) }),
    logout: () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = 'index.html';
    },

    // UI Helpers
    showToast: (msg, type = 'success') => {
        const t = document.createElement('div');
        t.className = `toast toast-${type}`;
        t.textContent = msg;
        document.getElementById('toast-container').appendChild(t);
        setTimeout(() => t.remove(), 3000);
    }
};
```

#### 6.1.2 Login – index.html
Handles user authentication. Submits user credentials to `/api/auth/login`, stores the resulting JWT in `localStorage`, and redirects to either the admin dashboard or member catalog.

```html
<!-- index.html - Login Form Submission Logic -->
<script>
document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const btn = document.getElementById('login-btn');
    
    try {
        btn.disabled = true;
        btn.innerHTML = 'Signing in...';
        
        const res = await api.login({ email, password });
        
        // Save to local storage
        localStorage.setItem('token', res.token);
        localStorage.setItem('user', JSON.stringify(res.user));
        
        // Role-based redirection
        if (res.user.role === 'admin' || res.user.role === 'librarian') {
            window.location.href = 'admin.html';
        } else {
            window.location.href = 'catalog.html';
        }
    } catch (error) {
        api.showToast(error.message, 'error');
        btn.disabled = false;
        btn.innerHTML = 'Sign In';
    }
});

// Auto-redirect if already logged in
if (localStorage.getItem('token')) {
    window.location.href = 'catalog.html';
}
</script>
```

#### 6.1.3 Member Dashboard – dashboard.html
Displays real-time statistics (active loans, overdues, fines) and lists current borrowings by invoking `api.getUserStats()` and `api.getUserLoans()`.

```javascript
// dashboard.html - Dashboard Loading Logic
async function loadDashboard() {
    try {
        // Fetch current user stats
        const stats = await api.fetch('/transactions/my-stats');
        document.getElementById('stat-active').textContent = stats.active_loans || 0;
        document.getElementById('stat-overdue').textContent = stats.overdue_books || 0;
        document.getElementById('stat-fines').textContent = '$' + Number(stats.total_fines || 0).toFixed(2);
        document.getElementById('stat-total').textContent = stats.total_borrows || 0;

        // Fetch user's active loans
        const loans = await api.fetch('/transactions/my-loans');
        renderActiveLoans(loans);
    } catch (error) {
        api.showToast(error.message, 'error');
    }
}

function renderActiveLoans(loans) {
    const list = document.getElementById('active-loans-list');
    if (loans.length === 0) {
        list.innerHTML = '<div class="empty-state">No active loans</div>';
        return;
    }
    list.innerHTML = loans.map(loan => `
        <div class="notif-item ${loan.status === 'overdue' ? 'unread' : ''}">
            <div class="notif-body">
                <h4>${loan.title}</h4>
                <p>Due: ${new Date(loan.due_date).toLocaleDateString()}</p>
            </div>
        </div>
    `).join('');
}
```

#### 6.1.4 Inventory & Catalog – catalog.html
Fetches the current collection, generating dynamic book cards and supporting search/filtering functionalities via the backend.

```javascript
// catalog.html - Catalog rendering logic
async function searchBooks(query = '') {
    try {
        const books = await api.fetch(`/books/search?q=${encodeURIComponent(query)}`);
        document.getElementById('book-grid').innerHTML = books.map(book => `
            <div class="book-card" onclick="window.location.href='book.html?id=${book.book_id}'">
                <div class="book-cover">
                    <span class="availability-badge ${book.available_copies > 0 ? 'badge-available' : 'badge-unavailable'}">
                        ${book.available_copies > 0 ? book.available_copies + ' avail.' : 'Unavailable'}
                    </span>
                </div>
                <div class="book-info">
                    <h3 class="book-title">${book.title}</h3>
                    <p class="book-author">${book.authors}</p>
                    <div class="book-meta">
                        <span class="stars">★ ${book.average_rating || 'N/A'}</span>
                    </div>
                </div>
            </div>
        `).join('');
    } catch (error) {
        api.showToast('Failed to load books', 'error');
    }
}
```

#### 6.1.5 Book Details & Borrowing – book.html
Handles the complex checkout procedure by calling the `/transactions/borrow` endpoint which links to our MySQL Stored Procedures.

```javascript
// book.html - Borrow book logic
document.getElementById('btn-borrow').addEventListener('click', async () => {
    try {
        const data = await api.fetch('/transactions/borrow', {
            method: 'POST',
            body: JSON.stringify({ book_id: currentBookId, days: 14 })
        });
        
        if (data.success) {
            api.showToast('Book borrowed successfully!', 'success');
            loadBookDetails(); // Refresh to update availability counts
        } else {
            api.showToast(data.message || 'Error borrowing book', 'error');
        }
    } catch (error) {
        api.showToast(error.message, 'error');
    }
});
```

---

### 6.2 Database Connectivity

The back end connects to MySQL using a `mysql2` promise-based connection pool. Configuration is secured in `.env`, and endpoints heavily utilize transactions and stored procedures (`sp_borrow_book`, `sp_return_book`) to ensure data integrity during checkouts.

#### 6.2.1 Environment Configuration & Connection Pool
All sensitive credentials live in `.env`.

**`.env` Configuration:**
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=aditi
DB_NAME=library_db
JWT_SECRET=library_super_secret_jwt_key_2024
PORT=3000
```

**`backend/db.js` – MySQL Connection Pool:**
```javascript
const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    dateStrings: true
});

// Test DB connection immediately on start
pool.getConnection()
    .then(connection => {
        console.log('MySQL connected to:', process.env.DB_NAME);
        connection.release();
    })
    .catch(err => {
        console.error('MySQL connection failed:', err.message);
    });

module.exports = pool;
```

#### 6.2.2 Express Server – server.js
Sets up cross-origin requests, static file serving (for the frontend), and dynamic router imports.

```javascript
// backend/server.js - Express Entry Point
const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();

app.use(cors());
app.use(express.json());
// Serve the pure HTML frontend directly
app.use(express.static(path.join(__dirname, '../frontend')));

// API Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/books', require('./routes/books'));
app.use('/api/transactions', require('./routes/transactions'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/reservations', require('./routes/reservations'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api/notifications', require('./routes/notifications'));

app.listen(process.env.PORT || 3000, () => {
    console.log(`Server API running on http://localhost:${process.env.PORT || 3000}`);
});
```

#### 6.2.3 Authentication Route – routes/auth.js
Login verifies the bcrypt hash and returns a signed `.jwt`. Registration hashes the user's password before sending it to the database to prevent plain-text breaches. 

```javascript
// backend/routes/auth.js
const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db');

router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const [users] = await db.execute('SELECT * FROM user WHERE email = ?', [email]);
        
        if (!users.length) return res.status(401).json({ error: 'User not found' });
        
        const match = await bcrypt.compare(password, users[0].password_hash);
        if (!match) return res.status(401).json({ error: 'Invalid credentials' });

        const token = jwt.sign(
            { user_id: users[0].user_id, role: users[0].role },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );
        res.json({ token, user: { id: users[0].user_id, name: users[0].name, role: users[0].role } });
    } catch (error) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

router.post('/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        const hash = await bcrypt.hash(password, 10);
        await db.execute(
            'INSERT INTO user (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
            [name, email, hash, 'member']
        );
        res.json({ success: true, message: 'Registered successfully' });
    } catch (error) {
        res.status(400).json({ error: 'Registration failed or email already exists' });
    }
});

module.exports = router;
```

#### 6.2.4 Books & Inventory Route – routes/books.js
Utilizes database `JOIN`s and aggregate groupings (`GROUP_CONCAT`) to neatly extract complex author and category structures into simple lists for the frontend.

```javascript
// backend/routes/books.js
const express = require('express');
const router = express.Router();
const db = require('../db');

// GET all books with author/publisher mapped
router.get '/', async (req, res) => {
    try {
        const query = `
            SELECT b.*, 
            GROUP_CONCAT(DISTINCT a.name SEPARATOR ', ') AS authors,
            GROUP_CONCAT(DISTINCT c.name SEPARATOR ', ') AS categories
            FROM book b
            LEFT JOIN book_author ba ON b.book_id = ba.book_id
            LEFT JOIN author a ON ba.author_id = a.author_id
            LEFT JOIN book_category bc ON b.book_id = bc.book_id
            LEFT JOIN category c ON bc.category_id = c.category_id
            GROUP BY b.book_id
            ORDER BY b.title;
        `;
        const [books] = await db.execute(query);
        res.json(books);
    } catch (error) {
        res.status(500).json({ error: 'Database fetch failed' });
    }
});
```

#### 6.2.5 Transactions Route – routes/transactions.js
Handles complex business logic like borrowing library items. Instead of writing pure inline SQL for checkouts, this delegates heavy lifting to the `sp_borrow_book` stored procedure which creates a MySQL-side database `TRANSACTION` with locks.

```javascript
// backend/routes/transactions.js
const express = require('express');
const router = express.Router();
const db = require('../db');
const { verifyToken } = require('../middleware/auth');

// Borrow a book — Calls sp_borrow_book Stored Procedure
router.post('/borrow', verifyToken, async (req, res) => {
    try {
        const { copy_id, days } = req.body;
        const user_id = req.user.user_id;

        // Calling stored procedure built into MySQL
        await db.query('CALL sp_borrow_book(?, ?, ?, ?, @res)', 
            [copy_id, user_id, 1 /* issued_by admin ID */, days]
        );
        const [[{ '@res': statusMessage }]] = await db.query('SELECT @res');
        
        if (statusMessage && statusMessage.startsWith('FAILED')) {
            return res.status(400).json({ success: false, message: statusMessage });
        }
        res.json({ success: true, message: statusMessage });
    } catch (error) {
        res.status(500).json({ success: false, error: 'Transaction failed' });
    }
});

// Admin processing overdue fine calculations 
router.post('/process-fines', verifyToken, async (req, res) => {
    if(req.user.role !== 'admin') return res.status(403).json({ error: 'Unauthorized' });
    
    // Auto-calculates fines via stored procedure and database cursor
    await db.query('CALL sp_process_overdue_fines(1.00)');
    res.json({ success: true });
});

module.exports = router;
```

---
---

# CHAPTER 7: RESULTS AND DISCUSSIONS

### 7.1 Screenshots of Front-end

The following screenshots visually demonstrate the user interface flow of the Library Management System. High-quality image captures of the running local server are located securely within the project's `screenshots/` directory.

*(Place the corresponding images directly into your report here)*:

1. **Login Page (`screenshots/login_page.png`)**: Showcases our dark-themed, glassmorphic security portal handling session creation.
2. **Registration Page (`screenshots/register_page.png`)**: The primary mechanism enabling fresh user onboarding into the platform.
3. **Book Catalog (`screenshots/catalog_page.png`)**: Discoverability hub containing a responsive grid overlay, dynamic copy availability flags, and categorized metadata tags.
4. **Member Dashboard (`screenshots/dashboard_page.png`)**: Displays Alice's (A standard member) perspective, emphasizing real-world usage like tracking outstanding account loans and accumulating specific overdue fines.
5. **Book Details (`screenshots/book_detail.png`)**: A deep-dive component highlighting book-specific metadata (Publishers, dynamic real-time Star ratings) alongside interactive actions (Borrow capabilities).
6. **Admin Dashboard (`screenshots/admin_dashboard.png`)**: Highlights upper-level statistical aggregation—Total Fines, active member bases, and total database items dynamically pulled from system APIs.

---

### 7.2 Screenshots of Database

*(To finalize this section, open your database client (MySQL Workbench or phpMyAdmin) and insert screenshots of the following standard backend verifications)*:

1. **Database Relational Schema (ER Diagram)**: 
   * Provides proof of normalization (e.g., separating the `author` logic via `book_author` junction tables) to demonstrate good backend design logic.
   * **How to capture in Workbench:** Open MySQL Workbench > Top Menu `Database` > `Reverse Engineer` > Select `library_db` > Next until finished. Go to `File` > `Export` > `Export as PNG`.
   * *As an alternative, here is an auto-generated Mermaid diagram representing your schema that you can keep in this digital report:*

```mermaid
erDiagram
    publisher {
        int publisher_id PK
        string name
        string email
    }
    category {
        int category_id PK
        string name
        int parent_category_id FK
    }
    author {
        int author_id PK
        string name
    }
    book {
        int book_id PK
        string isbn "UNIQUE"
        string title
        int publisher_id FK
    }
    book_author {
        int book_id PK,FK
        int author_id PK,FK
    }
    book_category {
        int book_id PK,FK
        int category_id PK,FK
    }
    user {
        int user_id PK
        string email "UNIQUE"
        string password_hash
        string role
    }
    book_copy {
        int copy_id PK
        int book_id FK
        string barcode "UNIQUE"
        string availability_status
    }
    transaction {
        int transaction_id PK
        int copy_id FK
        int user_id FK
        string status
    }
    reservation {
        int reservation_id PK
        int book_id FK
        int user_id FK
    }
    review {
        int review_id PK
        int book_id FK
        int user_id FK
        int rating
    }
    notification {
        int notification_id PK
        int user_id FK
        string type
    }
    audit_log {
        int log_id PK
        string table_name
    }

    publisher ||--o{ book : "publishes"
    book ||--o{ book_author : "has"
    author ||--o{ book_author : "writes"
    category ||--o{ book_category : "categorizes"
    book ||--o{ book_category : "belongs to"
    category |o--o{ category : "parent"
    book ||--o{ book_copy : "possesses"
    book ||--o{ reservation : "receives"
    book ||--o{ review : "receives"
    user ||--o{ reservation : "makes"
    user ||--o{ review : "writes"
    user ||--o{ transaction : "initiates"
    book_copy ||--o{ transaction : "involved in"
    user ||--o{ notification : "receives"
    user ||--o{ audit_log : "causes"
```

2. **Table Structural Descriptions**: 
   * A screenshot of running `DESCRIBE transaction;` which highlights constraint-level integrity configurations and enum types (`active`, `returned`, `overdue`).
   * **How to capture:** Open a new SQL query tab -> Type `DESCRIBE transaction;` -> Execute (lightning bolt icon) -> Take a screen snip (e.g. using Windows Snipping Tool) of the Results Grid.

3. **Data Rows & Security Verification (User Hashes)**: 
   * Result of `SELECT * FROM user;` directly visualizing the bcrypt ($2b$10$) generated strings, ensuring raw text passwords are non-existent.
   * **How to capture:** Run `SELECT * FROM user;` -> Execute -> Take a screen snip of the Results Grid showing the `password_hash` column.

4. **Trigger & View Validations**:
   * Output querying `SELECT * FROM v_overdue_transactions;` visualizing the exact backend output that feeds into the Admin Dashboard alerts.
   * Screenshot of your MySQL trigger configurations (e.g. `trg_update_avg_rating`) automatically updating the average rating.
   * **How to capture:** In the left schemas pane, expand `library_db` -> `Views` -> click the small table icon next to `v_overdue_transactions`. For triggers, expand `Tables` -> `book` -> `Triggers` -> right-click `trg_audit_book_insert` > `Alter Trigger` and screenshot the code window.

5. **Stored Procedure & Event Modules**:
   * Visual snapshots from Workbench outlining your complex database procedures (e.g., `sp_borrow_book`) along with your periodic `evt_mark_overdue` background event worker.
   * **How to capture:** Expand `Stored Procedures` and `Events` in the schema pane -> right click your procedure and select `Alter Routine` / `Alter Event` -> screenshot the resulting code tabs.
