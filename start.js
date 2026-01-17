#!/usr/bin/env node

/**
 * Unified startup script for both backend and frontend servers
 * 
 * Usage:
 *   node start.js
 *   or
 *   npm start
 */

const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 Starting SQL Performance AI Advisor...\n');

// Check if dependencies are installed
const fs = require('fs');
const nodeModulesPath = path.join(__dirname, 'node_modules');

if (!fs.existsSync(nodeModulesPath)) {
  console.log('❌ Dependencies not installed. Please run: npm install');
  process.exit(1);
}

// Start backend server
console.log('📡 Starting backend server on http://localhost:3001...');
const backend = spawn('node', ['services/backend-server.js'], {
  cwd: __dirname,
  stdio: 'inherit',
  shell: true
});

// Wait a bit for backend to start, then start frontend
setTimeout(() => {
  console.log('\n🌐 Starting frontend development server...');
  const frontend = spawn('npm', ['run', 'dev'], {
    cwd: __dirname,
    stdio: 'inherit',
    shell: true
  });

  // Handle process termination
  process.on('SIGINT', () => {
    console.log('\n\n🛑 Shutting down servers...');
    backend.kill();
    frontend.kill();
    process.exit(0);
  });

  process.on('SIGTERM', () => {
    backend.kill();
    frontend.kill();
    process.exit(0);
  });

  backend.on('exit', (code) => {
    console.log(`\n❌ Backend server exited with code ${code}`);
    frontend.kill();
    process.exit(code);
  });

  frontend.on('exit', (code) => {
    console.log(`\n❌ Frontend server exited with code ${code}`);
    backend.kill();
    process.exit(code);
  });
}, 2000);

