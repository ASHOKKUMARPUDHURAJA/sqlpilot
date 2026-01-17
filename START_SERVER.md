# Starting the Backend Server

The backend server is required for MySQL connections. Follow these steps:

## Step 1: Install Backend Dependencies

Run this command in your terminal:

```bash
npm install express mysql2 cors
```

Or install all dependencies:

```bash
npm install
```

## Step 2: Start the Backend Server

In a separate terminal window, run:

```bash
npm run server
```

Or directly:

```bash
node services/backend-server.js
```

You should see:

```
🚀 MySQL API server running on http://localhost:3001
📝 Endpoints:
   POST /api/mysql/test
   POST /api/mysql/explain
   POST /api/mysql/explain-analyze
```

## Step 3: Keep the Server Running

**Important:** Keep this terminal window open while using the application. The server needs to stay running to handle MySQL connections.

## Step 4: Start the Frontend

In another terminal window, run:

```bash
npm run dev
```

Now you can use the application!

## Troubleshooting

### Port Already in Use

If port 3001 is already in use, you can change it:

1. Set an environment variable:
   ```bash
   PORT=3002 node services/backend-server.js
   ```

2. Or update the frontend to use a different port by setting `VITE_API_URL` in a `.env` file:
   ```
   VITE_API_URL=http://localhost:3002/api
   ```

### MySQL Connection Issues

- Make sure MySQL is running
- Verify your MySQL credentials are correct
- Check that the database exists
- Ensure MySQL allows connections from localhost

