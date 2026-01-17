
import React, { useState, useEffect } from 'react';
import { AnalysisResult, HistoryItem } from './types';
import { analyzeSQLQuery } from './services/ollamaService';
import { testMySQLConnection, executeExplain, executeExplainAnalyze, parseExecutionStats, MySQLConnection } from './services/mysqlService';
import { AnalysisView } from './components/AnalysisView';

const App: React.FC = () => {
  const [query, setQuery] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  
  // MySQL Specific Connection State
  const [credentials, setCredentials] = useState({
    host: '127.0.0.1',
    port: '3306',
    database: '',
    user: 'root',
    password: ''
  });
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);

  const disconnectMySQL = () => {
    console.log("🔌 [MySQL] Disconnecting...");
    setIsConnected(false);
    setResult(null);
    setError(null);
    console.log("✅ [MySQL] Disconnected");
  };

  const refreshConnection = async () => {
    if (isConnected) {
      console.log("🔄 [MySQL] Refreshing connection...");
      setIsConnected(false);
      await new Promise(resolve => setTimeout(resolve, 500));
      await connectToMySQL();
    }
  };

  const exportAnalysis = () => {
    if (!result) return;
    
    const exportData = {
      timestamp: new Date().toISOString(),
      query: query,
      analysis: result,
      connection: {
        host: credentials.host,
        database: credentials.database,
        user: credentials.user
      }
    };

    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sql-analysis-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    console.log("💾 [App] Analysis exported");
  };

  useEffect(() => {
    console.log("📱 [App] Component mounted, initializing...");
    const saved = localStorage.getItem('sql-analyzer-history');
    if (saved) {
      try {
        const parsedHistory = JSON.parse(saved);
        console.log("📚 [App] History loaded from localStorage:", {
          itemCount: parsedHistory.length,
          timestamp: new Date().toISOString()
        });
        setHistory(parsedHistory);
      } catch (e) {
        console.error("❌ [App] Failed to load history from localStorage:", e);
      }
    } else {
      console.log("📚 [App] No history found in localStorage");
    }
  }, []);

  const connectToMySQL = async () => {
    console.log("🔌 [MySQL] Starting MySQL connection...");
    console.log("📋 [MySQL] Connection credentials:", {
      host: credentials.host,
      port: credentials.port,
      user: credentials.user,
      database: credentials.database,
      hasPassword: !!credentials.password,
      timestamp: new Date().toISOString()
    });
    
    if (!credentials.database) {
      console.error("❌ [MySQL] Database name not specified");
      setError("Please specify a database name.");
      return;
    }
    
    setIsConnecting(true);
    setError(null);
    
    try {
      const connection: MySQLConnection = {
        host: credentials.host,
        port: credentials.port,
        user: credentials.user,
        password: credentials.password,
        database: credentials.database
      };
      
      console.log("🔗 [MySQL] Testing real MySQL connection...");
      const testResult = await testMySQLConnection(connection);
      
      if (!testResult.success) {
        throw new Error(testResult.message || "Connection test failed");
      }
      
      console.log("✅ [MySQL] Connection successful!");
      console.log("✅ [MySQL] MySQL Version:", testResult.version);
      console.log("✅ [MySQL] Connected to:", {
        host: credentials.host,
        port: credentials.port,
        database: credentials.database,
        user: credentials.user
      });
      
      setIsConnected(true);
    } catch (error: any) {
      console.error("❌ [MySQL] Connection failed:", error);
      setError("Failed to connect to MySQL: " + error.message + ". Make sure the backend server is running on http://localhost:3001");
    } finally {
      setIsConnecting(false);
    }
  };

  const handleAnalyze = async () => {
    console.log("🚀 [App] Analysis requested");
    console.log("📝 [App] Query:", query.substring(0, 100) + (query.length > 100 ? "..." : ""));
    
    if (!query.trim()) {
      console.warn("⚠️ [App] Empty query, aborting");
      return;
    }
    
    if (!isConnected) {
      console.error("❌ [App] MySQL not connected, aborting");
      setError("Establish a database connection first.");
      return;
    }

    console.log("✅ [App] Starting analysis...");
    setIsAnalyzing(true);
    setError(null);

    try {
      const analysisStartTime = Date.now();
      console.log("⏱️ [App] Analysis start time:", new Date().toISOString());
      
      const connection: MySQLConnection = {
        host: credentials.host,
        port: credentials.port,
        user: credentials.user,
        password: credentials.password,
        database: credentials.database
      };
      
      // Step 1: Execute EXPLAIN
      console.log("📊 [App] Step 1: Executing EXPLAIN...");
      let explainPlan;
      let explainAnalyze;
      let executionStats;
      
      try {
        explainPlan = await executeExplain(query, connection);
        console.log("✅ [App] EXPLAIN completed:", explainPlan.length, "rows");
        
        // Step 2: Try EXPLAIN ANALYZE (if MySQL 8.0.18+)
        try {
          explainAnalyze = await executeExplainAnalyze(query, connection);
          console.log("✅ [App] EXPLAIN ANALYZE completed:", explainAnalyze.length, "rows");
        } catch (analyzeError: any) {
          console.warn("⚠️ [App] EXPLAIN ANALYZE not available:", analyzeError.message);
        }
        
        // Step 3: Parse execution statistics
        executionStats = parseExecutionStats(explainPlan, explainAnalyze);
        console.log("✅ [App] Execution stats parsed:", executionStats);
      } catch (explainError: any) {
        console.error("❌ [App] EXPLAIN execution failed:", explainError);
        // Continue with analysis even if EXPLAIN fails
      }
      
      // Step 4: Get AI analysis with EXPLAIN data
      console.log("🤖 [App] Step 2: Getting AI analysis from Ollama...");
      const analysis = await analyzeSQLQuery(query, credentials, explainPlan, explainAnalyze, executionStats);
      
      const analysisDuration = Date.now() - analysisStartTime;
      console.log("⏱️ [App] Total analysis duration:", analysisDuration, "ms");
      console.log("✅ [App] Analysis completed successfully");
      console.log("📊 [App] Analysis result:", {
        hasSummary: !!analysis.summary,
        risksCount: analysis.risks?.length || 0,
        optimizationsCount: analysis.optimizations?.length || 0,
        estimatedImpact: analysis.estimatedImpact,
        hasExplainPlan: !!analysis.explainPlan,
        hasExecutionStats: !!analysis.executionStats
      });
      
      setResult(analysis);
      
      const newHistoryItem: HistoryItem = {
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        query: query,
        analysis: analysis
      };
      
      console.log("💾 [App] Saving to history:", {
        id: newHistoryItem.id,
        timestamp: new Date(newHistoryItem.timestamp).toISOString()
      });
      
      setHistory(prev => {
        const updated = [newHistoryItem, ...prev];
        // Save to localStorage
        try {
          localStorage.setItem('sql-analyzer-history', JSON.stringify(updated));
          console.log("✅ [App] History saved to localStorage");
        } catch (e) {
          console.error("❌ [App] Failed to save history to localStorage:", e);
        }
        return updated;
      });
    } catch (err: any) {
      console.error("❌ [App] Analysis error:", err);
      console.error("❌ [App] Error details:", {
        message: err.message,
        stack: err.stack,
        name: err.name
      });
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setIsAnalyzing(false);
      console.log("🏁 [App] Analysis process finished");
    }
  };

  return (
    <div className="min-h-screen pb-20">
      <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-50 backdrop-blur-md bg-opacity-90">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-orange-600 rounded-lg flex items-center justify-center shadow-lg shadow-orange-500/20">
              <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight"><span className="text-orange-400">SQLPilot</span></h1>
              <p className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Created by Ashokkumar Pudhuraja</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium transition-all ${
              isConnected ? 'bg-orange-500/10 border-orange-500/30 text-orange-400' : 'bg-slate-800 border-slate-700 text-slate-400'
            }`}>
              <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-orange-400 animate-pulse' : 'bg-slate-600'}`} />
              {isConnected ? `MySQL: ${credentials.database}` : 'MySQL Offline'}
            </div>
            {isConnected && (
              <>
                <button
                  onClick={refreshConnection}
                  disabled={isConnecting}
                  className="px-3 py-1.5 bg-blue-500/10 border border-blue-500/30 text-blue-400 rounded-full text-xs font-medium hover:bg-blue-500/20 hover:border-blue-500/40 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  title="Refresh Connection"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  Refresh
                </button>
                <button
                  onClick={disconnectMySQL}
                  className="px-3 py-1.5 bg-red-500/10 border border-red-500/30 text-red-400 rounded-full text-xs font-medium hover:bg-red-500/20 hover:border-red-500/40 transition-all cursor-pointer flex items-center gap-2"
                  title="Disconnect"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  Disconnect
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 mt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-slate-800/30 border border-slate-700/50 p-6 rounded-2xl shadow-xl">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">MySQL Credentials</h3>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-500 uppercase font-bold">Host</label>
                    <input type="text" value={credentials.host} onChange={e => setCredentials({...credentials, host: e.target.value})} className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-xs text-slate-200 outline-none focus:border-orange-500 hover:border-slate-600 transition-colors" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-500 uppercase font-bold">Port</label>
                    <input type="text" value={credentials.port} onChange={e => setCredentials({...credentials, port: e.target.value})} className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-xs text-slate-200 outline-none focus:border-orange-500 hover:border-slate-600 transition-colors" />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-500 uppercase font-bold">User</label>
                  <input type="text" value={credentials.user} onChange={e => setCredentials({...credentials, user: e.target.value})} className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-xs text-slate-200 outline-none hover:border-slate-600 focus:border-orange-500 transition-colors" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-500 uppercase font-bold">Password</label>
                  <input type="password" value={credentials.password} onChange={e => setCredentials({...credentials, password: e.target.value})} className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-xs text-slate-200 outline-none hover:border-slate-600 focus:border-orange-500 transition-colors" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-500 uppercase font-bold">Database</label>
                  <input type="text" placeholder="e.g. production_v2" value={credentials.database} onChange={e => setCredentials({...credentials, database: e.target.value})} className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-xs text-slate-200 outline-none hover:border-slate-600 focus:border-orange-500 transition-colors" />
                </div>
                
                <button 
                  onClick={connectToMySQL}
                  disabled={isConnecting || isConnected}
                  className={`w-full py-2 rounded font-bold text-xs transition-all ${
                    isConnected ? 'bg-green-600/20 text-green-400 cursor-default' : 'bg-slate-700 hover:bg-slate-600 hover:scale-[1.02] active:scale-[0.98] text-white'
                  }`}
                  title={isConnected ? 'Already connected' : 'Connect to MySQL database'}
                >
                  {isConnecting ? 'Verifying...' : isConnected ? 'MySQL Connected' : 'Test Connection'}
                </button>
              </div>
            </div>

            <div className="bg-slate-800/30 border border-slate-700/50 p-6 rounded-2xl shadow-xl backdrop-blur-sm">
              <label className="block text-sm font-medium text-slate-300 mb-3">Input MySQL Query</label>
              <textarea
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="EXPLAIN ANALYZE SELECT..."
                className="w-full h-48 bg-slate-900/80 border border-slate-700 rounded-xl p-4 text-orange-200 code-font text-sm focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none transition-all resize-none shadow-inner hover:border-slate-600"
              />
              <div className="flex gap-3 mt-6">
                <button
                  onClick={handleAnalyze}
                  disabled={isAnalyzing || !query.trim()}
                  className={`flex-1 py-3 px-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg ${
                    isAnalyzing 
                      ? 'bg-slate-700 text-slate-400 cursor-not-allowed' 
                      : 'bg-orange-600 hover:bg-orange-500 hover:scale-[1.02] active:scale-[0.98] text-white shadow-orange-600/20'
                  }`}
                  title="Analyze SQL query with AI"
                >
                  {isAnalyzing ? (
                    <span className="flex items-center gap-2">
                      <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Analyzing...
                    </span>
                  ) : (
                    <>
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                      </svg>
                      AI Analyse Query
                    </>
                  )}
                </button>
                {result && (
                  <button
                    onClick={exportAnalysis}
                    className="px-4 py-3 bg-slate-700 hover:bg-slate-600 hover:scale-[1.02] active:scale-[0.98] text-white rounded-xl font-bold transition-all shadow-lg flex items-center justify-center gap-2"
                    title="Export analysis as JSON"
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Export
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-8">
            {!result && !isAnalyzing && !error && (
              <div className="h-full min-h-[500px] flex flex-col items-center justify-center p-12 text-center bg-slate-800/5 border-2 border-dashed border-slate-800 rounded-3xl">
                <div className="w-24 h-24 bg-slate-800/50 rounded-full flex items-center justify-center mb-6 shadow-xl">
                   <svg className="w-12 h-12 text-orange-500/50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <h2 className="text-2xl font-bold text-slate-300 mb-2">SQL Performance Analyzer</h2>
                <p className="text-slate-500 max-w-sm">
                  Connect to your MySQL instance and let AI analyze your query execution plans with detailed insights and optimizations.
                </p>
              </div>
            )}

            {isAnalyzing && (
              <div className="space-y-6">
                <div className="flex items-center gap-3 text-orange-400 font-bold text-sm animate-pulse mb-2">
                  <span className="w-2 h-2 bg-orange-400 rounded-full" />
                  AI ANALYZING QUERY...
                </div>
                <div className="grid grid-cols-3 gap-6">
                   <div className="col-span-2 h-48 bg-slate-800/40 rounded-2xl"></div>
                   <div className="h-48 bg-slate-800/40 rounded-2xl"></div>
                </div>
                <div className="h-64 bg-slate-800/40 rounded-2xl"></div>
              </div>
            )}

            {error && (
              <div className="p-6 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-4 text-red-400">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <h3 className="font-bold">Error</h3>
                  <p className="text-sm opacity-80">{error}</p>
                </div>
              </div>
            )}

            {result && <AnalysisView result={result} query={query} />}
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
