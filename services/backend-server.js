/**
 * Simple Express backend server for MySQL connections
 * 
 * To run this server:
 * 1. Install dependencies: npm install express mysql2 cors
 * 2. Run: node services/backend-server.js
 * 3. The server will start on http://localhost:3001
 * 
 * Or add to package.json scripts:
 * "server": "node services/backend-server.js"
 */

import express from 'express';
import mysql from 'mysql2/promise';
import cors from 'cors';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Test MySQL connection
app.post('/api/mysql/test', async (req, res) => {
  const { host, port, user, password, database } = req.body;
  
  console.log(`[MySQL] Testing connection to ${host}:${port}/${database}`);
  
  let connection;
  try {
    connection = await mysql.createConnection({
      host: host || 'localhost',
      port: parseInt(port) || 3306,
      user: user || 'root',
      password: password || '',
      database: database
    });

    // Get MySQL version
    const [rows] = await connection.execute('SELECT VERSION() as version');
    const version = rows[0]?.version || 'Unknown';

    await connection.end();
    
    res.json({
      success: true,
      message: 'Connection successful',
      version: version
    });
  } catch (error) {
    console.error('[MySQL] Connection error:', error.message);
    if (connection) {
      await connection.end().catch(() => {});
    }
    res.status(500).json({
      success: false,
      message: error.message || 'Connection failed'
    });
  }
});

// Execute EXPLAIN
app.post('/api/mysql/explain', async (req, res) => {
  const { query, connection: conn } = req.body;
  const { host, port, user, password, database } = conn;
  
  console.log(`[MySQL] Executing EXPLAIN for query on ${database}`);
  
  let dbConnection;
  try {
    dbConnection = await mysql.createConnection({
      host: host || 'localhost',
      port: parseInt(port) || 3306,
      user: user || 'root',
      password: password || '',
      database: database
    });

    const explainQuery = `EXPLAIN ${query}`;
    const [rows] = await dbConnection.execute(explainQuery);
    
    await dbConnection.end();
    
    res.json({
      success: true,
      data: rows
    });
  } catch (error) {
    console.error('[MySQL] EXPLAIN error:', error.message);
    if (dbConnection) {
      await dbConnection.end().catch(() => {});
    }
    res.status(500).json({
      success: false,
      message: error.message || 'EXPLAIN execution failed'
    });
  }
});

// Execute EXPLAIN ANALYZE (MySQL 8.0.18+)
app.post('/api/mysql/explain-analyze', async (req, res) => {
  const { query, connection: conn } = req.body;
  const { host, port, user, password, database } = conn;
  
  console.log(`[MySQL] Executing EXPLAIN ANALYZE for query on ${database}`);
  
  let dbConnection;
  try {
    dbConnection = await mysql.createConnection({
      host: host || 'localhost',
      port: parseInt(port) || 3306,
      user: user || 'root',
      password: password || '',
      database: database
    });

    // Check MySQL version first
    const [versionRows] = await dbConnection.execute('SELECT VERSION() as version');
    const version = versionRows[0]?.version || '';
    console.log(`[MySQL] Version detected: ${version}`);
    
    // Parse version: MySQL version format is "major.minor.patch" (e.g., "8.0.35")
    const versionParts = version.split('.');
    const majorVersion = parseInt(versionParts[0]) || 0;
    const minorVersion = parseInt(versionParts[1]) || 0;
    const patchVersion = parseInt(versionParts[2]) || 0;
    
    // EXPLAIN ANALYZE was introduced in MySQL 8.0.18
    // For 8.0.x versions, we need patch >= 18
    // For 8.x.x where x > 0, it's supported
    // For 9.x.x and above, it's supported
    const isSupported = majorVersion > 8 || 
                       (majorVersion === 8 && minorVersion > 0) ||
                       (majorVersion === 8 && minorVersion === 0 && patchVersion >= 18);

    if (!isSupported) {
      throw new Error(`EXPLAIN ANALYZE requires MySQL 8.0.18 or higher. Your version: ${version}`);
    }
    
    console.log(`[MySQL] EXPLAIN ANALYZE is supported for version ${version}`);

    // Execute EXPLAIN ANALYZE - returns tree format string
    const explainQuery = `EXPLAIN ANALYZE ${query}`;
    const [rows] = await dbConnection.execute(explainQuery);
    
    console.log(`[MySQL] EXPLAIN ANALYZE returned ${rows.length} rows`);
    console.log(`[MySQL] Raw result:`, JSON.stringify(rows[0], null, 2));
    
    // Parse tree format output
    let parsedRows = [];
    let actualRowCount = null;
    let totalExecutionTime = 0;
    
    if (rows && rows.length > 0) {
      const explainText = rows[0].EXPLAIN || rows[0].explain || JSON.stringify(rows[0]);
      
      // Parse tree format: extract (actual time=X..Y rows=Z loops=N) patterns
      const timeRowPattern = /\(actual\s+time=([0-9.]+)\.\.([0-9.]+)\s+rows=([0-9.]+)\s+loops=([0-9.]+)\)/gi;
      const matches = [...explainText.matchAll(timeRowPattern)];
      
      console.log(`[MySQL] Found ${matches.length} execution nodes in tree format`);
      
      // Extract root node (first match is usually the final result)
      if (matches.length > 0) {
        const rootMatch = matches[0];
        const startTime = parseFloat(rootMatch[1]);
        const endTime = parseFloat(rootMatch[2]);
        const rowsValue = parseFloat(rootMatch[3]);
        const loops = parseFloat(rootMatch[4]);
        
        // Root node represents final result
        actualRowCount = Math.floor(rowsValue * loops);
        totalExecutionTime = endTime; // End time is total execution time
        
        console.log(`[MySQL] Root node: ${actualRowCount} rows, ${totalExecutionTime}ms execution time`);
        
        // Create structured row from root
        parsedRows.push({
          id: 1,
          select_type: 'SIMPLE',
          table: null,
          type: null,
          possible_keys: null,
          key: null,
          key_len: null,
          ref: null,
          rows: Math.floor(rowsValue),
          filtered: 100,
          Extra: `actual time=${startTime}..${endTime} rows=${rowsValue} loops=${loops}`,
          actual_time: totalExecutionTime,
          actual_rows: actualRowCount,
          loops: loops
        });
      }
      
      // Also try to extract from other nodes for detailed breakdown
      matches.forEach((match, index) => {
        if (index > 0) { // Skip root, already added
          const startTime = parseFloat(match[1]);
          const endTime = parseFloat(match[2]);
          const rowsValue = parseFloat(match[3]);
          const loops = parseFloat(match[4]);
          
          // Try to extract operation name from context
          const contextStart = Math.max(0, match.index - 100);
          const contextEnd = Math.min(explainText.length, match.index + 200);
          const context = explainText.substring(contextStart, contextEnd);
          
          // Extract operation type
          let operationType = 'unknown';
          if (context.includes('Table scan')) operationType = 'ALL';
          else if (context.includes('Index')) operationType = 'index';
          else if (context.includes('Aggregate')) operationType = 'aggregate';
          else if (context.includes('Filter')) operationType = 'filter';
          else if (context.includes('Nested loop')) operationType = 'join';
          
          // Extract table name if present
          const tableMatch = context.match(/(?:on|using)\s+(\w+)/i);
          const tableName = tableMatch ? tableMatch[1] : null;
          
          parsedRows.push({
            id: index + 1,
            select_type: 'SIMPLE',
            table: tableName,
            type: operationType,
            possible_keys: null,
            key: null,
            key_len: null,
            ref: null,
            rows: Math.floor(rowsValue),
            filtered: 100,
            Extra: `actual time=${startTime}..${endTime} rows=${rowsValue} loops=${loops}`,
            actual_time: endTime,
            actual_rows: Math.floor(rowsValue * loops),
            loops: loops
          });
        }
      });
    }
    
    // If we couldn't parse tree format, try to get row count from actual query
    if (actualRowCount === null) {
      try {
        const queryUpper = query.trim().toUpperCase();
        if (queryUpper.startsWith('SELECT') && queryUpper.includes('FROM')) {
          const simpleMatch = queryUpper.match(/SELECT\s+\*\s+FROM\s+(\w+)(?:\s|$)/i);
          if (simpleMatch) {
            const tableName = simpleMatch[1];
            const [countResult] = await dbConnection.execute(`SELECT COUNT(*) as cnt FROM ${tableName}`);
            actualRowCount = countResult[0]?.cnt || 0;
            console.log(`[MySQL] Actual row count from table ${tableName}: ${actualRowCount}`);
          }
        }
      } catch (countError) {
        console.log(`[MySQL] Could not get actual row count: ${countError.message}`);
      }
    }
    
    await dbConnection.end();
    
    // Return parsed structured data
    res.json({
      success: true,
      data: parsedRows.length > 0 ? parsedRows : rows, // Use parsed if available, else raw
      actualRowCount: actualRowCount,
      executionTime: totalExecutionTime > 0 ? totalExecutionTime : null
    });
  } catch (error) {
    console.error('[MySQL] EXPLAIN ANALYZE error:', error.message);
    if (dbConnection) {
      await dbConnection.end().catch(() => {});
    }
    res.status(500).json({
      success: false,
      message: error.message || 'EXPLAIN ANALYZE execution failed'
    });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 MySQL API server running on http://localhost:${PORT}`);
  console.log(`📝 Endpoints:`);
  console.log(`   POST /api/mysql/test`);
  console.log(`   POST /api/mysql/explain`);
  console.log(`   POST /api/mysql/explain-analyze`);
});

