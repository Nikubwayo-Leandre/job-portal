import { useState, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import toast from 'react-hot-toast';

export default function PostJob() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ title: '', company: '', category: 'Technology', description: '', deadline: '' });
  const [error, setError] = useState('');

  if (user?.role !== 'employer') {
    return <div className="min-h-screen bg-slate-50"><Navbar /><div className="p-20 text-center text-red-600 font-bold text-xl">Access Denied. Employers only.</div></div>;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post('/api/jobs', formData);
      toast.success('Job posted successfully! 🎉');
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create job');
      toast.error('Failed to post job');
    }
  };

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      <Navbar />
      <div className="flex-grow max-w-3xl mx-auto px-4 sm:px-6 py-10 w-full mb-12">
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8 sm:p-10">
          
          <div className="mb-8 border-b border-gray-100 pb-6">
            <h1 className="text-3xl font-extrabold text-gray-900">Post a New Job</h1>
            <p className="text-gray-500 mt-2">Fill out the details below to find the perfect candidate.</p>
          </div>
          
          {error && <div className="bg-red-50 text-red-600 p-4 rounded-xl mb-6 font-medium border border-red-100">{error}</div>}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Job Title</label>
                <input type="text" required className="w-full border border-gray-300 p-3.5 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all" 
                  placeholder="e.g. Senior Frontend Developer"
                  onChange={e => setFormData({...formData, title: e.target.value})} />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Company Name</label>
                <input type="text" required className="w-full border border-gray-300 p-3.5 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all" 
                  placeholder="e.g. Google, Meta, or your startup"
                  onChange={e => setFormData({...formData, company: e.target.value})} />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Category</label>
              <select required className="w-full border border-gray-300 p-3.5 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none bg-white" 
                onChange={e => setFormData({...formData, category: e.target.value})}>
                <option value="Technology">Technology</option>
                <option value="Design">Design</option>
                <option value="Marketing">Marketing</option>
                <option value="Finance">Finance</option>
                <option value="Customer Service">Customer Service</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Application Deadline</label>
              <input type="date" required className="w-full border border-gray-300 p-3.5 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all" 
                onChange={e => setFormData({...formData, deadline: e.target.value})} />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Job Description</label>
              <textarea required rows="6" className="w-full border border-gray-300 p-3.5 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all" 
                placeholder="Describe the responsibilities, requirements, and benefits..."
                onChange={e => setFormData({...formData, description: e.target.value})}></textarea>
            </div>

            <div className="pt-4 flex gap-4">
              <Link to="/dashboard" className="flex-1 text-center bg-gray-100 text-gray-700 py-3.5 rounded-xl font-bold hover:bg-gray-200 transition-colors">
                Cancel
              </Link>
              <button type="submit" className="flex-[2] bg-indigo-600 text-white py-3.5 rounded-xl font-bold hover:bg-indigo-700 shadow-md hover:shadow-lg transition-all">
                Publish Job Post
              </button>
            </div>
          </form>
        </div>
      </div>
      <Footer />
    </div>
  );
}