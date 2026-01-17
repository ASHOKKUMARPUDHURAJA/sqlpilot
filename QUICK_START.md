# 🚀 Quick Start Guide

## The Backend Server MUST Be Running!

The application requires a backend server to connect to MySQL. Follow these steps:

### Step 1: Install Dependencies (One Time)

Open a terminal in this directory and run:

```bash
npm install
```

This will install all dependencies including:
- Frontend: React, Vite
- Backend: Express, MySQL2, CORS

### Step 2: Start the Backend Server

**Open a NEW terminal window** and run:

```bash
npm run server
```

**OR** use the helper script:

```bash
./start-backend.sh
```

You should see:
```
🚀 MySQL API server running on http://localhost:3001
📝 Endpoints:
   POST /api/mysql/test
   POST /api/mysql/explain
   POST /api/mysql/explain-analyze
```

**⚠️ IMPORTANT: Keep this terminal window open!** The server must stay running.

### Step 3: Start the Frontend

**Open ANOTHER terminal window** and run:

```bash
npm run dev
```

The frontend will start on `http://localhost:5173` (or similar).

### Step 4: Use the Application

1. Open your browser to the frontend URL
2. Enter your MySQL credentials
3. Click "Test Connection"
4. Enter a SQL query
5. Click "Run DeepSeek Analysis"

## Troubleshooting

### "Failed to fetch" Error

This means the backend server is not running. Make sure:
1. ✅ Backend server is started (`npm run server`)
2. ✅ Server is running on port 3001
3. ✅ No firewall blocking the connection

### Port Already in Use

If port 3001 is busy, you can:
1. Change the port in `services/backend-server.js` (line 18)
2. Or set environment variable: `PORT=3002 npm run server`
3. Update frontend `.env` file: `VITE_API_URL=http://localhost:3002/api`

### MySQL Connection Issues

- Verify MySQL is running: `mysql -u root -p`
- Check credentials are correct
- Ensure database exists
- Check MySQL allows localhost connections

## Running Both Servers Together

You can run both in separate terminals, or use a process manager like `concurrently`:

```bash
npm install -g concurrently
concurrently "npm run server" "npm run dev"
```

