import { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import toast from 'react-hot-toast';

export default function Profile() {
  const { user } = useContext(AuthContext);
  
  const [phone, setPhone] = useState('');
  const [bio, setBio] = useState('');
  const [cv, setCv] = useState(null);
  const [existingCv, setExistingCv] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.role === 'applicant') {
      axios.get('/api/users/profile', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      }).then(res => {
        setPhone(res.data.phone || '');
        setBio(res.data.bio || '');
        setExistingCv(res.data.cvUrl || '');
        setLoading(false);
      }).catch(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('phone', phone);
    formData.append('bio', bio);
    if (cv) formData.append('cv', cv);

    try {
      const res = await axios.put('/api/users/profile', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setExistingCv(res.data.cvUrl);
      toast.success('Profile updated successfully! 🎉');
      setCv(null);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update profile.');
    }
  };

  if (user?.role !== 'applicant') {
    return <div className="min-h-screen bg-slate-50"><Navbar /><div className="p-20 text-center text-red-600 font-bold">Only applicants have profiles.</div></div>;
  }

  if (loading) return <div className="min-h-screen bg-slate-50"><Navbar /><div className="p-20 text-center">Loading...</div></div>;

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      <Navbar />
      <div className="flex-grow max-w-2xl mx-auto px-4 mt-10 mb-12 w-full">
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
          <h1 className="text-3xl font-extrabold text-gray-900 mb-2">My Profile</h1>
          <p className="text-gray-500 mb-8">Complete your profile once. When you apply for jobs, your saved CV will be sent automatically.</p>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Phone Number</label>
              <input type="text" value={phone} onChange={e => setPhone(e.target.value)}
                className="w-full border border-gray-300 p-3.5 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" 
                placeholder="e.g. +250 788 123 456" />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Professional Bio / Summary</label>
              <textarea rows="4" value={bio} onChange={e => setBio(e.target.value)}
                className="w-full border border-gray-300 p-3.5 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" 
                placeholder="Briefly describe your skills and experience..."></textarea>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">My Resume (CV)</label>
              {existingCv && (
                <div className="mb-3 p-3 bg-green-50 border border-green-200 rounded-xl flex items-center justify-between">
                  <span className="text-sm font-semibold text-green-700">✅ CV currently saved</span>
                  <a href={existingCv} target="_blank" rel="noreferrer" className="text-sm text-green-700 underline font-bold">View</a>
                </div>
              )}
              <div className="bg-white border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:bg-gray-50 transition-colors">
                <input type="file" accept=".pdf,.doc,.docx" onChange={e => setCv(e.target.files[0])}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2.5 file:px-6 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-700 cursor-pointer"/>
                {existingCv && <p className="text-xs text-gray-400 mt-3">Uploading a new file will replace your current CV.</p>}
              </div>
            </div>

            <button type="submit" className="w-full bg-indigo-600 text-white py-3.5 rounded-xl font-bold text-lg hover:bg-indigo-700 shadow-md transition-all">
              Save Profile
            </button>
          </form>
        </div>
      </div>
      <Footer />
    </div>
  );
}