# 📚 Library Management System

A full-stack web application for managing library operations, including book inventory, member borrowing, reservations, and administrative oversight. 

## ✨ Features

### For Members
- **Search & Browse**: Find books by title, author, or category.
- **Borrow & Return**: Easily borrow available books and track your active loans.
- **Reservations**: Join a waitlist for books that are currently checked out.
- **Reviews**: Leave ratings and reviews for books you've read.
- **Notifications**: Stay updated on due dates and system alerts.

### For Administrators
- **Dashboard**: View overall statistics, active loans, and system health.
- **Inventory Management**: Add, update, or remove books from the catalog.
- **User Management**: Monitor user activity and manage accounts.
- **Review Moderation**: Approve or reject user reviews.
- **Audit Logging**: View detailed logs of all system actions.

## 🛠️ Technologies Used

- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **Backend**: Node.js, Express.js
- **Database**: MySQL
- **Authentication**: JWT (JSON Web Tokens)

## 📥 Installation & Setup

### Prerequisites
- [Node.js](https://nodejs.org/) (v16 or higher)
- [MySQL Server](https://dev.mysql.com/downloads/) & MySQL Workbench

### 1. Database Setup
1. Open MySQL Workbench and connect to your local MySQL server.
2. Run the `database/schema.sql` script to create the database and tables.
3. Run the `database/sample_data.sql` script to populate the database with initial data and accounts.

### 2. Backend Setup
1. Navigate to the `backend` directory.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file in the `backend` directory based on your MySQL configuration:
   ```env
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=library_db
   JWT_SECRET=your_super_secret_jwt_key
   PORT=3000
   ```
4. Start the server:
   ```bash
   node server.js
   ```

### 3. Usage
- Open your browser and navigate to `http://localhost:3000` to access the application.
- **Default Admin Account**: `admin@library.com` / `Pass@123`
- **Default Member Account**: `alice@example.com` / `Pass@123`

## 🤝 Contributing
Contributions, issues, and feature requests are welcome! Feel free to check the issues page.
