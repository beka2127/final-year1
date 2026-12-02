import React, { useState, useEffect } from 'react';
import {
  ArrowRight, Building2, FileText, LayoutDashboard, MapPin, Pencil, Plus, RefreshCw,
  Search, ShieldCheck, Trash2, Users
} from 'lucide-react';
import {
  createBranch, createUser, deleteBranch, deleteUser, fetchAuditLogs, fetchBranches,
  fetchUsers, resetUserPassword, updateBranch, updateUser
} from '../api';

export default function HRPortal() {
  const [users, setUsers] = useState([]);
  const [branches, setBranches] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditLogsLoading, setAuditLogsLoading] = useState(false);
  const [auditLogsError, setAuditLogsError] = useState('');
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [activeSection, setActiveSection] = useState('overview');
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [branchForm, setBranchForm] = useState({ name: '', code: '', location: '' });
  const [editingBranch, setEditingBranch] = useState(null);
  const [savingBranch, setSavingBranch] = useState(false);

  // Provision New User Form State
  const [newUser, setNewUser] = useState({
    username: '',
    first_name: '',
    last_name: '',
    password: '',
    role: 'BRANCH_OFFICER',
    branch: ''
  });

  // Password Visibility States
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [showResetPassword, setShowResetPassword] = useState(false);

  // Modal States
  const [editingUser, setEditingUser] = useState(null);
  const [passwordUser, setPasswordUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [usersRes, branchesRes] = await Promise.all([fetchUsers(), fetchBranches()]);
      const userData = usersRes.data;
      const branchData = branchesRes.data;
      setUsers(Array.isArray(userData) ? userData : userData.results || []);
      setBranches(Array.isArray(branchData) ? branchData : branchData.results || []);
    } catch (err) {
      setMessage({
        type: 'error',
        text: err.response?.data?.detail || 'Could not load HR data. Check your connection and permissions.'
      });
    } finally {
      setLoading(false);
    }
  };

  const loadAuditLogs = async () => {
    setAuditLogsLoading(true);
    setAuditLogsError('');
    try {
      const response = await fetchAuditLogs();
      const data = response.data;
      setAuditLogs(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      setAuditLogsError(
        err.response?.data?.detail || 'Could not load activity logs. Check your connection and permissions.'
      );
    } finally {
      setAuditLogsLoading(false);
    }
  };

  const getErrorMessage = (err, fallback) => {
    const data = err.response?.data;
    if (typeof data?.detail === 'string') return data.detail;
    if (typeof data === 'string') return data;
    if (data && typeof data === 'object') {
      return Object.values(data).flat().join(' ') || fallback;
    }
    return fallback;
  };

  // Password Strength Validator
  const validatePassword = (password) => {
    return {
      hasMinLength: password.length >= 8,
      hasUpper: /[A-Z]/.test(password),
      hasLower: /[a-z]/.test(password),
      hasNumber: /[0-9]/.test(password),
      hasSpecial: /[^A-Za-z0-9]/.test(password)
    };
  };

  const isPasswordValid = (password) => {
    const checks = validatePassword(password);
    return Object.values(checks).every(Boolean);
  };

  // Provision New User
  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!isPasswordValid(newUser.password)) {
      setMessage({ type: 'error', text: 'Password does not meet all security requirements.' });
      return;
    }

    try {
      await createUser({ ...newUser, branch: newUser.branch || null });
      setMessage({ type: 'success', text: `Account created for ${newUser.username}` });
      setNewUser({
        username: '',
        first_name: '',
        last_name: '',
        password: '',
        role: 'BRANCH_OFFICER',
        branch: ''
      });
      setShowCreatePassword(false);
      loadData();
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err, 'Could not create user.') });
    }
  };

  // Update User Details
  const handleUpdateUser = async (e) => {
    e.preventDefault();
    try {
      await updateUser(editingUser.id, { ...editingUser, branch: editingUser.branch || null });
      setMessage({ type: 'success', text: `Updated ${editingUser.username}'s details` });
      setEditingUser(null);
      loadData();
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err, 'Could not update user details.') });
    }
  };

  // Reset User Password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!isPasswordValid(newPassword)) {
      setMessage({ type: 'error', text: 'New password does not meet all security requirements.' });
      return;
    }

    try {
      await resetUserPassword(passwordUser.id, newPassword);
      setMessage({ type: 'success', text: `Password updated for ${passwordUser.username}` });
      setPasswordUser(null);
      setNewPassword('');
      setShowResetPassword(false);
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err, 'Could not reset password.') });
    }
  };

  // Delete User Action
  const handleDeleteUser = async (user) => {
    const confirmDelete = window.confirm(
      `Are you sure you want to delete user "${user.username}"? This action cannot be undone.`
    );
    if (!confirmDelete) return;

    try {
      await deleteUser(user.id);
      setMessage({ type: 'success', text: `User "${user.username}" removed permanently.` });
      loadData();
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err, 'Could not delete user.') });
    }
  };

  const handleSaveBranch = async (e) => {
    e.preventDefault();
    setSavingBranch(true);
    try {
      if (editingBranch) {
        await updateBranch(editingBranch.id, branchForm);
        setMessage({ type: 'success', text: `Updated ${branchForm.name}.` });
      } else {
        await createBranch(branchForm);
        setMessage({ type: 'success', text: `Added ${branchForm.name}.` });
      }
      setBranchForm({ name: '', code: '', location: '' });
      setEditingBranch(null);
      await loadData();
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err, 'Could not save branch.') });
    } finally {
      setSavingBranch(false);
    }
  };

  const handleDeleteBranch = async (branch) => {
    if (!window.confirm(`Delete "${branch.name}"? Branches with metric history cannot be deleted.`)) return;
    try {
      await deleteBranch(branch.id);
      setMessage({ type: 'success', text: `${branch.name} was deleted.` });
      await loadData();
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err, 'Could not delete branch.') });
    }
  };

  const visibleUsers = users.filter((user) => {
    const search = searchTerm.trim().toLowerCase();
    const matchesSearch = !search || [user.username, user.first_name, user.last_name, user.branch_name]
      .some((value) => String(value || '').toLowerCase().includes(search));
    return matchesSearch && (!roleFilter || user.role === roleFilter);
  });

  const roleOptions = [
    { value: 'BRANCH_OFFICER', label: 'Branch Officer', description: 'Enters daily branch performance data.' },
    { value: 'HR_MANAGER', label: 'HR Manager', description: 'Manages staff accounts, roles, and branches.' },
    { value: 'SUPER_ADMIN', label: 'Executive Admin', description: 'Views organization-wide performance and insights.' }
  ];

  // Render Password Requirement Badges
  const renderPasswordRequirements = (password) => {
    const checks = validatePassword(password);
    const reqs = [
      { label: '8+ chars', met: checks.hasMinLength },
      { label: '1 Uppercase (A-Z)', met: checks.hasUpper },
      { label: '1 Lowercase (a-z)', met: checks.hasLower },
      { label: '1 Number (0-9)', met: checks.hasNumber },
      { label: '1 Special (@, #, $, !)', met: checks.hasSpecial }
    ];

    return (
      <div className="grid grid-cols-2 gap-1 pt-2 text-[11px]">
        {reqs.map((r, i) => (
          <div key={i} className={`flex items-center space-x-1 ${r.met ? 'text-emerald-600 font-semibold' : 'text-gray-400'}`}>
            <span>{r.met ? '✓' : '○'}</span>
            <span>{r.label}</span>
          </div>
        ))}
      </div>
    );
  };

  if (loading) return <div className="p-8 text-gray-500 font-medium text-center">Loading HR Portal...</div>;

  return (
    <div className="max-w-[1500px] mx-auto flex flex-col lg:flex-row gap-6 py-2">
      <aside className="lg:w-64 shrink-0">
        <div className="lg:sticky lg:top-6 rounded-2xl bg-slate-950 p-4 text-white shadow-xl">
          <div className="px-3 py-4">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-400">People operations</p>
            <h2 className="mt-2 text-xl font-bold">HR Workspace</h2>
            <p className="mt-1 text-xs text-slate-400">Manage your people and locations</p>
          </div>
          <nav className="mt-3 space-y-1" aria-label="HR dashboard sections">
            {[
              { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
              { id: 'users', label: 'User accounts', icon: Users },
              { id: 'branches', label: 'Branches', icon: Building2 },
              { id: 'roles', label: 'Roles', icon: ShieldCheck },
              { id: 'logs', label: 'Logs', icon: FileText }
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActiveSection(id);
                  if (id === 'logs') loadAuditLogs();
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition ${
                  activeSection === id ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
                aria-current={activeSection === id ? 'page' : undefined}
              >
                <Icon size={18} />
                <span>{label}</span>
                {id === 'users' && <span className="ml-auto text-xs opacity-70">{users.length}</span>}
                {id === 'branches' && <span className="ml-auto text-xs opacity-70">{branches.length}</span>}
              </button>
            ))}
          </nav>
          <div className="mt-8 rounded-xl border border-slate-800 bg-slate-900 p-3">
            <p className="text-xs font-semibold text-slate-200">Quick tip</p>
            <p className="mt-1 text-xs leading-5 text-slate-400">Create a branch before assigning staff to it.</p>
          </div>
        </div>
      </aside>

      <section className="min-w-0 flex-1 space-y-6">
        <header className="flex flex-col gap-3 border-b border-slate-200 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">Akufada Microfinance</p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              {activeSection === 'overview' ? 'HR dashboard' : activeSection === 'users' ? 'User accounts' : activeSection === 'branches' ? 'Branch management' : activeSection === 'logs' ? 'Activity logs' : 'Role management'}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {activeSection === 'logs'
                ? 'Review sign-ins and recorded activity by user, IP address, action, and time.'
                : 'Manage staff access, roles, and branch locations.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (activeSection === 'logs') loadAuditLogs();
              else { setLoading(true); loadData(); }
            }}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <RefreshCw size={16} /> Refresh data
          </button>
        </header>

        {message.text && (
          <div role="status" className={`rounded-lg border p-3 text-sm font-medium ${
            message.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}>
            {message.text}
          </div>
        )}

        {activeSection === 'overview' && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { label: 'Total staff', value: users.length, icon: Users, tone: 'bg-blue-50 text-blue-700' },
                { label: 'Active accounts', value: users.filter((user) => user.is_active !== false).length, icon: ShieldCheck, tone: 'bg-emerald-50 text-emerald-700' },
                { label: 'Branches', value: branches.length, icon: Building2, tone: 'bg-violet-50 text-violet-700' },
                { label: 'Access roles', value: roleOptions.length, icon: LayoutDashboard, tone: 'bg-amber-50 text-amber-700' }
              ].map(({ label, value, icon: Icon, tone }) => (
                <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}><Icon size={20} /></div>
                  <p className="text-sm font-medium text-slate-500">{label}</p>
                  <p className="mt-1 text-3xl font-bold text-slate-900">{value}</p>
                </div>
              ))}
            </div>
            <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <div><h2 className="font-bold text-slate-900">Team overview</h2><p className="mt-1 text-sm text-slate-500">Staff distribution by role</p></div>
                  <button type="button" onClick={() => setActiveSection('roles')} className="text-sm font-semibold text-emerald-700 hover:text-emerald-800">Manage roles <ArrowRight size={15} className="ml-1 inline" /></button>
                </div>
                <div className="mt-5 space-y-4">
                  {roleOptions.map((role) => {
                    const count = users.filter((user) => user.role === role.value).length;
                    const width = users.length ? `${(count / users.length) * 100}%` : '0%';
                    return (
                      <button key={role.value} type="button" onClick={() => { setRoleFilter(role.value); setActiveSection('users'); }} className="w-full text-left">
                        <div className="mb-1 flex justify-between text-sm"><span className="font-medium text-slate-700">{role.label}</span><span className="text-slate-500">{count}</span></div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width }} /></div>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <div><h2 className="font-bold text-slate-900">Branches</h2><p className="mt-1 text-sm text-slate-500">Your registered locations</p></div>
                  <button type="button" onClick={() => setActiveSection('branches')} className="rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"><Plus size={14} className="mr-1 inline" /> Add branch</button>
                </div>
                <div className="mt-4 space-y-3">
                  {branches.slice(0, 4).map((branch) => (
                    <div key={branch.id} className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-emerald-700 shadow-sm"><MapPin size={17} /></span>
                      <div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-800">{branch.name}</p><p className="text-xs text-slate-500">{branch.code} · {branch.location || 'Location not set'}</p></div>
                    </div>
                  ))}
                  {!branches.length && <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No branches yet. Add your first branch to get started.</p>}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={() => setActiveSection('users')} className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"><Users size={16} className="mr-2 inline" />Manage team</button>
              <button type="button" onClick={() => { setEditingBranch(null); setBranchForm({ name: '', code: '', location: '' }); setActiveSection('branches'); }} className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Plus size={16} className="mr-2 inline" />Add a branch</button>
            </div>
          </div>
        )}

        {activeSection === 'users' && (
          <>
      <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-slate-800 border-b pb-2">Provision New User</h2>
        <form onSubmit={handleCreateUser} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase">Username *</label>
              <input
                type="text"
                required
                className="w-full border rounded-lg p-2 mt-1 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                value={newUser.username}
                onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase">First Name</label>
              <input
                type="text"
                className="w-full border rounded-lg p-2 mt-1 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                value={newUser.first_name}
                onChange={(e) => setNewUser({ ...newUser, first_name: e.target.value })}
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase">Last Name</label>
              <input
                type="text"
                className="w-full border rounded-lg p-2 mt-1 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                value={newUser.last_name}
                onChange={(e) => setNewUser({ ...newUser, last_name: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* PASSWORD WITH EYE TOGGLE */}
            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase">Password *</label>
              <div className="relative mt-1">
                <input
                  type={showCreatePassword ? 'text' : 'password'}
                  required
                  className="w-full border rounded-lg p-2 pr-10 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                  value={newUser.password}
                  onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                />
                <button
                  type="button"
                  onClick={() => setShowCreatePassword(!showCreatePassword)}
                  className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
                >
                  {showCreatePassword ? (
                    /* Eye Off Icon */
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858-5.908a10.133 10.133 0 013.98-.863c4.478 0 8.268 2.943 9.542 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  ) : (
                    /* Eye Open Icon */
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
              {/* PASSWORD REQUIREMENTS TRACKER */}
              {newUser.password && renderPasswordRequirements(newUser.password)}
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase">User Role</label>
              <select
                className="w-full border rounded-lg p-2 mt-1 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                value={newUser.role}
                onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
              >
                <option value="BRANCH_OFFICER">Branch Officer</option>
                <option value="HR_MANAGER">HR Manager</option>
                <option value="SUPER_ADMIN">Executive Admin</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-500 uppercase">Assigned Branch</label>
              <select
                className="w-full border rounded-lg p-2 mt-1 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                value={newUser.branch}
                onChange={(e) => setNewUser({ ...newUser, branch: e.target.value })}
              >
                <option value="">-- Select Branch --</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name || b.branch_name}</option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-sm transition"
          >
            Create Account
          </button>
        </form>
      </div>

      {/* USER ACCOUNTS DIRECTORY TABLE */}
      <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-800">User Accounts Directory</h2>
            <p className="mt-1 text-xs text-gray-500">{visibleUsers.length} account{visibleUsers.length === 1 ? '' : 's'} shown</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative">
              <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
              <input aria-label="Search users" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Search users..." className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-emerald-500 sm:w-52" />
            </label>
            <select aria-label="Filter by role" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-emerald-500">
              <option value="">All roles</option>
              {roleOptions.map((role) => <option key={role.value} value={role.value}>{role.label}</option>)}
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 border-b text-gray-500 font-medium">
              <tr>
                <th className="p-3">Username</th>
                <th className="p-3">Full Name</th>
                <th className="p-3">Role</th>
                <th className="p-3">Branch</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {visibleUsers.map((u) => (
                <tr key={u.id} className="hover:bg-gray-50">
                  <td className="p-3 font-semibold text-slate-800">{u.username}</td>
                  <td className="p-3 text-gray-600">{u.first_name} {u.last_name}</td>
                  <td className="p-3">
                    <span className="px-2 py-0.5 bg-slate-100 border text-slate-700 rounded text-xs font-semibold">
                      {roleOptions.find((role) => role.value === u.role)?.label || u.role}
                    </span>
                  </td>
                  <td className="p-3 text-gray-600">{u.branch_name || 'Global'}</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 text-xs font-semibold rounded ${
                      u.is_active !== false ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}>
                      {u.is_active !== false ? 'Active' : 'Inactive'}
                    </span>
                  </td>

                  <td className="p-3 text-right space-x-2">
                    <button
                      onClick={() => setEditingUser(u)}
                      className="px-3 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border rounded transition"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => setPasswordUser(u)}
                      className="px-3 py-1 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded transition"
                    >
                      Reset Password
                    </button>
                    <button
                      onClick={() => handleDeleteUser(u)}
                      className="px-3 py-1 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded transition"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {!visibleUsers.length && <tr><td colSpan="6" className="p-8 text-center text-sm text-slate-500">No accounts match your search and filters.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
          </>
        )}

        {activeSection === 'branches' && (
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(320px,0.8fr)]">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <div><h2 className="font-bold text-slate-900">Branch directory</h2><p className="mt-1 text-sm text-slate-500">{branches.length} locations</p></div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">Live data</span>
              </div>
              <div className="max-h-[70vh] space-y-2 overflow-y-auto overscroll-contain pr-2">
                {branches.map((branch) => (
                  <article key={branch.id} className="group rounded-xl border border-slate-100 bg-white transition-colors hover:border-emerald-200 hover:bg-emerald-50/30 focus-within:border-emerald-200">
                    <div className="flex min-h-12 items-center gap-3 px-4 py-2">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><Building2 size={16} /></span>
                      <h3 className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-900">{branch.name}</h3>
                      <div className="flex gap-2 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                        <button type="button" onClick={() => { setEditingBranch(branch); setBranchForm({ name: branch.name, code: branch.code, location: branch.location || '' }); }} className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50" aria-label={`Edit ${branch.name}`}><Pencil size={15} /></button>
                        <button type="button" onClick={() => handleDeleteBranch(branch)} className="rounded-lg border border-rose-100 bg-white p-2 text-rose-600 hover:bg-rose-50" aria-label={`Delete ${branch.name}`}><Trash2 size={15} /></button>
                      </div>
                    </div>
                    <div className="grid grid-rows-[0fr] opacity-0 transition-all duration-200 group-hover:grid-rows-[1fr] group-hover:opacity-100 group-focus-within:grid-rows-[1fr] group-focus-within:opacity-100">
                      <div className="overflow-hidden">
                        <p className="border-t border-slate-100 px-4 py-2 pl-[3.75rem] text-xs text-slate-500">
                          {branch.code} · {branch.location || 'Location not set'} · {users.filter((user) => String(user.branch) === String(branch.id)).length} assigned staff
                        </p>
                      </div>
                    </div>
                  </article>
                ))}
                {!branches.length && <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500">No branches have been added yet.</p>}
              </div>
            </div>
            <div className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-bold text-slate-900">{editingBranch ? 'Edit branch' : 'Add a branch'}</h2>
              <p className="mt-1 text-sm text-slate-500">Branch details are saved to the shared organization directory.</p>
              <form onSubmit={handleSaveBranch} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="branch-name" className="text-xs font-semibold uppercase tracking-wide text-slate-500">Branch name *</label>
                  <input id="branch-name" required maxLength={100} value={branchForm.name} onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 p-2.5 text-sm outline-none focus:border-emerald-500" placeholder="e.g. Bole Branch" />
                </div>
                <div>
                  <label htmlFor="branch-code" className="text-xs font-semibold uppercase tracking-wide text-slate-500">Branch code *</label>
                  <input id="branch-code" required maxLength={20} value={branchForm.code} onChange={(e) => setBranchForm({ ...branchForm, code: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 p-2.5 text-sm outline-none focus:border-emerald-500" placeholder="e.g. BOL-01" />
                </div>
                <div>
                  <label htmlFor="branch-location" className="text-xs font-semibold uppercase tracking-wide text-slate-500">Location</label>
                  <input id="branch-location" maxLength={100} value={branchForm.location} onChange={(e) => setBranchForm({ ...branchForm, location: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 p-2.5 text-sm outline-none focus:border-emerald-500" placeholder="City or area" />
                </div>
                <div className="flex gap-2 pt-1">
                  <button disabled={savingBranch} type="submit" className="flex-1 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60">{savingBranch ? 'Saving...' : editingBranch ? 'Save changes' : 'Add branch'}</button>
                  {editingBranch && <button type="button" onClick={() => { setEditingBranch(null); setBranchForm({ name: '', code: '', location: '' }); }} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>}
                </div>
              </form>
            </div>
          </div>
        )}

        {activeSection === 'roles' && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-bold text-slate-900">Available access roles</h2>
              <p className="mt-1 text-sm text-slate-500">Assign a role from the user account editor. Role permissions are enforced by the API.</p>
            </div>
            <div className="grid gap-4 lg:grid-cols-3">
              {roleOptions.map((role) => {
                const assignedUsers = users.filter((user) => user.role === role.value);
                return (
                  <article key={role.value} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-700"><ShieldCheck size={20} /></div>
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">{assignedUsers.length} assigned</span>
                    </div>
                    <h3 className="mt-4 font-bold text-slate-900">{role.label}</h3>
                    <p className="mt-1 min-h-10 text-sm leading-5 text-slate-500">{role.description}</p>
                    <button type="button" onClick={() => { setRoleFilter(role.value); setActiveSection('users'); }} className="mt-4 text-sm font-semibold text-emerald-700 hover:text-emerald-800">View assigned users <ArrowRight size={15} className="ml-1 inline" /></button>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {activeSection === 'logs' && (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-2 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-bold text-slate-900">System activity</h2>
                <p className="mt-1 text-sm text-slate-500">Sign-ins and API views, edits, creates, and deletes.</p>
              </div>
              <span className="text-sm text-slate-500">{auditLogs.length} events</span>
            </div>
            {auditLogsError && <p role="alert" className="m-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{auditLogsError}</p>}
            {auditLogsLoading ? (
              <p className="p-8 text-center text-sm text-slate-500">Loading activity logs...</p>
            ) : auditLogs.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-4 py-3">When</th>
                      <th className="px-4 py-3">User</th>
                      <th className="px-4 py-3">Action</th>
                      <th className="px-4 py-3">Request</th>
                      <th className="px-4 py-3">IP address</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {auditLogs.map((log) => (
                      <tr key={log.id} className="text-slate-700">
                        <td className="whitespace-nowrap px-4 py-3">{new Date(log.timestamp).toLocaleString()}</td>
                        <td className="px-4 py-3 font-medium">{log.username || 'Unknown user'}</td>
                        <td className="px-4 py-3">
                          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">{log.action}</span>
                        </td>
                        <td className="max-w-[360px] truncate px-4 py-3 font-mono text-xs" title={`${log.method} ${log.path}`}>
                          {log.method} {log.path}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">{log.ip_address || 'Unknown'}</td>
                        <td className="px-4 py-3">{log.status_code ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : !auditLogsError ? (
              <p className="p-8 text-center text-sm text-slate-500">No activity has been recorded yet.</p>
            ) : null}
          </div>
        )}

      {/* MODAL 1: EDIT USER DETAILS */}
      {editingUser && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white p-6 rounded-xl max-w-md w-full space-y-4 shadow-lg">
            <h3 className="text-lg font-bold text-slate-800">Edit User: {editingUser.username}</h3>
            <form onSubmit={handleUpdateUser} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-gray-500">First Name</label>
                <input
                  type="text"
                  className="w-full border rounded p-2 mt-1 text-sm"
                  value={editingUser.first_name || ''}
                  onChange={(e) => setEditingUser({ ...editingUser, first_name: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500">Last Name</label>
                <input
                  type="text"
                  className="w-full border rounded p-2 mt-1 text-sm"
                  value={editingUser.last_name || ''}
                  onChange={(e) => setEditingUser({ ...editingUser, last_name: e.target.value })}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500">Role</label>
                <select
                  className="w-full border rounded p-2 mt-1 text-sm"
                  value={editingUser.role || 'BRANCH_OFFICER'}
                  onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value })}
                >
                  {roleOptions.map((role) => <option key={role.value} value={role.value}>{role.label}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500">Assigned Branch</label>
                <select
                  className="w-full border rounded p-2 mt-1 text-sm"
                  value={editingUser.branch || ''}
                  onChange={(e) => setEditingUser({ ...editingUser, branch: e.target.value })}
                >
                  <option value="">Global / no branch</option>
                  {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
                </select>
              </div>
              <div className="flex items-center space-x-2 pt-2">
                <input
                  type="checkbox"
                  id="activeStatus"
                  checked={editingUser.is_active !== false}
                  onChange={(e) => setEditingUser({ ...editingUser, is_active: e.target.checked })}
                />
                <label htmlFor="activeStatus" className="text-sm text-slate-700 font-medium">Account Active</label>
              </div>
              <div className="flex justify-end space-x-2 pt-4">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 border rounded text-xs font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: RESET PASSWORD */}
      {passwordUser && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white p-6 rounded-xl max-w-sm w-full space-y-4 shadow-lg">
            <h3 className="text-lg font-bold text-slate-800">Reset Password</h3>
            <p className="text-xs text-gray-500">Enter a new password for <strong>{passwordUser.username}</strong>.</p>
            <form onSubmit={handleResetPassword} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-gray-500">New Password</label>
                <div className="relative mt-1">
                  <input
                    type={showResetPassword ? 'text' : 'password'}
                    required
                    className="w-full border rounded p-2 pr-10 text-sm focus:ring-2 focus:ring-amber-500 outline-none"
                    placeholder="Enter new password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPassword(!showResetPassword)}
                    className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
                  >
                    {showResetPassword ? (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858-5.908a10.133 10.133 0 013.98-.863c4.478 0 8.268 2.943 9.542 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                      </svg>
                    ) : (
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    )}
                  </button>
                </div>
                {/* PASSWORD REQUIREMENTS TRACKER FOR RESET MODAL */}
                {newPassword && renderPasswordRequirements(newPassword)}
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <button
                  type="button"
                  onClick={() => setPasswordUser(null)}
                  className="px-4 py-2 border rounded text-xs font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded text-xs font-semibold"
                >
                  Update Password
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </section>
    </div>
  );
}