
import React from 'react';
import { ExecutionStats } from '../types';

interface PerformanceChartsProps {
  executionStats?: ExecutionStats;
  performanceMetrics?: {
    estimatedCost: number;
    ioIntensity: number;
    cpuIntensity: number;
    memoryUsage: number;
  };
}

const COLORS = ['#6366f1', '#f59e0b', '#ef4444', '#10b981', '#8b5cf6'];

export const PerformanceCharts: React.FC<PerformanceChartsProps> = ({ 
  executionStats, 
  performanceMetrics 
}) => {
  // Resource intensity data
  const resourceData = performanceMetrics ? [
    { name: 'Cost', value: performanceMetrics.estimatedCost, color: COLORS[0] },
    { name: 'I/O', value: performanceMetrics.ioIntensity, color: COLORS[1] },
    { name: 'CPU', value: performanceMetrics.cpuIntensity, color: COLORS[2] },
    { name: 'Memory', value: performanceMetrics.memoryUsage, color: COLORS[3] },
  ] : [];

  // Execution efficiency data
  const efficiencyData = executionStats ? [
    { name: 'Rows Examined', value: executionStats.totalRowsExamined, color: COLORS[1] },
    { name: 'Rows Returned', value: executionStats.totalRowsReturned, color: COLORS[3] },
  ] : [];

  // Performance breakdown
  const performanceBreakdown = executionStats ? [
    { name: 'Query Cost', value: executionStats.queryCost, color: COLORS[0] },
    { name: 'Execution Time (ms)', value: executionStats.executionTime || 0, color: COLORS[2] },
  ] : [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Resource Intensity Chart */}
      {resourceData.length > 0 && (
        <div className="bg-slate-800/50 border border-slate-700 p-6 rounded-xl">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6">
            Resource Intensity
          </h3>
          <div className="space-y-4">
            {resourceData.map((item, index) => (
              <div key={index}>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm text-slate-300 font-medium">{item.name}</span>
                  <span className="text-sm text-slate-400">{item.value}%</span>
                </div>
                <div className="h-8 w-full bg-slate-900 rounded-lg overflow-hidden relative">
                  <div 
                    className="h-full transition-all duration-1000 ease-out rounded-lg"
                    style={{ 
                      width: `${Math.min(100, item.value)}%`, 
                      backgroundColor: item.color,
                      boxShadow: `0 0 20px ${item.color}40`
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Execution Efficiency Chart */}
      {efficiencyData.length > 0 && (
        <div className="bg-slate-800/50 border border-slate-700 p-6 rounded-xl">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6">
            Row Efficiency
          </h3>
          <div className="space-y-4 mb-4">
            {efficiencyData.map((item, index) => {
              const maxValue = Math.max(...efficiencyData.map(d => d.value));
              const percentage = maxValue > 0 ? (item.value / maxValue) * 100 : 0;
              return (
                <div key={index}>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm text-slate-300 font-medium">{item.name}</span>
                    <span className="text-sm text-slate-400">{item.value.toLocaleString()}</span>
                  </div>
                  <div className="h-8 w-full bg-slate-900 rounded-lg overflow-hidden relative">
                    <div 
                      className="h-full transition-all duration-1000 ease-out rounded-lg"
                      style={{ 
                        width: `${percentage}%`, 
                        backgroundColor: item.color,
                        boxShadow: `0 0 20px ${item.color}40`
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          {executionStats && executionStats.totalRowsExamined > 0 && (
            <div className="mt-4 p-3 bg-slate-900/50 rounded-lg">
              <div className="text-xs text-slate-400 mb-1">Efficiency Ratio</div>
              <div className="text-lg font-bold text-slate-200">
                {executionStats.totalRowsReturned > 0 
                  ? ((executionStats.totalRowsReturned / executionStats.totalRowsExamined) * 100).toFixed(2) + '%'
                  : 'N/A (Estimated rows only)'
                }
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {executionStats.totalRowsReturned > 0 
                  ? `${executionStats.totalRowsReturned.toLocaleString()} of ${executionStats.totalRowsExamined.toLocaleString()} rows returned`
                  : `Estimated: ${executionStats.totalRowsExamined.toLocaleString()} rows examined (use EXPLAIN ANALYZE for actual rows)`
                }
              </div>
            </div>
          )}
        </div>
      )}

      {/* Performance Breakdown */}
      {performanceBreakdown.length > 0 && performanceBreakdown.some(p => p.value > 0) && (
        <div className="bg-slate-800/50 border border-slate-700 p-6 rounded-xl">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6">
            Performance Breakdown
          </h3>
          <div className="space-y-4">
            {performanceBreakdown.filter(p => p.value > 0).map((item, index) => {
              const total = performanceBreakdown.reduce((sum, p) => sum + (p.value > 0 ? p.value : 0), 0);
              const percentage = total > 0 ? (item.value / total) * 100 : 0;
              return (
                <div key={index} className="flex items-center gap-4">
                  <div className="flex-1">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm text-slate-300 font-medium">{item.name}</span>
                      <span className="text-sm text-slate-400">{item.value.toFixed(2)} ({percentage.toFixed(1)}%)</span>
                    </div>
                    <div className="h-3 w-full bg-slate-900 rounded-full overflow-hidden">
                      <div 
                        className="h-full transition-all duration-1000 ease-out"
                        style={{ 
                          width: `${percentage}%`, 
                          backgroundColor: item.color
                        }}
                      />
                    </div>
                  </div>
                  <div 
                    className="w-4 h-4 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Query Operations Breakdown */}
      {executionStats && (
        <div className="bg-slate-800/50 border border-slate-700 p-6 rounded-xl">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6">
            Query Operations
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg">
              <span className="text-slate-300 text-sm">Joins</span>
              <span className="text-slate-200 font-bold">{executionStats.joinCount}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg">
              <span className="text-slate-300 text-sm">Indexes Used</span>
              <span className="text-slate-200 font-bold">{executionStats.indexUsage.length}</span>
            </div>
            <div className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg">
              <span className="text-slate-300 text-sm">Full Table Scan</span>
              <span className={`font-bold ${executionStats.hasFullTableScan ? 'text-red-400' : 'text-green-400'}`}>
                {executionStats.hasFullTableScan ? 'Yes' : 'No'}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg">
              <span className="text-slate-300 text-sm">Temporary Table</span>
              <span className={`font-bold ${executionStats.hasTemporaryTable ? 'text-orange-400' : 'text-green-400'}`}>
                {executionStats.hasTemporaryTable ? 'Yes' : 'No'}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg">
              <span className="text-slate-300 text-sm">Filesort</span>
              <span className={`font-bold ${executionStats.hasFilesort ? 'text-yellow-400' : 'text-green-400'}`}>
                {executionStats.hasFilesort ? 'Yes' : 'No'}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

