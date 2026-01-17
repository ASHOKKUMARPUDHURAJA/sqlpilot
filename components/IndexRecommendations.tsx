
import React from 'react';
import { ExplainRow, ExecutionStats } from '../types';

interface IndexRecommendationsProps {
  explainPlan?: ExplainRow[];
  executionStats?: ExecutionStats;
  query: string;
}

export const IndexRecommendations: React.FC<IndexRecommendationsProps> = ({ 
  explainPlan, 
  executionStats,
  query 
}) => {
  if (!explainPlan || explainPlan.length === 0) {
    return null;
  }

  const recommendations: Array<{ table: string; column: string; reason: string; priority: 'High' | 'Medium' | 'Low' }> = [];

  explainPlan.forEach((row) => {
    // Full table scan - high priority index needed
    if (row.type === 'ALL' && !row.key && row.table) {
      // Try to extract column from WHERE clause (simplified)
      const queryUpper = query.toUpperCase();
      const tableUpper = row.table.toUpperCase();
      const tableIndex = queryUpper.indexOf(tableUpper);
      
      if (tableIndex !== -1) {
        // Look for WHERE clause after table name
        const afterTable = queryUpper.substring(tableIndex + tableUpper.length);
        const whereIndex = afterTable.indexOf('WHERE');
        
        if (whereIndex !== -1) {
          const whereClause = afterTable.substring(whereIndex + 5, whereIndex + 100);
          const conditions = whereClause.split('AND')[0].split('OR')[0];
          const columnMatch = conditions.match(/(\w+)\s*[=<>]/);
          
          if (columnMatch && columnMatch[1]) {
            recommendations.push({
              table: row.table,
              column: columnMatch[1],
              reason: 'Full table scan detected - index on WHERE column would improve performance',
              priority: 'High'
            });
          }
        }
      }
      
      if (recommendations.length === 0) {
        recommendations.push({
          table: row.table,
          column: 'id or primary key',
          reason: 'Full table scan detected - consider adding indexes on frequently queried columns',
          priority: 'High'
        });
      }
    }

    // Filesort - index on ORDER BY column
    if (row.Extra?.includes('Using filesort') && row.table) {
      const queryUpper = query.toUpperCase();
      const orderByMatch = queryUpper.match(/ORDER\s+BY\s+(\w+)/);
      if (orderByMatch && orderByMatch[1]) {
        recommendations.push({
          table: row.table,
          column: orderByMatch[1],
          reason: 'Filesort operation - index on ORDER BY column would eliminate sorting',
          priority: 'Medium'
        });
      }
    }

    // Join without index
    if (row.ref && !row.key && row.table) {
      const refParts = row.ref.split('.');
      if (refParts.length > 0) {
        recommendations.push({
          table: row.table,
          column: refParts[refParts.length - 1],
          reason: 'Join operation without index - index on join column would improve performance',
          priority: 'High'
        });
      }
    }
  });

  // Remove duplicates
  const uniqueRecommendations = recommendations.filter((rec, index, self) =>
    index === self.findIndex(r => r.table === rec.table && r.column === rec.column)
  );

  if (uniqueRecommendations.length === 0 && !executionStats?.hasFullTableScan) {
    return (
      <div className="bg-slate-800/50 border border-slate-700 p-6 rounded-xl">
        <h3 className="text-lg font-bold text-slate-100 mb-4 flex items-center gap-2">
          <svg className="w-5 h-5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Index Recommendations
        </h3>
        <div className="text-slate-400 text-sm">
          ✅ No critical index recommendations. Your query appears to be using indexes efficiently.
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-800/50 border border-slate-700 p-6 rounded-xl">
      <h3 className="text-lg font-bold text-slate-100 mb-4 flex items-center gap-2">
        <svg className="w-5 h-5 text-yellow-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
        Index Recommendations
      </h3>
      <div className="space-y-3">
        {uniqueRecommendations.map((rec, idx) => (
          <div 
            key={idx} 
            className={`p-4 rounded-lg border ${
              rec.priority === 'High' ? 'bg-red-500/10 border-red-500/30' :
              rec.priority === 'Medium' ? 'bg-yellow-500/10 border-yellow-500/30' :
              'bg-blue-500/10 border-blue-500/30'
            }`}
          >
            <div className="flex items-start justify-between mb-2">
              <div>
                <div className="font-bold text-slate-200 text-sm">
                  {rec.table}.{rec.column}
                </div>
                <div className="text-xs text-slate-400 mt-1">{rec.reason}</div>
              </div>
              <span className={`px-2 py-1 rounded text-xs font-bold ${
                rec.priority === 'High' ? 'bg-red-500/20 text-red-400' :
                rec.priority === 'Medium' ? 'bg-yellow-500/20 text-yellow-400' :
                'bg-blue-500/20 text-blue-400'
              }`}>
                {rec.priority}
              </span>
            </div>
            <div className="mt-2 text-xs text-slate-500 font-mono bg-slate-900/50 p-2 rounded">
              CREATE INDEX idx_{rec.table}_{rec.column} ON {rec.table}({rec.column});
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

