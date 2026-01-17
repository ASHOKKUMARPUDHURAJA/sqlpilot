
import React from 'react';
import { ExplainRow, ExplainAnalyzeRow, ExecutionStats } from '../types';

interface ExplainPlanViewProps {
  explainPlan?: ExplainRow[];
  explainAnalyze?: ExplainAnalyzeRow[];
  executionStats?: ExecutionStats;
}

export const ExplainPlanView: React.FC<ExplainPlanViewProps> = ({ 
  explainPlan, 
  explainAnalyze, 
  executionStats 
}) => {
  if (!explainPlan || explainPlan.length === 0) {
    return null;
  }

  const getTypeColor = (type: string) => {
    if (type === 'ALL') return 'text-red-400';
    if (type === 'index') return 'text-yellow-400';
    if (type === 'range') return 'text-orange-400';
    if (type === 'ref' || type === 'eq_ref') return 'text-green-400';
    return 'text-slate-400';
  };

  const getExtraBadges = (extra: string | null) => {
    if (!extra) return [];
    const badges = [];
    if (extra.includes('Using temporary')) badges.push({ text: 'Temp Table', color: 'bg-red-500/20 text-red-400' });
    if (extra.includes('Using filesort')) badges.push({ text: 'Filesort', color: 'bg-orange-500/20 text-orange-400' });
    if (extra.includes('Using index')) badges.push({ text: 'Index', color: 'bg-green-500/20 text-green-400' });
    if (extra.includes('Using where')) badges.push({ text: 'Where', color: 'bg-blue-500/20 text-blue-400' });
    return badges;
  };

  return (
    <div className="space-y-6">
      {/* Execution Statistics */}
      {executionStats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-slate-800/50 border border-slate-700 p-4 rounded-xl">
            <div className="text-xs text-slate-500 uppercase tracking-widest mb-1">Rows Examined</div>
            <div className="text-2xl font-bold text-slate-200">{executionStats.totalRowsExamined.toLocaleString()}</div>
          </div>
          <div className="bg-slate-800/50 border border-slate-700 p-4 rounded-xl">
            <div className="text-xs text-slate-500 uppercase tracking-widest mb-1">Rows Returned</div>
            <div className="text-2xl font-bold text-slate-200">
              {executionStats.totalRowsReturned > 0 
                ? executionStats.totalRowsReturned.toLocaleString()
                : explainAnalyze && explainAnalyze.length > 0
                ? '0'
                : 'N/A'}
            </div>
            {executionStats.totalRowsReturned === 0 && !explainAnalyze && (
              <div className="text-[10px] text-slate-500 mt-1">Use EXPLAIN ANALYZE</div>
            )}
          </div>
          <div className="bg-slate-800/50 border border-slate-700 p-4 rounded-xl">
            <div className="text-xs text-slate-500 uppercase tracking-widest mb-1">Execution Time</div>
            <div className="text-2xl font-bold text-slate-200">
              {executionStats.executionTime > 0 
                ? `${executionStats.executionTime.toFixed(2)}ms` 
                : executionStats.executionTime === 0 && explainAnalyze && explainAnalyze.length > 0
                ? '0ms'
                : 'N/A (Use EXPLAIN ANALYZE)'}
            </div>
            {executionStats.executionTime === 0 && !explainAnalyze && (
              <div className="text-[10px] text-slate-500 mt-1">EXPLAIN ANALYZE required for actual time</div>
            )}
          </div>
          <div className="bg-slate-800/50 border border-slate-700 p-4 rounded-xl">
            <div className="text-xs text-slate-500 uppercase tracking-widest mb-1">Query Cost</div>
            <div className="text-2xl font-bold text-slate-200">{executionStats.queryCost.toFixed(2)}</div>
          </div>
        </div>
      )}

      {/* Warning Flags */}
      {executionStats && (
        <div className="flex flex-wrap gap-2">
          {executionStats.hasFullTableScan && (
            <div className="px-3 py-1.5 bg-red-500/20 border border-red-500/30 text-red-400 rounded-lg text-xs font-bold">
              ⚠️ Full Table Scan Detected
            </div>
          )}
          {executionStats.hasTemporaryTable && (
            <div className="px-3 py-1.5 bg-orange-500/20 border border-orange-500/30 text-orange-400 rounded-lg text-xs font-bold">
              ⚠️ Temporary Table Used
            </div>
          )}
          {executionStats.hasFilesort && (
            <div className="px-3 py-1.5 bg-yellow-500/20 border border-yellow-500/30 text-yellow-400 rounded-lg text-xs font-bold">
              ⚠️ Filesort Operation
            </div>
          )}
          {executionStats.indexUsage.length > 0 && (
            <div className="px-3 py-1.5 bg-green-500/20 border border-green-500/30 text-green-400 rounded-lg text-xs font-bold">
              ✅ {executionStats.indexUsage.length} Index{executionStats.indexUsage.length > 1 ? 'es' : ''} Used
            </div>
          )}
        </div>
      )}

      {/* EXPLAIN Plan Table */}
      <div className="bg-slate-800/50 border border-slate-700 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-700">
          <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <svg className="w-5 h-5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H5a2 2 0 01-2-2V7a2 2 0 012-2h14a2 2 0 012 2v12a2 2 0 01-2 2z" />
            </svg>
            Execution Plan
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-900/50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-bold text-slate-400 uppercase">ID</th>
                <th className="px-4 py-3 text-left text-xs font-bold text-slate-400 uppercase">Select Type</th>
                <th className="px-4 py-3 text-left text-xs font-bold text-slate-400 uppercase">Table</th>
                <th className="px-4 py-3 text-left text-xs font-bold text-slate-400 uppercase">Type</th>
                <th className="px-4 py-3 text-left text-xs font-bold text-slate-400 uppercase">Key</th>
                <th className="px-4 py-3 text-left text-xs font-bold text-slate-400 uppercase">Rows</th>
                <th className="px-4 py-3 text-left text-xs font-bold text-slate-400 uppercase">Filtered</th>
                <th className="px-4 py-3 text-left text-xs font-bold text-slate-400 uppercase">Extra</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50">
              {explainPlan.map((row, idx) => {
                const badges = getExtraBadges(row.Extra);
                return (
                  <tr key={idx} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-4 py-3 text-slate-300 font-mono">{row.id}</td>
                    <td className="px-4 py-3 text-slate-300">{row.select_type}</td>
                    <td className="px-4 py-3 text-slate-300 font-mono">{row.table || '-'}</td>
                    <td className={`px-4 py-3 font-bold ${getTypeColor(row.type)}`}>{row.type}</td>
                    <td className="px-4 py-3 text-slate-300 font-mono">{row.key || '-'}</td>
                    <td className="px-4 py-3 text-slate-300">{row.rows?.toLocaleString() || '-'}</td>
                    <td className="px-4 py-3 text-slate-300">{row.filtered ? `${row.filtered}%` : '-'}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {badges.map((badge, i) => (
                          <span key={i} className={`px-2 py-0.5 rounded text-xs ${badge.color}`}>
                            {badge.text}
                          </span>
                        ))}
                        {badges.length === 0 && <span className="text-slate-500">-</span>}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Index Usage */}
      {executionStats && executionStats.indexUsage.length > 0 && (
        <div className="bg-slate-800/50 border border-slate-700 p-4 rounded-xl">
          <h4 className="text-sm font-bold text-slate-300 mb-3">Indexes Used</h4>
          <div className="flex flex-wrap gap-2">
            {executionStats.indexUsage.map((index, idx) => (
              <span key={idx} className="px-3 py-1 bg-green-500/20 border border-green-500/30 text-green-400 rounded-lg text-xs font-mono">
                {index}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

