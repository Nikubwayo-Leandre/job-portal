import { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import toast from 'react-hot-toast';

export default function JobDetail() {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  
  const [job, setJob] = useState(null);
  const [msg, setMsg] = useState('');
  const [isError, setIsError] = useState(false);
  const [applicants, setApplicants] = useState([]);
  
  // NEW: State for filtering applicants
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    axios.get('/api/jobs').then(res => {
      setJob(res.data.find(j => j._id === id));
    });
  }, [id]);

  useEffect(() => {
    if (user?.role === 'employer' && id) {
      axios.get(`/api/applications/job/${id}`)
        .then(res => setApplicants(res.data))
        .catch(err => console.log(err));
    }
  }, [id, user]);

  const handleApply = async (e) => {
    e.preventDefault();
    try {
      await axios.post('/api/applications/apply', { jobId: id });
      setMsg('Application submitted successfully! 🎉');
      setIsError(false);
      toast.success('Application submitted!');
    } catch (err) {
      setMsg(err.response?.data?.error || 'Failed to apply.');
      setIsError(true);
      toast.error(err.response?.data?.error || 'Failed to apply.');
    }
  };

  const updateStatus = async (appId, newStatus, interviewDate = null) => {
    try {
      await axios.patch(`/api/applications/${appId}/status`, { 
        status: newStatus,
        interviewDate: interviewDate 
      });
      setApplicants(applicants.map(a => a._id === appId ? { ...a, status: newStatus, interviewDate } : a));
      toast.success('Status updated and email sent!');
    } catch (err) {
      toast.error("Failed to update status");
    }
  };

  // NEW: Function to copy job link to clipboard
  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success('Job link copied to clipboard! 📋');
  };

  if (!job) return <div className="min-h-screen bg-slate-50"><Navbar /><div className="p-20 text-center">Loading...</div></div>;

  // NEW: Filter logic for applicants
  const filteredApplicants = applicants.filter(app => 
    statusFilter === 'All' ? true : app.status === statusFilter
  );

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      <Navbar />
      <div className="flex-grow max-w-4xl mx-auto px-4 sm:px-6 mt-8 mb-20 w-full">
        <button onClick={() => navigate(-1)} className="text-sm font-medium text-gray-500 hover:text-indigo-600 mb-6 flex items-center gap-1">
          ← Back to Jobs
        </button>
        
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
          
          {/* HEADER SECTION */}
          <div className="p-8 border-b border-gray-100 bg-gray-50/50 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-4xl font-extrabold text-gray-900 mb-1">{job.title}</h1>
              <p className="text-lg font-semibold text-indigo-600 mb-4">{job.company}</p>
              <p className="text-sm text-gray-600 flex items-center gap-1">
                <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                Deadline: {new Date(job.deadline).toLocaleDateString()}
              </p>
            </div>
            
            {/* SHARE JOB BUTTON */}
            <button 
              onClick={handleShare}
              className="flex items-center gap-2 bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-xl font-semibold text-sm hover:bg-gray-50 hover:text-indigo-600 transition-colors shadow-sm"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"></path></svg>
              Share Job
            </button>
          </div>

          <div className="p-8">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Job Description</h2>
            <div className="text-gray-700 whitespace-pre-wrap leading-relaxed mb-10">{job.description}</div>

            {/* APPLICANT VIEW */}
            {user?.role === 'applicant' && (
              <div className="bg-indigo-50/50 border border-indigo-100 rounded-2xl p-6 sm:p-8">
                <h3 className="text-xl font-bold text-gray-900 mb-2">Ready to apply?</h3>
                <p className="text-gray-600 text-sm mb-6">Your saved profile CV will be automatically submitted to this employer.</p>
                <form onSubmit={handleApply}>
                  <button type="submit" className="w-full bg-indigo-600 text-white py-3.5 rounded-xl font-bold text-lg hover:bg-indigo-700">Apply Now</button>
                </form>
                {msg && <div className={`mt-4 p-4 rounded-lg text-sm font-medium ${isError ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>{msg}</div>}
              </div>
            )}

            {/* EMPLOYER VIEW */}
            {user?.role === 'employer' && (
              <div className="mt-10 border-t border-gray-100 pt-8">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                  <h3 className="text-2xl font-bold text-gray-900">Applicants ({filteredApplicants.length})</h3>
                  
                  {/* FILTER DROPDOWN */}
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-gray-500">Filter by:</span>
                    <select 
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      className="p-2 border border-gray-300 rounded-lg text-sm font-bold text-gray-700 bg-white outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer shadow-sm"
                    >
                      <option value="All">All Applicants</option>
                      <option value="Pending">Pending</option>
                      <option value="Reviewed">Reviewed</option>
                      <option value="Shortlisted">Shortlisted</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </div>
                </div>
                
                {filteredApplicants.length === 0 ? (
                  <div className="text-center py-10 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                    <p className="text-gray-500 font-medium">No applicants found for this filter.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredApplicants.map(app => (
                      <div key={app._id} className="flex flex-col md:flex-row justify-between items-start md:items-center bg-white border border-gray-200 p-5 rounded-xl shadow-sm gap-4 hover:border-indigo-200 transition-colors">
                        <div>
                          <p className="font-bold text-gray-900">{app.applicant?.name}</p>
                          <p className="text-sm text-gray-500">{app.applicant?.email}</p>
                        </div>
                        
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 w-full md:w-auto">
                          <select 
                            value={app.status} 
                            onChange={(e) => {
                              const newStatus = e.target.value;
                              if (newStatus === 'Shortlisted') {
                                const dateStr = window.prompt("Enter interview date and time (e.g. 2026-11-25T10:00):");
                                if (dateStr) updateStatus(app._id, newStatus, dateStr);
                                else updateStatus(app._id, newStatus);
                              } else {
                                updateStatus(app._id, newStatus);
                              }
                            }}
                            className={`p-2.5 rounded-lg text-sm font-bold border outline-none cursor-pointer ${
                              app.status === 'Shortlisted' ? 'bg-green-50 text-green-700 border-green-200' : 
                              app.status === 'Rejected' ? 'bg-red-50 text-red-700 border-red-200' : 
                              app.status === 'Reviewed' ? 'bg-blue-50 text-blue-700 border-blue-200' : 
                              'bg-gray-50 text-gray-700 border-gray-200'
                            }`}
                          >
                            <option value="Pending">Pending</option>
                            <option value="Reviewed">Reviewed</option>
                            <option value="Shortlisted">Shortlisted</option>
                            <option value="Rejected">Rejected</option>
                          </select>

                          {app.interviewDate && (
                            <span className="text-xs font-bold text-green-700 bg-green-50 px-3 py-1 rounded-md border border-green-200">
                              Interview: {new Date(app.interviewDate).toLocaleDateString()}
                            </span>
                          )}

                          <a href={app.cvUrl} target="_blank" rel="noreferrer" className="bg-indigo-600 text-white px-4 py-2.5 rounded-lg font-semibold text-sm hover:bg-indigo-700 text-center">View CV</a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}