# 📚 Library Management System — Setup Guide

This guide will walk you through **every single step** from scratch. No prior experience needed!

---

## 📥 Step 1 — Download & Install Required Software

You need to install **3 things** before anything else.

### 1A — Install Node.js
Node.js is the engine that runs the backend server.

1. Go to 👉 **https://nodejs.org**
2. Click the big green button that says **"LTS"** (recommended for most users)
3. Download the `.msi` file
4. Open the downloaded file and click **Next → Next → Install**
5. When done, click **Finish**

✅ **Check it works:** Press `Win + R`, type `cmd`, press Enter. Then type:
```
node --version
```
You should see something like `v20.x.x`

---

### 1B — Install MySQL
MySQL is the database where all library data is stored.

1. Go to 👉 **https://dev.mysql.com/downloads/installer/**
2. Click **"MySQL Installer for Windows"** (the bigger file ~450MB)
3. Open the downloaded file
4. Choose **"Developer Default"** setup type → Click **Execute** to download everything
5. During installation, you will be asked to **set a root password** — write it down! You will need it later.
6. Click through the rest with defaults until **Finish**

✅ **MySQL Workbench** (the visual tool for the database) is installed along with MySQL automatically.

---

### 1C — Install VS Code (Optional but helpful)
A code editor to view/edit files.

1. Go to 👉 **https://code.visualstudio.com**
2. Click **Download for Windows**
3. Install it with all defaults

---

## 🗄️ Step 2 — Create the Database

This step sets up all the tables in MySQL.

### Open MySQL Workbench
1. Press the **Windows key**, search **"MySQL Workbench"**, open it
2. You will see a box called **"Local instance MySQL"** — double-click it
3. It will ask for your **root password** — type the password you set during installation

### Run the Schema Script
4. In MySQL Workbench, click the folder icon at the top (📂) or go to **File → Open SQL Script**
5. Navigate to: `c:\New folder\database\schema.sql` and open it
6. Press the **⚡ (lightning bolt)** button to run it — this creates all the tables
7. Wait until you see **"finished without errors"** in the bottom panel

### Run the Sample Data Script
8. Again click **File → Open SQL Script**
9. Navigate to: `c:\New folder\database\sample_data.sql` and open it
10. Press the **⚡ (lightning bolt)** button again
11. Wait until **"finished without errors"** appears

✅ Your database is now ready with sample books, users, and data!

---

## ⚙️ Step 3 — Configure the Backend

Tell the server your database password.

1. Open the folder `c:\New folder\backend\`
2. Find the file called **`.env`**
   > ⚠️ If you can't see it, open File Explorer → click **View** → check **"Hidden items"**
3. Open it with Notepad (right-click → Open with → Notepad)
4. Find the line that says:
   ```
   DB_PASSWORD=your_mysql_password
   ```
5. Replace `your_mysql_password` with the password you set in Step 1B
6. Save the file (`Ctrl + S`)

**Example of what your `.env` should look like:**
```
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=MyPassword123
DB_NAME=library_db
JWT_SECRET=library_super_secret_jwt_key_2024
PORT=3000
```

---

## 🚀 Step 4 — Start the Server

1. Press `Win + R`, type `cmd`, press Enter — this opens the Command Prompt
2. Type the following command and press Enter:
   ```
   cd "c:\New folder\backend"
   ```
3. Now type this and press Enter:
   ```
   node server.js
   ```
4. You should see:
   ```
   ✅  MySQL connected successfully
   🚀  Library API running on http://localhost:3000
   ```

> ⚠️ **Keep this Command Prompt window open!** The server stops if you close it.

---

## 🌐 Step 5 — Open the Website

1. Open any web browser (Chrome, Edge, Firefox)
2. Type in the address bar:
   ```
   http://localhost:3000
   ```
3. Press Enter — you should see the **LibraryMS Login page**!

---

## 🔑 Step 6 — Log In

Use these pre-made accounts from the sample data:

| Who | Email | Password |
|-----|-------|----------|
| 🛡️ Admin (full access) | admin@library.com | Pass@123 |
| 📚 Member (normal user) | alice@example.com | Pass@123 |

> You can also click **"Create one"** on the login page to register a brand new account.

---

## 🎯 What You Can Do

### As a Member:
- 🔍 **Search books** by title, author, or category
- 📤 **Borrow** an available book (click on a book → Borrow Book)
- 📋 **Reserve** a book that's currently borrowed (join the waitlist)
- 🔄 **Return or Renew** from your Dashboard → My Loans
- ⭐ **Write a review** after returning a book
- 🔔 **View notifications** for due dates and fines

### As an Admin:
- 📊 View dashboard stats
- ➕ Add / delete books
- ✅ Approve or reject member reviews
- ⚠️ See all overdue books
- 📄 View the full audit log

---

## 🛠️ Troubleshooting

| Problem | Fix |
|---------|-----|
| `node is not recognized` | Node.js didn't install correctly. Re-install from nodejs.org |
| `Access denied for user 'root'` | Wrong password in `.env` — check Step 3 |
| `Can't connect to MySQL` | Make sure MySQL service is running. Open Services (`Win+R` → `services.msc`) and start **MySQL80** |
| Website shows blank page | Make sure the `node server.js` command is still running in CMD |
| Port 3000 already in use | Another app is using port 3000. Change `PORT=3001` in `.env` and go to `http://localhost:3001` |

---

## 📞 Summary Checklist

- [ ] Installed Node.js from nodejs.org
- [ ] Installed MySQL (noted down root password)
- [ ] Opened MySQL Workbench and ran `schema.sql`
- [ ] Ran `sample_data.sql` in MySQL Workbench
- [ ] Edited `backend\.env` with correct password
- [ ] Ran `node server.js` in Command Prompt
- [ ] Opened `http://localhost:3000` in browser
- [ ] Logged in successfully 🎉
