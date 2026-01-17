
import React from 'react';
import { ExplainRow, ExecutionStats } from '../types';

interface QueryComplexityViewProps {
  explainPlan?: ExplainRow[];
  executionStats?: ExecutionStats;
  query: string;
}

export const QueryComplexityView: React.FC<QueryComplexityViewProps> = ({ 
  explainPlan, 
  executionStats,
  query 
}) => {
  if (!explainPlan || explainPlan.length === 0) {
    return null;
  }

  // Analyze query complexity
  const queryUpper = query.toUpperCase();
  const hasJoin = queryUpper.includes('JOIN');
  const hasSubquery = (queryUpper.match(/SELECT/gi)?.length || 0) > 1;
  const hasUnion = queryUpper.includes('UNION');
  const hasGroupBy = queryUpper.includes('GROUP BY');
  const hasOrderBy = queryUpper.includes('ORDER BY');
  const hasHaving = queryUpper.includes('HAVING');
  const hasDistinct = queryUpper.includes('DISTINCT');
  
  // Count tables involved
  const tableCount = new Set(explainPlan.map(row => row.table).filter(Boolean)).size;
  
  // Calculate complexity score
  let complexityScore = 0;
  if (hasJoin) complexityScore += 20;
  if (hasSubquery) complexityScore += 25;
  if (hasUnion) complexityScore += 15;
  if (hasGroupBy) complexityScore += 15;
  if (hasOrderBy) complexityScore += 10;
  if (hasHaving) complexityScore += 10;
  if (hasDistinct) complexityScore += 5;
  if (tableCount > 3) complexityScore += 10;
  if (executionStats?.hasFullTableScan) complexityScore += 20;
  if (executionStats?.hasTemporaryTable) complexityScore += 15;
  if (executionStats?.hasFilesort) complexityScore += 10;
  
  const complexityLevel = complexityScore < 30 ? 'Low' : complexityScore < 60 ? 'Medium' : complexityScore < 90 ? 'High' : 'Critical';
  const complexityColor = complexityScore < 30 ? 'text-green-400' : complexityScore < 60 ? 'text-yellow-400' : complexityScore < 90 ? 'text-orange-400' : 'text-red-400';

  return (
    <div className="bg-slate-800/50 border border-slate-700 p-6 rounded-xl">
      <h3 className="text-lg font-bold text-slate-100 mb-6 flex items-center gap-2">
        <svg className="w-5 h-5 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
        Query Complexity Analysis
      </h3>

      <div className="space-y-6">
        {/* Complexity Score */}
        <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-700/50">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-400">Complexity Score</span>
            <span className={`text-2xl font-bold ${complexityColor}`}>
              {complexityScore}/100
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex-1 h-3 bg-slate-800 rounded-full overflow-hidden">
              <div 
                className={`h-full transition-all duration-1000 ${
                  complexityScore < 30 ? 'bg-green-500' : 
                  complexityScore < 60 ? 'bg-yellow-500' : 
                  complexityScore < 90 ? 'bg-orange-500' : 'bg-red-500'
                }`}
                style={{ width: `${Math.min(100, complexityScore)}%` }}
              />
            </div>
            <span className={`text-xs font-bold px-2 py-1 rounded ${complexityColor} bg-opacity-20`}>
              {complexityLevel}
            </span>
          </div>
        </div>

        {/* Query Features */}
        <div>
          <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-3">Query Features</h4>
          <div className="grid grid-cols-2 gap-2">
            <div className={`p-3 rounded-lg border ${hasJoin ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' : 'bg-slate-900/50 border-slate-700/50 text-slate-500'}`}>
              <div className="text-xs font-bold mb-1">JOINs</div>
              <div className="text-sm">{hasJoin ? 'Yes' : 'No'}</div>
            </div>
            <div className={`p-3 rounded-lg border ${hasSubquery ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' : 'bg-slate-900/50 border-slate-700/50 text-slate-500'}`}>
              <div className="text-xs font-bold mb-1">Subqueries</div>
              <div className="text-sm">{hasSubquery ? 'Yes' : 'No'}</div>
            </div>
            <div className={`p-3 rounded-lg border ${hasGroupBy ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' : 'bg-slate-900/50 border-slate-700/50 text-slate-500'}`}>
              <div className="text-xs font-bold mb-1">GROUP BY</div>
              <div className="text-sm">{hasGroupBy ? 'Yes' : 'No'}</div>
            </div>
            <div className={`p-3 rounded-lg border ${hasOrderBy ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' : 'bg-slate-900/50 border-slate-700/50 text-slate-500'}`}>
              <div className="text-xs font-bold mb-1">ORDER BY</div>
              <div className="text-sm">{hasOrderBy ? 'Yes' : 'No'}</div>
            </div>
            <div className={`p-3 rounded-lg border ${hasUnion ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' : 'bg-slate-900/50 border-slate-700/50 text-slate-500'}`}>
              <div className="text-xs font-bold mb-1">UNION</div>
              <div className="text-sm">{hasUnion ? 'Yes' : 'No'}</div>
            </div>
            <div className={`p-3 rounded-lg border ${hasDistinct ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' : 'bg-slate-900/50 border-slate-700/50 text-slate-500'}`}>
              <div className="text-xs font-bold mb-1">DISTINCT</div>
              <div className="text-sm">{hasDistinct ? 'Yes' : 'No'}</div>
            </div>
          </div>
        </div>

        {/* Execution Characteristics */}
        {executionStats && (
          <div>
            <h4 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-3">Execution Characteristics</h4>
            <div className="space-y-2">
              <div className="flex items-center justify-between p-2 bg-slate-900/50 rounded">
                <span className="text-sm text-slate-300">Tables Involved</span>
                <span className="text-sm font-bold text-slate-200">{tableCount}</span>
              </div>
              <div className="flex items-center justify-between p-2 bg-slate-900/50 rounded">
                <span className="text-sm text-slate-300">Join Operations</span>
                <span className="text-sm font-bold text-slate-200">{executionStats.joinCount}</span>
              </div>
              <div className="flex items-center justify-between p-2 bg-slate-900/50 rounded">
                <span className="text-sm text-slate-300">Indexes Used</span>
                <span className="text-sm font-bold text-slate-200">{executionStats.indexUsage.length}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

