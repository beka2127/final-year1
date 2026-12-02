import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts';

export default function ExecutiveCharts({ recentEntries }) {
  // Map and aggregate recent submissions for charting
  const chartData = recentEntries.slice(0, 10).map((item) => ({
    name: item.branch_name || `Branch ${item.branch}`,
    Savings: Number(item.net_saving) || 0,
    Loans: Number(item.loan_disbursement) || 0,
    SavingsTarget: Number(item.saving_achievement_pct) || 0,
  })).reverse();

  if (chartData.length === 0) {
    return (
      <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm text-center text-gray-400 py-12">
        No metric data available yet to render performance trends.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Chart 1: Net Savings vs Loans Disbursed */}
      <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
        <h3 className="text-base font-bold text-slate-800 mb-1">
          Savings vs. Loans Disbursed (ETB)
        </h3>
        <p className="text-xs text-gray-500 mb-6">
          Comparison of liquidity collected versus total loans issued across recent submissions
        </p>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} />
              <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff' }}
                itemStyle={{ color: '#cbd5e1' }}
              />
              <Legend wrapperStyle={{ paddingTop: '10px', fontSize: '12px' }} />
              <Bar dataKey="Savings" fill="#10b981" radius={[4, 4, 0, 0]} name="Net Savings (ETB)" />
              <Bar dataKey="Loans" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Disbursed Loans (ETB)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 2: Savings Target Achievement % Trend */}
      <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
        <h3 className="text-base font-bold text-slate-800 mb-1">
          Savings Target Achievement %
        </h3>
        <p className="text-xs text-gray-500 mb-6">
          Target fulfillment percentage progression across recent branch operational cycles
        </p>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="savingsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} />
              <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} unit="%" />
              <Tooltip
                contentStyle={{ backgroundColor: '#0f172a', borderRadius: '8px', color: '#fff' }}
              />
              <Area
                type="monotone"
                dataKey="SavingsTarget"
                stroke="#10b981"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#savingsGrad)"
                name="Savings Target %"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}