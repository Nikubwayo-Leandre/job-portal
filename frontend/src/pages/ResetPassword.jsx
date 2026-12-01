import { useState } from 'react';
import axios from 'axios';
import { useParams, useNavigate, Link } from 'react-router-dom';

export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      return setError('Passwords do not match.');
    }
    try {
      const res = await axios.put(`/api/auth/reset-password/${token}`, { password });
      setMessage(res.data.message);
      setError('');
      setTimeout(() => navigate('/login'), 3000);
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid or expired token.');
      setMessage('');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="max-w-md w-full bg-white p-8 rounded-3xl shadow-xl border border-gray-100">
        <h2 className="text-2xl font-extrabold text-gray-900 mb-2">Set New Password</h2>
        <p className="text-gray-500 text-sm mb-6">Must be at least 6 characters long.</p>
        
        {message && <div className="bg-green-50 text-green-700 p-3 rounded-lg mb-4 text-sm font-medium">{message}</div>}
        {error && <div className="bg-red-50 text-red-700 p-3 rounded-lg mb-4 text-sm font-medium">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">New Password</label>
            <input type="password" required minLength="6" className="w-full border border-gray-300 p-3.5 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" 
              onChange={e => setPassword(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">Confirm Password</label>
            <input type="password" required minLength="6" className="w-full border border-gray-300 p-3.5 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" 
              onChange={e => setConfirmPassword(e.target.value)} />
          </div>
          <button type="submit" className="w-full bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition-all">Reset Password</button>
        </form>
        <p className="text-center text-sm text-gray-600 mt-4">
          <Link to="/login" className="text-indigo-600 font-bold">Back to login</Link>
        </p>
      </div>
    </div>
  );
}