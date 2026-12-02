import React, { useState } from 'react';
import { loginUser } from '../api';

export default function Login({ setToken, setUserRole }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');

    try {
      const res = await loginUser({ username, password });
      const accessToken = res.data.access;
      
      localStorage.setItem('access_token', accessToken);
      localStorage.setItem('last_activity_at', String(Date.now()));
      setToken(accessToken);

      // Simple JWT payload decoding to extract role
      const payload = JSON.parse(atob(accessToken.split('.')[1]));
      const role = payload.role || 'BRANCH_OFFICER'; 
      localStorage.setItem('user_role', role);
      setUserRole(role);
    } catch (err) {
      setError('Invalid username or password.');
    }
  };

  return (
    <div className="max-w-md mx-auto mt-16 bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
      <h2 className="text-2xl font-bold text-slate-800 text-center mb-6">Sign In to Akufada BI</h2>
      {error && <div className="p-3 mb-4 text-sm bg-rose-50 text-rose-600 rounded-lg">{error}</div>}
      
      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">Username</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full mt-1 p-2.5 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full mt-1 p-2.5 border rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
            required
          />
        </div>

        <button
          type="submit"
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 rounded-lg transition"
        >
          Login
        </button>
      </form>
    </div>
  );
}