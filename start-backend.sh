#!/bin/bash

# Start the MySQL Backend Server
echo "🚀 Starting MySQL Backend Server..."
echo "📝 Make sure you've installed dependencies: npm install express mysql2 cors"
echo ""

# Check if dependencies are installed
if [ ! -d "node_modules/express" ]; then
    echo "❌ Express not found. Installing dependencies..."
    npm install express mysql2 cors
fi

# Start the server
echo "✅ Starting server on http://localhost:3001"
echo "⚠️  Keep this terminal open while using the application!"
echo ""
node services/backend-server.js

