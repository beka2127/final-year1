import React, { lazy, Suspense, useState, useEffect, useMemo } from 'react';
import {
  Activity, AlertTriangle, BarChart3, Bell, Building2, Download, LayoutDashboard,
  Pencil, RefreshCw, ShieldAlert, Trash2, TrendingUp, X
} from 'lucide-react';
import {
  createBranchReminder, deleteBranchReminder, fetchBranches, fetchBranchReminders,
  fetchLoanExposures, fetchMetrics, updateBranchReminder
} from '../api';
import { exportToCSV } from '../utils/exportReport';
import FloatingAICopilot from './FloatingAICopilot';

const AdminDashboardCharts = lazy(() => import('./AdminDashboardCharts'));

// Safely parse numeric strings/numbers ("110.0%", "ETB 110,000" -> 110000)
const parseNum = (val) => {
  if (val === null || val === undefined || val === '') return 0;
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  const cleaned = String(val).replace(/[^0-9.-]/g, '');
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : parsed;
};

// Safely parse percentages, handling decimal ratios (0.85 -> 85%)
const parsePct = (val) => {
  const num = parseNum(val);
  if (num > 0 && num <= 2.0) {
    return Math.round(num * 1000) / 10;
  }
  return Math.round(num * 10) / 10;
};

// Fuzzy matcher: Checks exact aliases first, then scans object keys by keyword
const getFuzzyVal = (obj, exactKeys, keywordSubstrings = [], ignorePercentKeys = false) => {
  if (!obj || typeof obj !== 'object') return 0;

  // 1. Check exact known aliases
  for (const k of exactKeys) {
    if (obj[k] !== undefined && obj[k] !== null && obj[k] !== '') {
      const val = parseNum(obj[k]);
      if (val > 0) return val;
    }
  }

  // 2. Fallback: Fuzzy search on object key names
  const objKeys = Object.keys(obj);
  for (const key of objKeys) {
    const lower = key.toLowerCase();
    // Ignore percentage columns when matching monetary amounts
    if (ignorePercentKeys && (lower.includes('pct') || lower.includes('percent') || lower.includes('achievement'))) {
      continue;
    }
    if (keywordSubstrings.some((kw) => lower.includes(kw))) {
      const val = parseNum(obj[key]);
      if (val > 0) return val;
    }
  }

  return 0;
};

const getBranchName = (item) => item.branch_name || item.branch || 'Unknown Branch';

const getApiError = (error, resource) => {
  const status = error.response?.status;
  const detail = error.response?.data?.detail;
  if (typeof detail === 'string') return `${resource}: ${detail}`;
  if (status === 404) return `${resource}: API endpoint not found (404).`;
  if (status === 401 || status === 403) return `${resource}: access denied; sign in again with an administrator account (${status}).`;
  if (status === 503) return `${resource}: API service is temporarily unavailable (503).`;
  if (status) return `${resource}: request failed (${status}).`;
  if (error.code === 'ECONNABORTED') return `${resource}: request timed out.`;
  return `${resource}: could not reach the API.`;
};

// Key Definitions for Fuzzy Matching
const SAVINGS_KEYS = ['net_saving', 'net_savings', 'total_net_savings', 'savings', 'net_saving_amount'];
const LOAN_KEYS = ['loan_disbursed', 'disbursed_loans', 'loan_disbursement', 'loans', 'disbursed_amount'];

const SAVERS_EXACT = [
  'active_savers', 'savers', 'savers_count', 'number_of_savers', 'total_savers', 
  'saving_clients', 'active_saving_clients', 'num_savers', 'active_members', 'depositors'
];
const SAVERS_KEYWORDS = ['saver', 'saving_client', 'depositor', 'active_member'];

const CLIENTS_EXACT = [
  'loan_clients', 'loan_clients_count', 'total_loan_clients', 'clients', 
  'clients_count', 'loan_client_count', 'borrowers', 'total_borrowers', 'active_borrowers'
];
const CLIENTS_KEYWORDS = ['loan_client', 'borrower', 'client_count'];

const SAVINGS_PCT_EXACT = [
  'savings_target_pct', 'savings_target_percent', 'savings_target_percentage', 
  'savings_pct', 'savings_achievement', 'savings_target_achievement', 'saving_target_pct'
];
const SAVINGS_PCT_KEYWORDS = ['savings_pct', 'saving_pct', 'savings_achievement', 'saving_achievement', 'savings_target_percent'];

const LOAN_PCT_EXACT = [
  'loan_target_pct', 'loan_target_percent', 'loan_target_percentage', 
  'loan_pct', 'loan_achievement', 'loan_target_achievement', 'disbursement_target_pct'
];
const LOAN_PCT_KEYWORDS = ['loan_pct', 'loan_percent', 'loan_achievement', 'disbursement_pct'];

// Updated: Added saving_plan & loan_disb_plan as primary exact keys
const SAVINGS_TARGET_EXACT = ['saving_plan', 'savings_plan', 'savings_target', 'target_savings', 'saving_target', 'target_saving'];
const SAVINGS_TARGET_KEYWORDS = ['saving_plan', 'savings_plan', 'savings_target', 'saving_target', 'target_saving'];

const LOAN_TARGET_EXACT = ['loan_disb_plan', 'loan_disbursement_plan', 'loan_target', 'target_loans', 'loan_target_amount', 'target_loan', 'disbursement_target', 'loan_plan'];
const LOAN_TARGET_KEYWORDS = ['loan_disb_plan', 'disb_plan', 'loan_target', 'target_loan', 'disbursement_target', 'loan_plan'];

export default function AdminDashboard() {
  const [metrics, setMetrics] = useState([]);
  const [branches, setBranches] = useState([]);
  const [summaryData, setSummaryData] = useState(null);
  const [loanExposures, setLoanExposures] = useState([]);
  const [branchReminders, setBranchReminders] = useState([]);
  const [reminderDraft, setReminderDraft] = useState({ branch: '', title: '', message: '' });
  const [editingReminder, setEditingReminder] = useState(null);
  const [savingReminder, setSavingReminder] = useState(false);
  const [sendingReminder, setSendingReminder] = useState(false);
  const [reminderFeedback, setReminderFeedback] = useState('');
  const [reminderError, setReminderError] = useState('');
  const [dashboardError, setDashboardError] = useState('');
  const [loading, setLoading] = useState(true);
  const [activePage, setActivePage] = useState('overview');

  // Filter States
  const [viewMode, setViewMode] = useState('annual');
  const [selectedBranch, setSelectedBranch] = useState('ALL');
  const [selectedDate, setSelectedDate] = useState('2026-07-30');
  const [selectedYear, setSelectedYear] = useState('2026');

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setDashboardError('');
    setLoading(true);
    try {
      const results = await Promise.allSettled([
        fetchMetrics(),
        fetchBranches(),
        fetchLoanExposures(),
        fetchBranchReminders()
      ]);
      const resources = ['Metrics', 'Branches', 'Overdue loans', 'Branch reminders'];
      const errors = results.flatMap((result, index) => (
        result.status === 'rejected' ? [getApiError(result.reason, resources[index])] : []
      ));
      const [metricsResult, branchesResult, loansResult, remindersResult] = results;
      const mRes = metricsResult.status === 'fulfilled' ? metricsResult.value : { data: [] };
      const bRes = branchesResult.status === 'fulfilled' ? branchesResult.value : { data: [] };
      const loansRes = loansResult.status === 'fulfilled' ? loansResult.value : { data: [] };
      const remindersRes = remindersResult.status === 'fulfilled' ? remindersResult.value : { data: [] };

      const rawData = mRes.data || mRes || [];
      const parsedMetrics = Array.isArray(rawData) ? rawData : rawData.results || [];
      setMetrics(parsedMetrics);

      if (mRes.summary || mRes.totals) {
        setSummaryData(mRes.summary || mRes.totals);
      }
      setBranches(bRes.data || bRes || []);
      const loanData = loansRes.data || loansRes || [];
      const reminderData = remindersRes.data || remindersRes || [];
      setLoanExposures(Array.isArray(loanData) ? loanData : loanData.results || []);
      setBranchReminders(Array.isArray(reminderData) ? reminderData : reminderData.results || []);
      if (errors.length) setDashboardError(errors.join(' '));
    } catch (err) {
      setDashboardError(getApiError(err, 'Dashboard data'));
    } finally {
      setLoading(false);
    }
  };

  // Filter metrics by branch & period
  const filteredRawMetrics = useMemo(() => {
    return metrics.filter((m) => {
      const bName = getBranchName(m);
      const matchBranch = selectedBranch === 'ALL' || String(m.branch) === String(selectedBranch) || bName === selectedBranch;
      
      if (viewMode === 'daily') {
        return matchBranch && m.date === selectedDate;
      } else if (viewMode === 'annual') {
        return matchBranch && m.date && String(m.date).startsWith(selectedYear);
      }
      return matchBranch;
    });
  }, [metrics, viewMode, selectedBranch, selectedDate, selectedYear]);

  // Normalize & Aggregate data
  const displayMetrics = useMemo(() => {
    if (viewMode === 'daily') {
      return filteredRawMetrics.map((item) => {
        const netSavings = getFuzzyVal(item, SAVINGS_KEYS);
        const loanDisbursed = getFuzzyVal(item, LOAN_KEYS);
        const activeSavers = getFuzzyVal(item, SAVERS_EXACT, SAVERS_KEYWORDS);
        const loanClients = getFuzzyVal(item, CLIENTS_EXACT, CLIENTS_KEYWORDS);
        
        const savingsTarget = getFuzzyVal(item, SAVINGS_TARGET_EXACT, SAVINGS_TARGET_KEYWORDS, true);
        let savingsTargetPct = parsePct(getFuzzyVal(item, SAVINGS_PCT_EXACT, SAVINGS_PCT_KEYWORDS));
        if (savingsTarget > 0 && netSavings > 0) {
          savingsTargetPct = Math.round((netSavings / savingsTarget) * 1000) / 10;
        }

        const loanTarget = getFuzzyVal(item, LOAN_TARGET_EXACT, LOAN_TARGET_KEYWORDS, true);
        let loanTargetPct = parsePct(getFuzzyVal(item, LOAN_PCT_EXACT, LOAN_PCT_KEYWORDS));
        if (loanTarget > 0 && loanDisbursed > 0) {
          loanTargetPct = Math.round((loanDisbursed / loanTarget) * 1000) / 10;
        }

        return {
          branchName: getBranchName(item),
          date: item.date,
          netSavings,
          loanDisbursed,
          activeSavers,
          loanClients,
          savingsTargetPct,
          loanTargetPct
        };
      });
    }

    // ANNUAL MODE: Aggregate by Branch
    const branchMap = {};
    filteredRawMetrics.forEach((item) => {
      const bName = getBranchName(item);
      if (!branchMap[bName]) {
        branchMap[bName] = {
          branchName: bName,
          date: item.date || `FY ${selectedYear}`,
          netSavings: 0,
          loanDisbursed: 0,
          activeSavers: 0,
          loanClients: 0,
          savingsTargetAmount: 0,
          loanTargetAmount: 0,
          savingsPctList: [],
          loanPctList: []
        };
      }

      const netSavings = getFuzzyVal(item, SAVINGS_KEYS);
      const loanDisbursed = getFuzzyVal(item, LOAN_KEYS);
      const activeSavers = getFuzzyVal(item, SAVERS_EXACT, SAVERS_KEYWORDS);
      const loanClients = getFuzzyVal(item, CLIENTS_EXACT, CLIENTS_KEYWORDS);
      
      const sPct = parsePct(getFuzzyVal(item, SAVINGS_PCT_EXACT, SAVINGS_PCT_KEYWORDS));
      const lPct = parsePct(getFuzzyVal(item, LOAN_PCT_EXACT, LOAN_PCT_KEYWORDS));
      
      const sTarget = getFuzzyVal(item, SAVINGS_TARGET_EXACT, SAVINGS_TARGET_KEYWORDS, true);
      const lTarget = getFuzzyVal(item, LOAN_TARGET_EXACT, LOAN_TARGET_KEYWORDS, true);

      branchMap[bName].netSavings += netSavings;
      branchMap[bName].loanDisbursed += loanDisbursed;
      branchMap[bName].activeSavers = Math.max(branchMap[bName].activeSavers, activeSavers);
      branchMap[bName].loanClients = Math.max(branchMap[bName].loanClients, loanClients);

      branchMap[bName].savingsTargetAmount += sTarget;
      branchMap[bName].loanTargetAmount += lTarget;

      if (sPct > 0) branchMap[bName].savingsPctList.push(sPct);
      if (lPct > 0) branchMap[bName].loanPctList.push(lPct);
    });

    return Object.values(branchMap).map((b) => {
      let finalSavingsPct = 0;
      if (b.savingsTargetAmount > 0) {
        finalSavingsPct = Math.round((b.netSavings / b.savingsTargetAmount) * 1000) / 10;
      } else if (b.savingsPctList.length > 0) {
        const avg = b.savingsPctList.reduce((a, c) => a + c, 0) / b.savingsPctList.length;
        finalSavingsPct = Math.round(avg * 10) / 10;
      }

      let finalLoanPct = 0;
      if (b.loanTargetAmount > 0) {
        finalLoanPct = Math.round((b.loanDisbursed / b.loanTargetAmount) * 1000) / 10;
      } else if (b.loanPctList.length > 0) {
        const avg = b.loanPctList.reduce((a, c) => a + c, 0) / b.loanPctList.length;
        finalLoanPct = Math.round(avg * 10) / 10;
      }

      return {
        branchName: b.branchName,
        date: b.date,
        netSavings: b.netSavings,
        loanDisbursed: b.loanDisbursed,
        activeSavers: b.activeSavers,
        loanClients: b.loanClients,
        savingsTargetPct: finalSavingsPct,
        loanTargetPct: finalLoanPct
      };
    });
  }, [filteredRawMetrics, viewMode, selectedYear]);

  const trendMetrics = useMemo(() => {
    const dailyTotals = new Map();
    filteredRawMetrics.forEach((item) => {
      const date = item.date || item.entry_date;
      if (!date) return;
      const current = dailyTotals.get(date) || { date, netSavings: 0, loanDisbursed: 0, activeSavers: 0, loanClients: 0 };
      current.netSavings += getFuzzyVal(item, SAVINGS_KEYS);
      current.loanDisbursed += getFuzzyVal(item, LOAN_KEYS);
      current.activeSavers += getFuzzyVal(item, SAVERS_EXACT, SAVERS_KEYWORDS);
      current.loanClients += getFuzzyVal(item, CLIENTS_EXACT, CLIENTS_KEYWORDS);
      dailyTotals.set(date, current);
    });
    return Array.from(dailyTotals.values())
      .sort((a, b) => String(a.date).localeCompare(String(b.date)))
      .slice(-12)
      .map((item) => ({ ...item, date: String(item.date).slice(5) }));
  }, [filteredRawMetrics]);

  const branchChartData = useMemo(() => displayMetrics.map((item) => ({
    name: item.branchName,
    Savings: item.netSavings,
    Loans: item.loanDisbursed,
    Savers: item.activeSavers,
    Clients: item.loanClients
  })), [displayMetrics]);

  const roleHealthData = useMemo(() => {
    const onTarget = displayMetrics.filter((item) => item.savingsTargetPct >= 100 && item.loanTargetPct >= 100).length;
    const needsReview = displayMetrics.filter((item) => item.savingsTargetPct < 100 && item.loanTargetPct < 100).length;
    const mixed = displayMetrics.length - onTarget - needsReview;
    return [
      { name: 'On target', value: onTarget },
      { name: 'Mixed progress', value: mixed },
      { name: 'Needs review', value: needsReview }
    ].filter((item) => item.value > 0);
  }, [displayMetrics]);

  // Top KPI Card Aggregations
  const totalNetSavings = displayMetrics.reduce((sum, item) => sum + item.netSavings, 0);
  const totalDisbursedLoans = displayMetrics.reduce((sum, item) => sum + item.loanDisbursed, 0);
  const totalActiveSavers = displayMetrics.reduce((sum, item) => sum + item.activeSavers, 0) || 
    getFuzzyVal(summaryData, SAVERS_EXACT, SAVERS_KEYWORDS);
  const totalLoanClients = displayMetrics.reduce((sum, item) => sum + item.loanClients, 0) || 
    getFuzzyVal(summaryData, CLIENTS_EXACT, CLIENTS_KEYWORDS);
  const overdueLoans = loanExposures.filter((loan) => loan.is_overdue);
  const overdueAmount = overdueLoans.reduce((sum, loan) => sum + Number(loan.outstanding_amount || 0), 0);

  const handleSendReminder = async (event) => {
    event.preventDefault();
    setSendingReminder(true);
    setReminderFeedback('');
    setReminderError('');
    try {
      const response = await createBranchReminder({
        branch: reminderDraft.branch,
        title: reminderDraft.title,
        message: reminderDraft.message,
      });
      setReminderFeedback('Reminder sent to the selected branch.');
      setReminderDraft({ branch: '', title: '', message: '' });
      setBranchReminders((previous) => [response.data, ...previous]);
    } catch (error) {
      setReminderError(getApiError(error, 'Sending reminder'));
    } finally {
      setSendingReminder(false);
    }
  };

  const handleUpdateReminder = async (event) => {
    event.preventDefault();
    if (!editingReminder) return;

    setSavingReminder(true);
    setReminderError('');
    setReminderFeedback('');
    try {
      const response = await updateBranchReminder(editingReminder.id, {
        branch: editingReminder.branch,
        title: editingReminder.title,
        message: editingReminder.message,
      });
      setBranchReminders((previous) => previous.map((reminder) => (
        reminder.id === editingReminder.id ? response.data : reminder
      )));
      setEditingReminder(null);
      setReminderFeedback('Reminder updated.');
    } catch (error) {
      setReminderError(getApiError(error, 'Updating reminder'));
    } finally {
      setSavingReminder(false);
    }
  };

  const handleDeleteReminder = async (reminder) => {
    if (!window.confirm(`Delete the reminder "${reminder.title}"? This cannot be undone.`)) return;

    setReminderError('');
    setReminderFeedback('');
    try {
      await deleteBranchReminder(reminder.id);
      setBranchReminders((previous) => previous.filter((item) => item.id !== reminder.id));
      if (editingReminder?.id === reminder.id) setEditingReminder(null);
      setReminderFeedback('Reminder deleted.');
    } catch (error) {
      setReminderError(getApiError(error, 'Deleting reminder'));
    }
  };

  // CSV Report Exporter
  const handleExportAnnualReport = () => {
    const reportData = displayMetrics.map((m) => ({
      Branch: m.branchName,
      Period: m.date,
      'Net Savings (ETB)': m.netSavings,
      'Savings Target %': `${m.savingsTargetPct}%`,
      'Loan Disbursed (ETB)': m.loanDisbursed,
      'Loan Target %': `${m.loanTargetPct}%`,
      'Active Savers': m.activeSavers,
      'Loan Clients': m.loanClients
    }));

    exportToCSV(`Akufada_BI_${viewMode.toUpperCase()}_Report_${selectedYear}`, reportData);
  };

  if (loading) return <div className="p-8 text-center text-gray-500 font-medium">Loading BI Dashboard...</div>;

  return (
    <div className="max-w-[1600px] mx-auto flex flex-col lg:flex-row gap-6 py-2 relative min-h-screen">
      <aside className="lg:w-64 shrink-0">
        <div className="lg:sticky lg:top-6 rounded-2xl bg-slate-900 p-4 text-white shadow-xl">
          <div className="px-3 py-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-300">Akufada BI</p>
            <h2 className="mt-2 text-xl font-bold">Executive suite</h2>
            <p className="mt-1 text-xs text-slate-400">Organization performance</p>
          </div>
          <nav className="mt-3 space-y-1" aria-label="Executive dashboard pages">
            {[
              { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
              { id: 'branches', label: 'Branch performance', icon: Building2 },
              { id: 'trends', label: 'Trends & activity', icon: TrendingUp },
              { id: 'insights', label: 'Insights', icon: Activity },
              { id: 'loans', label: 'Overdue loans', icon: AlertTriangle },
              { id: 'reminders', label: 'Branch reminders', icon: Bell },
              { id: 'reports', label: 'Reports', icon: BarChart3 }
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActivePage(id)}
                aria-current={activePage === id ? 'page' : undefined}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${
                  activePage === id ? 'bg-sky-400 text-slate-950 shadow-sm' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon size={18} />
                <span>{label}</span>
                {id === 'branches' && <span className="ml-auto text-xs opacity-70">{displayMetrics.length}</span>}
                {id === 'loans' && overdueLoans.length > 0 && <span className="ml-auto rounded-full bg-white/15 px-2 py-0.5 text-xs">{overdueLoans.length}</span>}
              </button>
            ))}
          </nav>
          <div className="mt-8 rounded-xl border border-slate-700 bg-slate-800/70 p-3">
            <div className="flex items-center gap-2 text-sky-200"><ShieldAlert size={15} /><p className="text-xs font-semibold">Live reporting</p></div>
            <p className="mt-1 text-xs leading-5 text-slate-400">Charts respond to the branch, date, and period filters.</p>
          </div>
        </div>
      </aside>
      <section className="min-w-0 flex-1 space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {activePage === 'overview' ? 'Executive dashboard' : activePage === 'branches' ? 'Branch performance' : activePage === 'trends' ? 'Trends & activity' : activePage === 'insights' ? 'Performance insights' : activePage === 'loans' ? 'Overdue loans' : activePage === 'reminders' ? 'Branch reminders' : 'Reports'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">System-wide operational performance and business intelligence.</p>
        </div>

        <div className="flex items-center space-x-3">
          <div className="bg-slate-100 p-1 rounded-lg flex space-x-1 text-xs font-semibold">
            <button
              onClick={() => setViewMode('daily')}
              className={`px-3 py-1.5 rounded-md transition ${viewMode === 'daily' ? 'bg-white shadow text-slate-800' : 'text-gray-500 hover:text-slate-800'}`}
            >
              Daily View
            </button>
            <button
              onClick={() => setViewMode('annual')}
              className={`px-3 py-1.5 rounded-md transition ${viewMode === 'annual' ? 'bg-white shadow text-slate-800' : 'text-gray-500 hover:text-slate-800'}`}
            >
              Annual Summary
            </button>
          </div>

          <button
            onClick={handleExportAnnualReport}
            className="px-4 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-xs font-semibold shadow transition"
          >
            <Download size={14} className="mr-1 inline" /> Export CSV
          </button>
          <button type="button" onClick={() => { setLoading(true); loadDashboardData(); }} aria-label="Refresh dashboard data" className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 shadow-sm transition hover:bg-slate-50"><RefreshCw size={16} /></button>
        </div>
      </div>

      {/* FILTER TOOLBAR */}
      <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex flex-wrap items-center gap-4 text-xs">
        <div className="flex items-center space-x-2">
          <label className="font-semibold text-gray-500 uppercase">Branch:</label>
          <select
            className="border rounded-lg p-2 bg-gray-50 font-medium outline-none"
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
          >
            <option value="ALL">All Branches (Global)</option>
            {branches.map((b) => (
              <option key={b.id || b.name} value={b.name || b.branch_name || b.id}>
                {b.name || b.branch_name}
              </option>
            ))}
          </select>
        </div>

        {viewMode === 'daily' ? (
          <div className="flex items-center space-x-2">
            <label className="font-semibold text-gray-500 uppercase">Select Date:</label>
            <input
              type="date"
              className="border rounded-lg p-1.5 bg-gray-50 font-medium outline-none"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
          </div>
        ) : (
          <div className="flex items-center space-x-2">
            <label className="font-semibold text-gray-500 uppercase">Select Fiscal Year:</label>
            <select
              className="border rounded-lg p-2 bg-gray-50 font-medium outline-none"
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
            >
              <option value="2026">2026</option>
              <option value="2025">2025</option>
            </select>
          </div>
        )}
      </div>

      {/* TOP KPI CARDS */}
      {activePage === 'overview' && <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Total Net Savings</p>
          <h2 className="text-2xl font-bold text-sky-700 mt-1">ETB {totalNetSavings.toLocaleString()}</h2>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Total Disbursed Loans</p>
          <h2 className="text-2xl font-bold text-blue-600 mt-1">ETB {totalDisbursedLoans.toLocaleString()}</h2>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Total Active Savers</p>
          <h2 className="text-2xl font-bold text-slate-700 mt-1">{totalActiveSavers.toLocaleString()}</h2>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
          <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Total Loan Clients</p>
          <h2 className="text-2xl font-bold text-blue-600 mt-1">{totalLoanClients.toLocaleString()}</h2>
        </div>
      </div>}

      {['overview', 'trends'].includes(activePage) && (
        <Suspense fallback={<div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Loading charts...</div>}>
          <AdminDashboardCharts
            activePage={activePage}
            branchChartData={branchChartData}
            roleHealthData={roleHealthData}
            trendMetrics={trendMetrics}
            selectedBranch={selectedBranch}
          />
        </Suspense>
      )}

      {activePage === 'overview' && overdueLoans.length > 0 && (
        <button type="button" onClick={() => setActivePage('loans')} className="flex w-full items-center gap-4 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-left transition hover:bg-sky-100">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-sky-700"><AlertTriangle size={20} /></span>
          <span className="min-w-0 flex-1">
            <span className="block font-bold text-sky-900">{overdueLoans.length} overdue loan record{overdueLoans.length === 1 ? '' : 's'} need follow-up</span>
            <span className="mt-1 block text-sm text-sky-800">Outstanding balance: ETB {overdueAmount.toLocaleString()} · Review records and send a branch reminder.</span>
          </span>
          <span className="shrink-0 text-sm font-semibold text-sky-900">Review</span>
        </button>
      )}
      {dashboardError && (
        <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{dashboardError}</p>
      )}

      {/* CHARTS SECTION */}
      {activePage === 'branches' && <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Savings vs Loans Disbursed */}
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm space-y-4">
          <div className="border-b pb-2">
            <h3 className="font-bold text-slate-800 text-sm">
              Savings vs. Loans Disbursed (ETB) — {viewMode === 'annual' ? `FY ${selectedYear}` : selectedDate}
            </h3>
            <p className="text-xs text-gray-400">Comparison of liquidity collected versus total loans issued across branches</p>
          </div>

          {/* Horizontally Scrollable Chart Container */}
          <div className="w-full overflow-x-auto pb-4 border-b border-l">
            <div 
              className="h-64 flex items-end justify-around pt-6 px-4 relative gap-6"
              style={{ minWidth: `${Math.max(displayMetrics.length * 90, 500)}px` }}
            >
              {displayMetrics.length === 0 ? (
                <div className="text-gray-400 text-xs my-auto">No branch records found for selected timeframe.</div>
              ) : (
                displayMetrics.map((item, idx) => {
                  const maxVal = Math.max(...displayMetrics.map(m => Math.max(m.netSavings, m.loanDisbursed)), 1);
                  const savingsHeight = Math.min(100, Math.round((item.netSavings / maxVal) * 100));
                  const loanHeight = Math.min(100, Math.round((item.loanDisbursed / maxVal) * 100));

                  return (
                    <div key={idx} className="flex flex-col items-center h-full justify-end group space-y-1">
                      <div className="flex items-end space-x-1 h-full">
                        <div
                          style={{ height: `${savingsHeight}%` }}
                          className="w-5 bg-sky-600 rounded-t transition-all duration-300 relative"
                        >
                          <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] font-bold text-slate-700 opacity-0 group-hover:opacity-100 bg-gray-100 px-1 rounded shadow z-10 whitespace-nowrap">
                            ETB {item.netSavings.toLocaleString()}
                          </span>
                        </div>
                        <div
                          style={{ height: `${loanHeight}%` }}
                          className="w-5 bg-slate-500 rounded-t transition-all duration-300 relative"
                        >
                          <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] font-bold text-slate-700 opacity-0 group-hover:opacity-100 bg-gray-100 px-1 rounded shadow z-10 whitespace-nowrap">
                            ETB {item.loanDisbursed.toLocaleString()}
                          </span>
                        </div>
                      </div>
                      <span className="text-[10px] font-semibold text-gray-500 truncate max-w-[80px]" title={item.branchName}>
                        {item.branchName}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="flex justify-center space-x-6 text-xs font-semibold text-gray-600 pt-2">
            <div className="flex items-center space-x-2">
              <span className="w-3 h-3 bg-sky-600 rounded-sm"></span>
              <span>Net Savings (ETB)</span>
            </div>
            <div className="flex items-center space-x-2">
              <span className="w-3 h-3 bg-slate-500 rounded-sm"></span>
              <span>Disbursed Loans (ETB)</span>
            </div>
          </div>
        </div>

        {/* Branch Performance Health Matrix */}
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm space-y-4 flex flex-col">
          <div className="border-b pb-2">
            <h3 className="font-bold text-slate-800 text-sm">Branch Performance Health Matrix</h3>
            <p className="text-xs text-gray-400">Operational status breakdown across savings and loan targets</p>
          </div>

          <div className="flex-1 overflow-y-auto pr-1 space-y-3" style={{ maxHeight: '17rem' }}>
            {displayMetrics.length === 0 ? (
              <div className="text-gray-400 text-xs flex h-full items-center justify-center">No metrics data to render health matrix.</div>
            ) : (
              displayMetrics.map((item, idx) => {
                const savingsMet = item.savingsTargetPct >= 100;
                const loanMet = item.loanTargetPct >= 100;

                let statusBadge = (
                  <span className="text-[10px] bg-sky-100 text-sky-800 font-bold px-2 py-0.5 rounded-full">
                    Optimal
                  </span>
                );
                if (!savingsMet && !loanMet) {
                  statusBadge = (
                    <span className="text-[10px] bg-slate-200 text-slate-700 font-bold px-2 py-0.5 rounded-full">
                      Action Required
                    </span>
                  );
                } else if (!savingsMet || !loanMet) {
                  statusBadge = (
                    <span className="text-[10px] bg-blue-50 text-blue-700 font-bold px-2 py-0.5 rounded-full">
                      Mixed Progress
                    </span>
                  );
                }

                return (
                  <div key={idx} className="p-3.5 bg-gray-50 rounded-xl border border-gray-100 hover:bg-white hover:shadow-sm transition-all space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-slate-800 text-sm">{item.branchName}</span>
                      {statusBadge}
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-1">
                      {/* Savings Metric Box */}
                      <div className="bg-white p-2 rounded border border-gray-100 flex justify-between items-center">
                        <div>
                          <div className="text-[10px] text-gray-400 font-semibold uppercase">Savings</div>
                          <div className="text-xs font-bold text-slate-700">ETB {item.netSavings.toLocaleString()}</div>
                        </div>
                        <span className={`text-xs font-black ${savingsMet ? 'text-sky-700' : 'text-slate-500'}`}>
                          {item.savingsTargetPct}%
                        </span>
                      </div>

                      {/* Loan Metric Box */}
                      <div className="bg-white p-2 rounded border border-gray-100 flex justify-between items-center">
                        <div>
                          <div className="text-[10px] text-gray-400 font-semibold uppercase">Loan</div>
                          <div className="text-xs font-bold text-slate-700">ETB {item.loanDisbursed.toLocaleString()}</div>
                        </div>
                        <span className={`text-xs font-black ${loanMet ? 'text-blue-600' : 'text-slate-500'}`}>
                          {item.loanTargetPct}%
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
        
      </div>}

      {/* Rule-Based AI Insights & Suggestions */}
      {activePage === 'insights' && <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm space-y-4 mt-6">
        <div className="border-b pb-2">
          <h3 className="font-bold text-slate-800 text-sm">Rule-Based AI Insights & Suggestions</h3>
          <p className="text-xs text-gray-400">Dynamically calculated budget recommendations rounded to the nearest 5%</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
          {displayMetrics.length === 0 ? (
            <div className="text-gray-400 text-xs text-center py-4 col-span-full">No data available for insights.</div>
          ) : (
            displayMetrics.map((item, idx) => {
              
              const getInsight = (pct, type) => {
                const rawDiff = pct - 100;
                const roundedAdjustment = Math.round(rawDiff / 5) * 5;

                if (pct > 100) {
                  const increaseValue = Math.max(5, Math.abs(roundedAdjustment));
                  return {
                    status: "OVER ACHIEVED",
                    msg: `${type} achievement reached ${pct}%. Recommend increasing next period's budget by ${increaseValue}% to match branch capacity.`,
                    bg: type === 'Savings' ? 'bg-sky-50' : 'bg-blue-50',
                    border: type === 'Savings' ? 'border-sky-200' : 'border-blue-200',
                    badgeText: type === 'Savings' ? 'text-sky-700' : 'text-blue-700',
                    badgeBg: type === 'Savings' ? 'bg-sky-100' : 'bg-blue-100'
                  };
                } 
                else if (pct === 100) {
                  return {
                    status: "ON TARGET",
                    msg: `Exact 100% execution. The current ${type.toLowerCase()} budget is perfectly calibrated. No changes needed.`,
                    bg: 'bg-gray-50',
                    border: 'border-gray-200',
                    badgeText: 'text-gray-600',
                    badgeBg: 'bg-gray-200'
                  };
                } 
                else {
                  const deficitValue = Math.max(5, Math.abs(roundedAdjustment));
                  const specificAdvice = type === 'Loan'
                    ? `Loan achievement is at ${pct}%. Recommend reducing the next loan budget by ${deficitValue}% or reviewing approval bottlenecks.`
                    : `Savings achievement is at ${pct}%. Recommend lowering the target budget by ${deficitValue}% or intensifying mobilization.`;
                  return {
                    status: "NEEDS REVIEW",
                    msg: specificAdvice,
                    bg: 'bg-slate-50',
                    border: 'border-slate-200',
                    badgeText: 'text-slate-700',
                    badgeBg: 'bg-slate-200'
                  };
                }
              };

              const savingsInsight = getInsight(item.savingsTargetPct, 'Savings');
              const loanInsight = getInsight(item.loanTargetPct, 'Loan');

              return (
                <div key={idx} className="border border-gray-200 shadow-sm rounded-xl p-4 bg-white">
                  <h4 className="font-bold text-slate-800 text-sm border-b border-gray-100 pb-2 mb-3">
                    {item.branchName}
                  </h4>
                  
                  <div className="space-y-3">
                    {/* Savings Insight Box */}
                    <div className={`p-3 rounded-lg border ${savingsInsight.border} ${savingsInsight.bg} space-y-2`}>
                      <div className="flex justify-between items-start">
                        <span className="text-xs font-bold text-gray-700">Savings Plan</span>
                        <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${savingsInsight.badgeBg} ${savingsInsight.badgeText}`}>
                          {savingsInsight.status}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 leading-relaxed">{savingsInsight.msg}</p>
                    </div>

                    {/* Loan Insight Box */}
                    <div className={`p-3 rounded-lg border ${loanInsight.border} ${loanInsight.bg} space-y-2`}>
                      <div className="flex justify-between items-start">
                        <span className="text-xs font-bold text-gray-700">Loan Plan</span>
                        <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${loanInsight.badgeBg} ${loanInsight.badgeText}`}>
                          {loanInsight.status}
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 leading-relaxed">{loanInsight.msg}</p>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>}

      {activePage === 'loans' && (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <div><h2 className="font-bold text-slate-900">Overdue loan register</h2><p className="mt-1 text-sm text-slate-500">Outstanding balances older than 30 days</p></div>
              <label className="text-xs font-semibold text-slate-500">Branch
                <select value={selectedBranch} onChange={(event) => setSelectedBranch(event.target.value)} className="ml-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
                  <option value="ALL">All branches</option>
                  {branches.map((branch) => <option key={branch.id} value={branch.name}>{branch.name}</option>)}
                </select>
              </label>
            </div>
            <div className="space-y-3">
              {overdueLoans.filter((loan) => selectedBranch === 'ALL' || loan.branch_name === selectedBranch).map((loan) => (
                <div key={loan.id} className="rounded-xl border border-sky-100 bg-sky-50/60 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div><h3 className="font-bold text-slate-900">{loan.branch_name}</h3><p className="mt-1 text-xs text-slate-500">Loan date: {loan.loan_date}{loan.description ? ` · ${loan.description}` : ''}</p></div>
                    <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-bold text-sky-800">{loan.days_outstanding} days overdue</span>
                  </div>
                  <p className="mt-3 text-lg font-bold text-slate-900">ETB {Number(loan.outstanding_amount).toLocaleString()}</p>
                </div>
              ))}
              {!overdueLoans.filter((loan) => selectedBranch === 'ALL' || loan.branch_name === selectedBranch).length && <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500">No overdue loans for this selection.</p>}
            </div>
          </article>
          <article className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="font-bold text-slate-900">Send a branch reminder</h2>
            <p className="mt-1 text-sm text-slate-500">The assigned branch staff will see this notice when they sign in.</p>
            {reminderFeedback && <p role="status" className="mt-4 rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm text-sky-800">{reminderFeedback}</p>}
            {reminderError && <p role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{reminderError}</p>}
            <form onSubmit={handleSendReminder} className="mt-5 space-y-4">
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Send to branch *
                <select required value={reminderDraft.branch} onChange={(event) => setReminderDraft({ ...reminderDraft, branch: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal normal-case text-slate-800 outline-none focus:border-sky-500">
                  <option value="">Select a branch</option>
                  {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
                </select>
              </label>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Reminder title *
                <input required maxLength={160} value={reminderDraft.title} onChange={(event) => setReminderDraft({ ...reminderDraft, title: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal normal-case text-slate-800 outline-none focus:border-sky-500" placeholder="e.g. Follow up on overdue loans" />
              </label>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">Message *
                <textarea required rows={5} value={reminderDraft.message} onChange={(event) => setReminderDraft({ ...reminderDraft, message: event.target.value })} className="mt-1 w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal normal-case text-slate-800 outline-none focus:border-sky-500" placeholder="Write an actionable follow-up reminder..." />
              </label>
              <button disabled={sendingReminder || !branches.length} type="submit" className="w-full rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60">{sendingReminder ? 'Sending...' : 'Send branch reminder'}</button>
            </form>
          </article>
        </div>
      )}

      {activePage === 'reminders' && (
        <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-700"><Bell size={20} /></span>
            <div><h2 className="font-bold text-slate-900">Recent branch reminders</h2><p className="text-sm text-slate-500">Messages sent to branch teams</p></div>
          </div>
          {reminderFeedback && <p role="status" className="mb-4 rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm text-sky-800">{reminderFeedback}</p>}
          {reminderError && <p role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{reminderError}</p>}
          <div className="space-y-3">
            {branchReminders.map((reminder) => (
              <div key={reminder.id} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                {editingReminder?.id === reminder.id ? (
                  <form onSubmit={handleUpdateReminder} className="space-y-3">
                    <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Branch
                      <select required value={editingReminder.branch} onChange={(event) => setEditingReminder({ ...editingReminder, branch: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal normal-case text-slate-800 outline-none focus:border-sky-500">
                        {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
                      </select>
                    </label>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Title
                      <input required maxLength={160} value={editingReminder.title} onChange={(event) => setEditingReminder({ ...editingReminder, title: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal normal-case text-slate-800 outline-none focus:border-sky-500" />
                    </label>
                    <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Message
                      <textarea required rows={4} value={editingReminder.message} onChange={(event) => setEditingReminder({ ...editingReminder, message: event.target.value })} className="mt-1 w-full resize-y rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal normal-case text-slate-800 outline-none focus:border-sky-500" />
                    </label>
                    <div className="flex justify-end gap-2">
                      <button type="button" onClick={() => setEditingReminder(null)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"><X size={15} className="mr-1 inline" />Cancel</button>
                      <button type="submit" disabled={savingReminder} className="rounded-lg bg-sky-600 px-3 py-2 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60">{savingReminder ? 'Saving...' : 'Save changes'}</button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div><h3 className="font-semibold text-slate-900">{reminder.title}</h3><p className="mt-1 text-xs text-slate-500">{reminder.branch_name} · {new Date(reminder.created_at).toLocaleString()} · By {reminder.created_by_name || 'Admin'}</p></div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-sky-100 px-2.5 py-1 text-[11px] font-semibold text-sky-800">Active</span>
                        <button type="button" onClick={() => { setReminderError(''); setReminderFeedback(''); setEditingReminder({ id: reminder.id, branch: String(reminder.branch), title: reminder.title, message: reminder.message }); }} className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-100" aria-label={`Edit ${reminder.title}`} title="Edit reminder"><Pencil size={15} /></button>
                        <button type="button" onClick={() => handleDeleteReminder(reminder)} className="rounded-lg border border-rose-100 bg-white p-2 text-rose-600 hover:bg-rose-50" aria-label={`Delete ${reminder.title}`} title="Delete reminder"><Trash2 size={15} /></button>
                      </div>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">{reminder.message}</p>
                  </>
                )}
              </div>
            ))}
            {!branchReminders.length && <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500">No branch reminders have been sent yet.</p>}
          </div>
        </article>
      )}

      {/* SUMMARY SUBMISSIONS TABLE */}
      {activePage === 'reports' && <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm space-y-4">
        <h3 className="font-bold text-slate-800 text-sm">
          Branch Summaries ({viewMode === 'daily' ? `Daily View — ${selectedDate}` : `Fiscal Year ${selectedYear}`})
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 border-b text-gray-500 font-semibold">
              <tr>
                <th className="p-3">Branch</th>
                <th className="p-3">Period</th>
                <th className="p-3">Net Saving</th>
                <th className="p-3">Savings Target %</th>
                <th className="p-3">Loan Disbursed</th>
                <th className="p-3">Loan Target %</th>
                <th className="p-3">Active Savers</th>
                <th className="p-3">Loan Clients</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {displayMetrics.map((item, idx) => (
                <tr key={idx} className="hover:bg-gray-50">
                  <td className="p-3 font-bold text-slate-800">{item.branchName}</td>
                  <td className="p-3 text-gray-500">{item.date}</td>
                  <td className="p-3 font-semibold text-sky-700">ETB {item.netSavings.toLocaleString()}</td>
                  <td className="p-3 font-medium">{item.savingsTargetPct}%</td>
                  <td className="p-3 font-semibold text-blue-600">ETB {item.loanDisbursed.toLocaleString()}</td>
                  <td className="p-3 font-medium">{item.loanTargetPct}%</td>
                  <td className="p-3 text-gray-700">{item.activeSavers}</td>
                  <td className="p-3 text-gray-700">{item.loanClients}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>}

      {/* Floating AI Copilot Widget */}
      <FloatingAICopilot dashboardData={displayMetrics} />
      </section>
    </div>
  );
}