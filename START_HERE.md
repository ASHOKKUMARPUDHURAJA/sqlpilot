# 🚀 How to Start the Application

## Option 1: Start Both Servers Together (Recommended)

After installing dependencies, simply run:

```bash
npm start
```

This will start:
- ✅ Backend server on `http://localhost:3001`
- ✅ Frontend server on `http://localhost:5173` (or similar)

**Or use the unified script:**
```bash
node start.js
```

## Option 2: Start Servers Separately

### Terminal 1 - Backend Server:
```bash
npm run start:backend
```

### Terminal 2 - Frontend Server:
```bash
npm run start:frontend
```

## First Time Setup

1. **Install all dependencies:**
   ```bash
   npm install
   ```

   This installs:
   - Frontend: React, Vite
   - Backend: Express, MySQL2, CORS
   - Tools: Concurrently (to run both servers)

2. **Start the application:**
   ```bash
   npm start
   ```

3. **Open your browser:**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:3001

## What Each Server Does

### Backend Server (Port 3001)
- Handles MySQL connections
- Executes EXPLAIN queries
- Provides API endpoints for the frontend

### Frontend Server (Port 5173)
- React application
- User interface
- Connects to backend API

## Troubleshooting

### Port Already in Use
If port 3001 or 5173 is busy, you can:
- Kill the process using the port
- Or change ports in the configuration files

### Dependencies Not Found
Run: `npm install`

### MySQL Connection Issues
- Make sure MySQL is running
- Check your credentials
- Verify database exists

## Stopping the Servers

Press `Ctrl+C` in the terminal where you started the servers.

