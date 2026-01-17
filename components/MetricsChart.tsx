
import React from 'react';

interface MetricsChartProps {
  metrics: {
    estimatedCost: number;
    ioIntensity: number;
    cpuIntensity: number;
    memoryUsage: number;
  };
}

export const MetricsChart: React.FC<MetricsChartProps> = ({ metrics }) => {
  const data = [
    { label: 'Cost', value: metrics.estimatedCost, color: '#6366f1' },
    { label: 'I/O', value: metrics.ioIntensity, color: '#f59e0b' },
    { label: 'CPU', value: metrics.cpuIntensity, color: '#ef4444' },
    { label: 'RAM', value: metrics.memoryUsage, color: '#10b981' },
  ];

  return (
    <div className="bg-slate-800/50 border border-slate-700 p-6 rounded-xl">
      <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6">Resource Intensity Map</h3>
      <div className="space-y-6">
        {data.map((item) => (
          <div key={item.label}>
            <div className="flex justify-between text-xs mb-2">
              <span className="text-slate-300 font-medium">{item.label}</span>
              <span className="text-slate-500">{item.value}%</span>
            </div>
            <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden">
              <div 
                className="h-full transition-all duration-1000 ease-out"
                style={{ 
                  width: `${item.value}%`, 
                  backgroundColor: item.color,
                  boxShadow: `0 0 10px ${item.color}40`
                }}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-8 pt-6 border-t border-slate-700/50">
        <div className="flex items-center gap-2 text-[10px] text-slate-500 italic">
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Values estimated based on query complexity & join depth
        </div>
      </div>
    </div>
  );
};
