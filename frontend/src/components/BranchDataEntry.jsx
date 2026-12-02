import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle, Bell, Building2, CalendarDays, CheckCircle2, ClipboardList,
  LayoutDashboard, RefreshCw, Upload, Wallet
} from 'lucide-react';
import {
  createLoanExposure, deleteLoanExposure, fetchBranchReminders, fetchLoanExposures,
  submitDailyMetric, updateLoanExposure, uploadExcelMetrics
} from '../api';

const initialMetricForm = () => ({
  date: new Date().toISOString().split('T')[0],
  saving_plan: '',
  net_saving: '',
  saver_plan_count: '',
  net_saver_count: '',
  loan_disbursement_plan: '',
  loan_disbursement: '',
  loan_client_plan: '',
  loan_client_count: '',
});

const emptyLoanForm = () => ({
  loan_date: new Date().toISOString().split('T')[0],
  outstanding_amount: '',
  description: '',
  is_settled: false,
});

const getErrorMessage = (error, fallback) => {
  const data = error.response?.data;
  if (typeof data?.detail === 'string') return data.detail;
  if (data && typeof data === 'object') {
    return Object.values(data).flat().join(' ') || fallback;
  }
  return fallback;
};

const formatCurrency = (amount) => `ETB ${Number(amount || 0).toLocaleString()}`;

function Field({ label, name, value, onChange, type = 'number', required = false, min, step = 'any', placeholder }) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-slate-600">{label}{required && ' *'}</span>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        min={min}
        step={step}
        placeholder={placeholder}
        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100"
      />
    </label>
  );
}

export default function BranchOfficerDashboard() {
  const [activePage, setActivePage] = useState('overview');
  const [formData, setFormData] = useState(initialMetricForm);
  const [loanForm, setLoanForm] = useState(emptyLoanForm);
  const [editingLoan, setEditingLoan] = useState(null);
  const [loans, setLoans] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [statusMsg, setStatusMsg] = useState({ text: '', type: '' });

  const loadBranchData = async () => {
    try {
      const [loansResponse, remindersResponse] = await Promise.all([
        fetchLoanExposures(),
        fetchBranchReminders(),
      ]);
      setLoans(Array.isArray(loansResponse.data) ? loansResponse.data : loansResponse.data.results || []);
      setReminders(Array.isArray(remindersResponse.data) ? remindersResponse.data : remindersResponse.data.results || []);
    } catch (error) {
      setStatusMsg({ type: 'error', text: getErrorMessage(error, 'Could not load branch loans and reminders.') });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBranchData();
  }, []);

  const overdueLoans = useMemo(() => loans.filter((loan) => loan.is_overdue), [loans]);
  const totalOutstanding = useMemo(
    () => loans.filter((loan) => !loan.is_settled).reduce((sum, loan) => sum + Number(loan.outstanding_amount || 0), 0),
    [loans],
  );
  const overdueAmount = useMemo(
    () => overdueLoans.reduce((sum, loan) => sum + Number(loan.outstanding_amount || 0), 0),
    [overdueLoans],
  );

  const handleMetricChange = (event) => {
    setFormData((previous) => ({ ...previous, [event.target.name]: event.target.value }));
  };

  const handleExcelUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const uploadData = new FormData();
    uploadData.append('excel_file', file);
    setUploading(true);
    setStatusMsg({ text: '', type: '' });
    try {
      const response = await uploadExcelMetrics(uploadData);
      if (!response.data.success) {
        setStatusMsg({ text: response.data.error || 'Could not import this file.', type: 'error' });
        return;
      }
      const data = response.data.data;
      setFormData((previous) => ({
        ...previous,
        date: data.date || previous.date,
        saving_plan: data.saving_plan ?? previous.saving_plan,
        net_saving: data.net_saving ?? previous.net_saving,
        saver_plan_count: data.saver_plan_count ?? previous.saver_plan_count,
        net_saver_count: data.net_saver_count ?? previous.net_saver_count,
        loan_disbursement_plan: data.loan_disb_plan ?? previous.loan_disbursement_plan,
        loan_disbursement: data.loan_disbursed ?? previous.loan_disbursement,
        loan_client_plan: data.loan_client_plan ?? previous.loan_client_plan,
        loan_client_count: data.loan_client_count ?? previous.loan_client_count,
      }));
      setStatusMsg({ text: 'Excel file read and form fields populated.', type: 'success' });
    } catch (error) {
      setStatusMsg({ text: getErrorMessage(error, 'Could not process the Excel file.'), type: 'error' });
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  const handleMetricSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setStatusMsg({ text: '', type: '' });
    const payload = {
      date: formData.date,
      saving_plan: Number(formData.saving_plan) || 0,
      net_saving: Number(formData.net_saving) || 0,
      saver_plan_count: Number.parseInt(formData.saver_plan_count, 10) || 0,
      net_saver_count: Number.parseInt(formData.net_saver_count, 10) || 0,
      loan_disbursement_plan: Number(formData.loan_disbursement_plan) || 0,
      loan_disbursement: Number(formData.loan_disbursement) || 0,
      loan_client_plan: Number.parseInt(formData.loan_client_plan, 10) || 0,
      loan_client_count: Number.parseInt(formData.loan_client_count, 10) || 0,
    };
    try {
      await submitDailyMetric(payload);
      setStatusMsg({ text: 'Daily metrics submitted successfully.', type: 'success' });
      setFormData(initialMetricForm());
    } catch (error) {
      setStatusMsg({ text: getErrorMessage(error, 'Could not submit daily metrics.'), type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoanSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setStatusMsg({ text: '', type: '' });
    const payload = {
      ...loanForm,
      outstanding_amount: Number(loanForm.outstanding_amount),
    };
    try {
      if (editingLoan) {
        await updateLoanExposure(editingLoan.id, payload);
        setStatusMsg({ text: 'Outstanding loan record updated.', type: 'success' });
      } else {
        await createLoanExposure(payload);
        setStatusMsg({ text: 'Outstanding loan record added.', type: 'success' });
      }
      setLoanForm(emptyLoanForm());
      setEditingLoan(null);
      await loadBranchData();
    } catch (error) {
      setStatusMsg({ text: getErrorMessage(error, 'Could not save this loan record.'), type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteLoan = async (loan) => {
    if (!window.confirm('Delete this loan record? Use the settled option to keep a record of repaid loans.')) return;
    try {
      await deleteLoanExposure(loan.id);
      setStatusMsg({ text: 'Loan record deleted.', type: 'success' });
      await loadBranchData();
    } catch (error) {
      setStatusMsg({ text: getErrorMessage(error, 'Could not delete loan record.'), type: 'error' });
    }
  };

  const beginEditLoan = (loan) => {
    setEditingLoan(loan);
    setLoanForm({
      loan_date: loan.loan_date,
      outstanding_amount: loan.outstanding_amount,
      description: loan.description || '',
      is_settled: loan.is_settled,
    });
  };

  const navItems = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'metrics', label: 'Daily metrics', icon: ClipboardList },
    { id: 'loans', label: 'Dispersed loans', icon: Wallet, badge: overdueLoans.length },
    { id: 'reminders', label: 'Reminders', icon: Bell, badge: reminders.length },
  ];

  if (loading) {
    return <div className="p-8 text-center text-sm font-medium text-slate-500">Loading branch workspace...</div>;
  }

  return (
    <div className="mx-auto flex max-w-[1500px] flex-col gap-6 py-2 lg:flex-row">
      <aside className="shrink-0 lg:w-64">
        <div className="rounded-2xl bg-slate-900 p-4 text-white shadow-xl lg:sticky lg:top-6">
          <div className="px-3 py-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-300">Branch operations</p>
            <h2 className="mt-2 text-xl font-bold">Manager workspace</h2>
            <p className="mt-1 text-xs text-slate-400">Daily reporting and loan follow-up</p>
          </div>
          <nav className="mt-3 space-y-1" aria-label="Branch dashboard pages">
            {navItems.map(({ id, label, icon: Icon, badge }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActivePage(id)}
                aria-current={activePage === id ? 'page' : undefined}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${
                  activePage === id ? 'bg-sky-400 text-slate-950' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon size={18} />
                <span>{label}</span>
                {badge > 0 && <span className="ml-auto rounded-full bg-white/15 px-2 py-0.5 text-xs">{badge}</span>}
              </button>
            ))}
          </nav>
          <div className="mt-8 rounded-xl border border-slate-700 bg-slate-800/70 p-3">
            <div className="flex items-center gap-2 text-sky-200"><Building2 size={15} /><p className="text-xs font-semibold">Branch workspace</p></div>
            <p className="mt-1 text-xs leading-5 text-slate-400">Loan reminders are shared by your administrator with this branch.</p>
          </div>
        </div>
      </aside>

      <section className="min-w-0 flex-1 space-y-6">
        <header className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-700">Akufada Microfinance</p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              {activePage === 'overview' ? 'Branch dashboard' : activePage === 'metrics' ? 'Daily metrics' : activePage === 'loans' ? 'Dispersed loans' : 'Branch reminders'}
            </h1>
            <p className="mt-1 text-sm text-slate-500">Track branch reporting, outstanding balances, and admin updates.</p>
          </div>
          <button type="button" onClick={() => { setLoading(true); loadBranchData(); }} className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
            <RefreshCw size={16} /> Refresh
          </button>
        </header>

        {statusMsg.text && (
          <div role="status" className={`rounded-lg border p-3 text-sm font-medium ${
            statusMsg.type === 'success' ? 'border-sky-200 bg-sky-50 text-sky-800' : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}>{statusMsg.text}</div>
        )}

        {activePage === 'overview' && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {[
                { label: 'Outstanding loans', value: formatCurrency(totalOutstanding), icon: Wallet, color: 'bg-sky-50 text-sky-700' },
                { label: 'Past 30 days', value: overdueLoans.length, icon: AlertTriangle, color: 'bg-slate-100 text-slate-700' },
                { label: 'Overdue amount', value: formatCurrency(overdueAmount), icon: CalendarDays, color: 'bg-blue-50 text-blue-700' },
              ].map(({ label, value, icon: Icon, color }) => (
                <article key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${color}`}><Icon size={19} /></div>
                  <p className="text-sm font-medium text-slate-500">{label}</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
                </article>
              ))}
            </div>
            {overdueLoans.length > 0 && (
              <article className="rounded-2xl border border-sky-200 bg-sky-50 p-5">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 shrink-0 text-sky-700" size={20} />
                  <div>
                    <h2 className="font-bold text-sky-900">Overdue loans need follow-up</h2>
                    <p className="mt-1 text-sm text-sky-800">{overdueLoans.length} outstanding loan record{overdueLoans.length === 1 ? '' : 's'} passed 30 days. Your administrator can send a reminder to this branch.</p>
                    <button type="button" onClick={() => setActivePage('loans')} className="mt-3 text-sm font-semibold text-sky-900 underline underline-offset-2">Review overdue records</button>
                  </div>
                </div>
              </article>
            )}
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div><h2 className="font-bold text-slate-900">Administrator reminders</h2><p className="mt-1 text-sm text-slate-500">Messages shared with your branch</p></div>
                <button type="button" onClick={() => setActivePage('reminders')} className="text-sm font-semibold text-sky-700 hover:text-sky-900">View all</button>
              </div>
              {reminders.slice(0, 3).map((reminder) => (
                <div key={reminder.id} className="mb-3 rounded-xl border border-slate-100 bg-slate-50 p-4 last:mb-0">
                  <p className="font-semibold text-slate-800">{reminder.title}</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{reminder.message}</p>
                  <p className="mt-2 text-xs text-slate-400">{new Date(reminder.created_at).toLocaleString()}</p>
                </div>
              ))}
              {!reminders.length && <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No reminders from your administrator.</p>}
            </article>
          </div>
        )}

        {activePage === 'metrics' && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5">
              <h2 className="font-bold text-slate-900">Submit daily branch metrics</h2>
              <p className="mt-1 text-sm text-slate-500">Record your daily savings, clients, and lending activity.</p>
            </div>
            <label className="mb-5 flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 transition hover:border-sky-400 hover:bg-sky-50">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white text-sky-700 shadow-sm"><Upload size={18} /></span>
              <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-slate-800">Import daily metrics from Excel</span><span className="block text-xs text-slate-500">Choose an .xlsx or .xls file to fill in the form.</span></span>
              <input type="file" accept=".xlsx,.xls" onChange={handleExcelUpload} disabled={uploading} className="sr-only" />
              <span className="text-xs font-semibold text-sky-700">{uploading ? 'Processing...' : 'Browse'}</span>
            </label>
            <form onSubmit={handleMetricSubmit} className="space-y-5">
              <Field label="Reporting date" name="date" type="date" value={formData.date} onChange={handleMetricChange} required />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Savings plan (ETB)" name="saving_plan" value={formData.saving_plan} onChange={handleMetricChange} min="0" required />
                <Field label="Net savings (ETB)" name="net_saving" value={formData.net_saving} onChange={handleMetricChange} min="0" required />
                <Field label="Saver plan (count)" name="saver_plan_count" value={formData.saver_plan_count} onChange={handleMetricChange} min="0" step="1" required />
                <Field label="Net saver count" name="net_saver_count" value={formData.net_saver_count} onChange={handleMetricChange} min="0" step="1" required />
                <Field label="Loan disbursement plan (ETB)" name="loan_disbursement_plan" value={formData.loan_disbursement_plan} onChange={handleMetricChange} min="0" required />
                <Field label="Loans disbursed (ETB)" name="loan_disbursement" value={formData.loan_disbursement} onChange={handleMetricChange} min="0" required />
                <Field label="Loan client plan" name="loan_client_plan" value={formData.loan_client_plan} onChange={handleMetricChange} min="0" step="1" required />
                <Field label="Loan client count" name="loan_client_count" value={formData.loan_client_count} onChange={handleMetricChange} min="0" step="1" required />
              </div>
              <button disabled={submitting} type="submit" className="rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:opacity-60">{submitting ? 'Submitting...' : 'Submit metrics'}</button>
            </form>
          </div>
        )}

        {activePage === 'loans' && (
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4"><h2 className="font-bold text-slate-900">Loan register</h2><p className="mt-1 text-sm text-slate-500">Outstanding balances are flagged when more than 30 days old.</p></div>
              <div className="space-y-3">
                {loans.map((loan) => (
                  <div key={loan.id} className={`rounded-xl border p-4 ${loan.is_overdue ? 'border-sky-200 bg-sky-50/60' : 'border-slate-100 bg-white'}`}>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold text-slate-900">{formatCurrency(loan.outstanding_amount)}</p>
                          {loan.is_settled
                            ? <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">Settled</span>
                            : loan.is_overdue
                              ? <span className="rounded-full bg-sky-100 px-2.5 py-1 text-[11px] font-semibold text-sky-800">Overdue · {loan.days_outstanding} days</span>
                              : <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">{loan.days_outstanding} days</span>}
                        </div>
                        <p className="mt-1 text-xs text-slate-500">Disbursed {loan.loan_date}{loan.description ? ` · ${loan.description}` : ''}</p>
                      </div>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => beginEditLoan(loan)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-white">Edit</button>
                        <button type="button" onClick={() => handleDeleteLoan(loan)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-500 hover:bg-white">Delete</button>
                      </div>
                    </div>
                  </div>
                ))}
                {!loans.length && <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500">No outstanding loan records yet.</p>}
              </div>
            </article>
            <article className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-bold text-slate-900">{editingLoan ? 'Update loan record' : 'Add dispersed loan'}</h2>
              <p className="mt-1 text-sm text-slate-500">Enter the outstanding, unreturned balance and its original disbursement date.</p>
              <form onSubmit={handleLoanSubmit} className="mt-5 space-y-4">
                <Field label="Loan disbursement date" name="loan_date" type="date" value={loanForm.loan_date} onChange={(event) => setLoanForm({ ...loanForm, loan_date: event.target.value })} required />
                <Field label="Outstanding loan amount (ETB)" name="outstanding_amount" value={loanForm.outstanding_amount} onChange={(event) => setLoanForm({ ...loanForm, outstanding_amount: event.target.value })} min="0" step="0.01" required />
                <Field label="Reference (optional)" name="description" type="text" value={loanForm.description} onChange={(event) => setLoanForm({ ...loanForm, description: event.target.value })} placeholder="Internal loan reference" />
                <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                  <input type="checkbox" checked={loanForm.is_settled} onChange={(event) => setLoanForm({ ...loanForm, is_settled: event.target.checked, outstanding_amount: event.target.checked ? '0' : loanForm.outstanding_amount === '0' ? '' : loanForm.outstanding_amount })} className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500" />
                  Mark loan as fully repaid
                </label>
                <div className="flex gap-2">
                  <button disabled={submitting} type="submit" className="flex-1 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-60">{submitting ? 'Saving...' : editingLoan ? 'Save changes' : 'Add loan record'}</button>
                  {editingLoan && <button type="button" onClick={() => { setEditingLoan(null); setLoanForm(emptyLoanForm()); }} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>}
                </div>
              </form>
            </article>
          </div>
        )}

        {activePage === 'reminders' && (
          <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-700"><Bell size={20} /></span>
              <div><h2 className="font-bold text-slate-900">Administrator reminders</h2><p className="text-sm text-slate-500">Broadcasts for your branch</p></div>
            </div>
            <div className="space-y-3">
              {reminders.map((reminder) => (
                <div key={reminder.id} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-semibold text-slate-900">{reminder.title}</h3>
                    <span className="shrink-0 rounded-full bg-sky-100 px-2.5 py-1 text-[11px] font-semibold text-sky-800">Branch notice</span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{reminder.message}</p>
                  <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-400"><CheckCircle2 size={13} /> From {reminder.created_by_name || 'Administrator'} · {new Date(reminder.created_at).toLocaleString()}</div>
                </div>
              ))}
              {!reminders.length && <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500">There are no active reminders for this branch.</p>}
            </div>
          </article>
        )}
      </section>
    </div>
  );
}
