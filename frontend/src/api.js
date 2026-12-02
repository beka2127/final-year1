import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/';

export const API = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token') || localStorage.getItem('access');
  
  // Safely check if a valid token exists before appending header
  if (token && token !== 'undefined' && token !== 'null') {
    config.headers.Authorization = `Bearer ${token}`;
  } else {
    delete config.headers.Authorization;
  }
  return config;
});

export const loginUser = (credentials) => API.post('token/', credentials);
export const fetchUsers = () => API.get('users/');
export const fetchAuditLogs = () => API.get('audit-logs/');
export const createUser = (userData) => API.post('users/', userData);
export const fetchBranches = () => API.get('branches/');
export const fetchLoanExposures = () => API.get('loan-exposures/');
export const createLoanExposure = (loanData) => API.post('loan-exposures/', loanData);
export const updateLoanExposure = (loanId, loanData) => API.patch(`loan-exposures/${loanId}/`, loanData);
export const deleteLoanExposure = (loanId) => API.delete(`loan-exposures/${loanId}/`);
export const fetchBranchReminders = () => API.get('branch-reminders/');
export const createBranchReminder = (reminderData) => API.post('branch-reminders/', reminderData);
export const updateBranchReminder = (reminderId, reminderData) =>
  API.patch(`branch-reminders/${reminderId}/`, reminderData);
export const deleteBranchReminder = (reminderId) =>
  API.delete(`branch-reminders/${reminderId}/`);
export const createBranch = (branchData) => API.post('branches/', branchData);
export const updateBranch = (branchId, branchData) => API.put(`branches/${branchId}/`, branchData);
export const deleteBranch = (branchId) => API.delete(`branches/${branchId}/`);
export const fetchMetrics = () => API.get('metrics/');
export const fetchExecutiveSummary = () => API.get('metrics/executive_summary/');
export const fetchSuggestions = () => API.get('suggestions/');
export const submitDailyMetric = (data) => API.post('metrics/', data);
export const updateUser = (userId, userData) => API.put(`users/${userId}/`, userData);
export const deleteUser = (userId) => API.delete(`users/${userId}/`);
export const resetUserPassword = (userId, newPassword) => 
  API.post(`users/${userId}/reset-password/`, { new_password: newPassword });

export const uploadExcelMetrics = (formData) => 
  API.post('metrics/upload-excel/', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });

export const askAICopilot = (prompt, dashboardData = []) => 
  API.post('ai/ask/', { prompt, dashboardData });
export default API;