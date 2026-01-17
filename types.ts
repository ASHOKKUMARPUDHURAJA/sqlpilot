
export interface ExplainRow {
  id: number;
  select_type: string;
  table: string;
  partitions: string | null;
  type: string;
  possible_keys: string | null;
  key: string | null;
  key_len: string | null;
  ref: string | null;
  rows: number;
  filtered: number;
  Extra: string | null;
}

export interface ExplainAnalyzeRow {
  id: number;
  select_type: string;
  table: string;
  partitions: string | null;
  type: string;
  possible_keys: string | null;
  key: string | null;
  key_len: string | null;
  ref: string | null;
  rows: number;
  filtered: number;
  Extra: string | null;
  actual_time?: number;
  actual_rows?: number;
  loops?: number;
}

export interface ExecutionStats {
  totalRowsExamined: number;
  totalRowsReturned: number;
  executionTime: number;
  queryCost: number;
  hasFullTableScan: boolean;
  hasTemporaryTable: boolean;
  hasFilesort: boolean;
  indexUsage: string[];
  joinCount: number;
}

export interface AnalysisResult {
  summary: string;
  risks: RiskItem[];
  optimizations: OptimizationItem[];
  estimatedImpact: 'Low' | 'Medium' | 'High' | 'Critical';
  explanation: string;
  suggestedQuery: string;
  performanceMetrics?: {
    estimatedCost: number;
    ioIntensity: number;
    cpuIntensity: number;
    memoryUsage: number;
  };
  explainPlan?: ExplainRow[];
  explainAnalyze?: ExplainAnalyzeRow[];
  executionStats?: ExecutionStats;
}

export interface RiskItem {
  type: string;
  description: string;
  severity: 'Low' | 'Medium' | 'High';
}

export interface OptimizationItem {
  title: string;
  action: string;
  benefit: string;
}

export interface HistoryItem {
  id: string;
  timestamp: number;
  query: string;
  analysis: AnalysisResult;
}

export interface DBConfig {
  host: string;
  port: string;
  database: string;
  user: string;
  dialect: 'PostgreSQL' | 'MySQL' | 'SQLite' | 'SQL Server';
}
