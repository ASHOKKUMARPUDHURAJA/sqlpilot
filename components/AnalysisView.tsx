
import React from 'react';
import { AnalysisResult } from '../types';
import { MetricsChart } from './MetricsChart';
import { ExplainPlanView } from './ExplainPlanView';
import { PerformanceCharts } from './PerformanceCharts';
import { QueryComplexityView } from './QueryComplexityView';
import { IndexRecommendations } from './IndexRecommendations';

interface AnalysisViewProps {
  result: AnalysisResult;
  query?: string;
}

const SeverityBadge: React.FC<{ severity: string }> = ({ severity }) => {
  const colors: Record<string, string> = {
    Low: 'bg-green-500/10 text-green-400 border-green-500/20',
    Medium: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
    High: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
    Critical: 'bg-red-500/10 text-red-400 border-red-500/20',
  };

  return (
    <span className={`px-2 py-0.5 rounded border text-xs font-medium ${colors[severity] || colors.Low}`}>
      {severity}
    </span>
  );
};

export const AnalysisView: React.FC<AnalysisViewProps> = ({ result, query = '' }) => {
  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-slate-800/50 border border-slate-700 p-6 rounded-xl shadow-sm col-span-2 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-2">
            <span className="text-[10px] bg-orange-500/20 text-orange-400 px-2 py-1 rounded font-bold uppercase tracking-widest">AI Analysis</span>
          </div>
          <div className="flex justify-between items-start mb-4">
            <h2 className="text-xl font-bold text-slate-100">AI Analysis Insights</h2>
            <SeverityBadge severity={result.estimatedImpact} />
          </div>
          <p className="text-slate-300 leading-relaxed mb-6 font-medium border-l-4 border-orange-500/50 pl-4 py-1">{result.summary}</p>
          
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
            <svg className="w-4 h-4 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
            Technical Observations
          </h3>
          <div className="text-slate-300 text-sm whitespace-pre-wrap leading-relaxed bg-slate-900/50 p-4 rounded-lg border border-slate-700/50 italic">
            {result.explanation}
          </div>
        </div>

        {result.performanceMetrics && (
          <MetricsChart metrics={result.performanceMetrics} />
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="space-y-6">
           <div className="bg-slate-800/50 border border-slate-700 p-6 rounded-xl shadow-sm">
            <h2 className="text-lg font-bold text-slate-100 mb-4 flex items-center gap-2">
              <svg className="w-5 h-5 text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              Execution Risks
            </h2>
            <ul className="space-y-4">
              {result.risks.map((risk, idx) => (
                <li key={idx} className="border-l-2 border-slate-600 pl-4 py-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-slate-200 text-sm">{risk.type}</span>
                    <SeverityBadge severity={risk.severity} />
                  </div>
                  <p className="text-xs text-slate-400">{risk.description}</p>
                </li>
              ))}
            </ul>
          </div>
          
          <div className="bg-slate-800/50 border border-slate-700 p-6 rounded-xl shadow-sm">
            <h2 className="text-lg font-bold text-slate-100 mb-4 flex items-center gap-2">
              <svg className="w-5 h-5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              MySQL Optimizations
            </h2>
            <div className="space-y-4">
              {result.optimizations.map((opt, idx) => (
                <div key={idx} className="bg-slate-900/40 border border-slate-700/50 p-4 rounded-lg">
                  <h4 className="font-bold text-slate-200 text-sm mb-1">{opt.title}</h4>
                  <p className="text-xs text-green-400/80 mb-2 font-medium">{opt.benefit}</p>
                  <p className="text-xs text-slate-400 leading-tight">{opt.action}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-700 p-6 rounded-xl shadow-inner flex flex-col">
          <h2 className="text-lg font-bold text-slate-100 mb-4 flex items-center gap-2 text-blue-400">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
            </svg>
            Refined MySQL Query
          </h2>
          <div className="relative group flex-1">
            <pre className="p-4 bg-slate-950 rounded-lg text-xs text-blue-300 code-font overflow-x-auto whitespace-pre-wrap border border-slate-800 h-full">
              {result.suggestedQuery}
            </pre>
            <button 
              onClick={() => navigator.clipboard.writeText(result.suggestedQuery)}
              className="absolute top-2 right-2 p-2 bg-slate-800 rounded opacity-0 group-hover:opacity-100 transition-opacity hover:bg-slate-700"
            >
              <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* EXPLAIN Plan Section */}
      {(result.explainPlan || result.executionStats) && (
        <div className="bg-slate-800/30 border border-slate-700/50 p-6 rounded-xl">
          <h2 className="text-lg font-bold text-slate-100 mb-6 flex items-center gap-2">
            <svg className="w-5 h-5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H5a2 2 0 01-2-2V7a2 2 0 012-2h14a2 2 0 012 2v12a2 2 0 01-2 2z" />
            </svg>
            MySQL Execution Plan
          </h2>
          <ExplainPlanView 
            explainPlan={result.explainPlan}
            explainAnalyze={result.explainAnalyze}
            executionStats={result.executionStats}
          />
        </div>
      )}

      {/* Performance Charts Section */}
      {(result.performanceMetrics || result.executionStats) && (
        <div className="bg-slate-800/30 border border-slate-700/50 p-6 rounded-xl">
          <h2 className="text-lg font-bold text-slate-100 mb-6 flex items-center gap-2">
            <svg className="w-5 h-5 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            Performance Analytics
          </h2>
          <PerformanceCharts 
            executionStats={result.executionStats}
            performanceMetrics={result.performanceMetrics}
          />
        </div>
      )}

      {/* Query Complexity & Index Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <QueryComplexityView 
          explainPlan={result.explainPlan}
          executionStats={result.executionStats}
          query={query}
        />
        <IndexRecommendations 
          explainPlan={result.explainPlan}
          executionStats={result.executionStats}
          query={query}
        />
      </div>
    </div>
  );
};
