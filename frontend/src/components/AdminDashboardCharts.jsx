import React from 'react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart,
  Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis
} from 'recharts';
import { LocalizedContent } from '../i18n';

const chartColors = ['#0284c7', '#94a3b8', '#cbd5e1'];

function ChartCard({ title, description, children }) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4">
        <h2 className="font-bold text-slate-900">{title}</h2>
        <p className="text-xs text-slate-500">{description}</p>
      </div>
      {children}
    </article>
  );
}

function EmptyChart({ children }) {
  return <p className="py-16 text-center text-sm text-slate-400">{children}</p>;
}

function OverviewCharts({ branchChartData, roleHealthData }) {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
      <ChartCard title="Branch savings & lending" description="Interactive comparison in ETB">
        {branchChartData.length ? (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={branchChartData} margin={{ top: 8, right: 12, left: 4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
                <Tooltip formatter={(value) => `ETB ${Number(value).toLocaleString()}`} />
                <Legend />
                <Bar dataKey="Savings" fill="#0284c7" radius={[5, 5, 0, 0]} />
                <Bar dataKey="Loans" fill="#94a3b8" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : <EmptyChart>No branch metrics for this selection.</EmptyChart>}
      </ChartCard>

      <ChartCard title="Branch target health" description="Branches grouped by target achievement">
        {roleHealthData.length ? (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={roleHealthData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={62} outerRadius={100} paddingAngle={4} label={({ name, value }) => `${name}: ${value}`}>
                  {roleHealthData.map((entry, index) => <Cell key={entry.name} fill={chartColors[index % chartColors.length]} />)}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        ) : <EmptyChart>No target data for this selection.</EmptyChart>}
      </ChartCard>
    </div>
  );
}

function TrendCharts({ trendMetrics, branchChartData, selectedBranch }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <ChartCard title="Savings & loan trends" description={`Latest reporting periods · ${selectedBranch === 'ALL' ? 'all branches' : selectedBranch}`}>
          {trendMetrics.length ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendMetrics} margin={{ top: 8, right: 12, left: 4, bottom: 8 }}>
                  <defs>
                    <linearGradient id="adminSavingsGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#0284c7" stopOpacity={0.28} /><stop offset="95%" stopColor="#0284c7" stopOpacity={0} /></linearGradient>
                    <linearGradient id="adminLoansGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#94a3b8" stopOpacity={0.28} /><stop offset="95%" stopColor="#94a3b8" stopOpacity={0} /></linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
                  <Tooltip formatter={(value) => `ETB ${Number(value).toLocaleString()}`} />
                  <Legend />
                  <Area type="monotone" dataKey="netSavings" name="Savings" stroke="#0284c7" fill="url(#adminSavingsGradient)" strokeWidth={2} />
                  <Area type="monotone" dataKey="loanDisbursed" name="Loans" stroke="#64748b" fill="url(#adminLoansGradient)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyChart>No dated metric history for this selection.</EmptyChart>}
        </ChartCard>

        <ChartCard title="Customer activity" description="Savers and loan clients across recent periods">
          {trendMetrics.length ? (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendMetrics} margin={{ top: 8, right: 12, left: 4, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="activeSavers" name="Active savers" stroke="#0284c7" strokeWidth={2.5} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="loanClients" name="Loan clients" stroke="#64748b" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyChart>No customer activity history for this selection.</EmptyChart>}
        </ChartCard>
      </div>
      <ChartCard title="Activity by branch" description="Compare customer counts across the selected reporting period">
        {branchChartData.length ? (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={branchChartData} margin={{ top: 8, right: 12, left: 4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Savers" fill="#0284c7" radius={[5, 5, 0, 0]} />
                <Bar dataKey="Clients" fill="#94a3b8" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : <EmptyChart>No customer data for this selection.</EmptyChart>}
      </ChartCard>
    </div>
  );
}

export default function AdminDashboardCharts(props) {
  if (props.activePage === 'overview') {
    return (
      <LocalizedContent>
        <OverviewCharts branchChartData={props.branchChartData} roleHealthData={props.roleHealthData} />
      </LocalizedContent>
    );
  }
  if (props.activePage === 'trends') {
    return (
      <LocalizedContent>
        <TrendCharts trendMetrics={props.trendMetrics} branchChartData={props.branchChartData} selectedBranch={props.selectedBranch} />
      </LocalizedContent>
    );
  }
  return null;
}
