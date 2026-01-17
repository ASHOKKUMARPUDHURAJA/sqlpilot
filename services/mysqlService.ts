
import { ExplainRow, ExplainAnalyzeRow, ExecutionStats } from "../types";

// Backend API endpoint - update this to match your backend server
const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3001/api";

export interface MySQLConnection {
  host: string;
  port: string;
  user: string;
  password: string;
  database: string;
}

export interface ConnectionTestResult {
  success: boolean;
  message: string;
  version?: string;
}

/**
 * Test MySQL connection
 */
export const testMySQLConnection = async (connection: MySQLConnection): Promise<ConnectionTestResult> => {
  console.log("🔌 [MySQL] Testing connection to:", connection.host, connection.database);
  
  try {
    const response = await fetch(`${API_BASE_URL}/mysql/test`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(connection)
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || `Connection failed: ${response.statusText}`);
    }

    const result = await response.json();
    console.log("✅ [MySQL] Connection test successful:", result);
    return result;
  } catch (error: any) {
    console.error("❌ [MySQL] Connection test failed:", error);
    throw error;
  }
};

/**
 * Execute EXPLAIN query
 */
export const executeExplain = async (query: string, connection: MySQLConnection): Promise<ExplainRow[]> => {
  console.log("📊 [MySQL] Executing EXPLAIN for query");
  
  try {
    const response = await fetch(`${API_BASE_URL}/mysql/explain`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query,
        connection
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || `EXPLAIN failed: ${response.statusText}`);
    }

    const result = await response.json();
    console.log("✅ [MySQL] EXPLAIN result:", result);
    return result.data || [];
  } catch (error: any) {
    console.error("❌ [MySQL] EXPLAIN execution failed:", error);
    throw error;
  }
};

/**
 * Execute EXPLAIN ANALYZE (MySQL 8.0.18+)
 */
export const executeExplainAnalyze = async (query: string, connection: MySQLConnection): Promise<ExplainAnalyzeRow[]> => {
  console.log("📊 [MySQL] Executing EXPLAIN ANALYZE for query");
  
  try {
    const response = await fetch(`${API_BASE_URL}/mysql/explain-analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query,
        connection
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || `EXPLAIN ANALYZE failed: ${response.statusText}`);
    }

    const result = await response.json();
    console.log("✅ [MySQL] EXPLAIN ANALYZE result:", result);
    
    // Backend now returns parsed structured data
    const rows = result.data || [];
    
    // If backend provided actualRowCount and executionTime, add them to first row
    if (rows.length > 0) {
      if (result.actualRowCount !== null && result.actualRowCount !== undefined) {
        rows[0].actual_row_count = result.actualRowCount;
      }
      if (result.executionTime !== null && result.executionTime !== undefined) {
        rows[0].actual_time = result.executionTime;
      }
    }
    
    return rows;
  } catch (error: any) {
    console.error("❌ [MySQL] EXPLAIN ANALYZE execution failed:", error);
    // EXPLAIN ANALYZE might not be available in older MySQL versions
    console.warn("⚠️ [MySQL] EXPLAIN ANALYZE not available, falling back to EXPLAIN");
    throw error;
  }
};

/**
 * Parse EXPLAIN results and extract execution statistics
 */
export const parseExecutionStats = (explainRows: ExplainRow[], explainAnalyzeRows?: ExplainAnalyzeRow[]): ExecutionStats => {
  console.log("📈 [MySQL] Parsing execution statistics");
  
  let totalRowsExamined = 0;
  let totalRowsReturned = 0;
  let executionTime = 0;
  let queryCost = 0;
  let hasFullTableScan = false;
  let hasTemporaryTable = false;
  let hasFilesort = false;
  const indexUsage: string[] = [];
  let joinCount = 0;

  explainRows.forEach((row) => {
    // Count rows examined
    totalRowsExamined += row.rows || 0;
    
    // Check for full table scan
    if (row.type === 'ALL' && !row.key) {
      hasFullTableScan = true;
    }
    
    // Check for temporary table
    if (row.Extra?.includes('Using temporary')) {
      hasTemporaryTable = true;
    }
    
    // Check for filesort
    if (row.Extra?.includes('Using filesort')) {
      hasFilesort = true;
    }
    
    // Track index usage
    if (row.key) {
      indexUsage.push(`${row.table}.${row.key}`);
    }
    
    // Count joins
    if (row.select_type === 'SIMPLE' && row.table && row.ref) {
      joinCount++;
    }
  });

  // Use EXPLAIN ANALYZE data if available
  if (explainAnalyzeRows && explainAnalyzeRows.length > 0) {
    console.log("📊 [MySQL] Processing EXPLAIN ANALYZE data...");
    console.log("📊 [MySQL] EXPLAIN ANALYZE rows:", JSON.stringify(explainAnalyzeRows, null, 2));
    
    // Get root/final row (first row is usually the final result)
    const rootRow = explainAnalyzeRows[0];
    
    // Check if we have actual_row_count from backend parsing
    if (rootRow && rootRow.actual_row_count !== undefined && rootRow.actual_row_count !== null) {
      totalRowsReturned = rootRow.actual_row_count;
      console.log(`[MySQL] Using actual row count from backend parsing: ${totalRowsReturned}`);
    } else if (rootRow && rootRow.actual_rows !== undefined && rootRow.actual_rows !== null) {
      totalRowsReturned = rootRow.actual_rows;
      console.log(`[MySQL] Using actual_rows from EXPLAIN ANALYZE: ${totalRowsReturned}`);
    } else if (rootRow && rootRow.rows !== undefined && rootRow.rows !== null) {
      // Use rows field with filtered percentage
      const filtered = rootRow.filtered || 100;
      totalRowsReturned = Math.floor((rootRow.rows || 0) * (filtered / 100));
      console.log(`[MySQL] Estimated rows returned: ${totalRowsReturned} (${rootRow.rows} rows * ${filtered}% filtered)`);
    }
    
    // Extract execution time - use actual_time from root row if available
    if (rootRow && rootRow.actual_time !== undefined && rootRow.actual_time !== null) {
      const timeValue = typeof rootRow.actual_time === 'string' 
        ? parseFloat(rootRow.actual_time.replace(/[^0-9.]/g, '')) 
        : rootRow.actual_time;
      executionTime = timeValue > 0 ? (timeValue < 1 ? timeValue * 1000 : timeValue) : 0;
      console.log(`[MySQL] Using actual_time from root row: ${executionTime}ms`);
    } else {
      // Fallback: parse from Extra field
      explainAnalyzeRows.forEach((row) => {
        if (row.Extra) {
          // Pattern: "actual time=29058..29058" - use the second number (end time)
          const timeMatch = row.Extra.match(/actual\s+time=([0-9.]+)\.\.([0-9.]+)/i);
          if (timeMatch) {
            const endTime = parseFloat(timeMatch[2]);
            if (endTime > executionTime) {
              executionTime = endTime; // Use maximum time (root execution time)
            }
          }
        }
      });
    }
    
    console.log(`[MySQL] EXPLAIN ANALYZE results: ${totalRowsReturned} rows returned, ${executionTime}ms execution time`);
  } else {
    // For EXPLAIN (without ANALYZE), we can only estimate
    // The rows field in EXPLAIN is estimated rows examined, not returned
    // We'll use filtered percentage to estimate rows returned
    let estimatedReturned = 0;
    explainRows.forEach((row) => {
      const filtered = row.filtered || 100;
      estimatedReturned += Math.floor((row.rows || 0) * (filtered / 100));
    });
    totalRowsReturned = estimatedReturned || Math.floor(totalRowsExamined * 0.1);
    console.log(`[MySQL] Estimated rows returned: ${totalRowsReturned} (from EXPLAIN only)`);
  }

  // Estimate query cost based on rows and operations
  queryCost = totalRowsExamined * 0.1 + (hasTemporaryTable ? 50 : 0) + (hasFilesort ? 30 : 0);

  const stats: ExecutionStats = {
    totalRowsExamined,
    totalRowsReturned,
    executionTime: executionTime || 0,
    queryCost,
    hasFullTableScan,
    hasTemporaryTable,
    hasFilesort,
    indexUsage: [...new Set(indexUsage)], // Remove duplicates
    joinCount
  };

  console.log("📊 [MySQL] Parsed execution stats:", stats);
  return stats;
};

