import { useEffect, useState, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import toast from 'react-hot-toast';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

export default function JobBoard() {
  const { user } = useContext(AuthContext);
  const [jobs, setJobs] = useState([]);
  const [myApplications, setMyApplications] = useState([]);
  const [savedJobs, setSavedJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [viewTab, setViewTab] = useState('all'); // 'all' or 'saved'
  const [applicationFilter, setApplicationFilter] = useState('all'); // 'all', 'applied', 'not-applied'

  useEffect(() => {
    const fetchData = async () => {
      try {
        const jobsRes = await axios.get('/api/jobs');
        setJobs(jobsRes.data);

        if (user?.role === 'applicant') {
          const appsRes = await axios.get('/api/applications/my-applications');
          setMyApplications(appsRes.data);
          
          const profileRes = await axios.get('/api/users/profile');
          setSavedJobs(profileRes.data.savedJobs || []);
        }
      } catch (err) {
        toast.error("Failed to load data.");
      } finally {
        setLoading(false);
      }
    };
    
    if (user) fetchData();
  }, [user]);

  const toggleSaveJob = async (jobId) => {
    try {
      const res = await axios.post(`/api/users/save-job/${jobId}`);
      setSavedJobs(res.data.savedJobs);
      toast.success(res.data.message);
    } catch (err) {
      toast.error("Failed to save job.");
    }
  };

  const handleWithdraw = async (appId) => {
    if (window.confirm("Are you sure you want to withdraw this application?")) {
      try {
        await axios.delete(`/api/applications/${appId}`);
        setMyApplications(myApplications.filter(app => app._id !== appId));
        toast.success("Application withdrawn successfully");
      } catch (err) {
        toast.error("Failed to withdraw application.");
      }
    }
  };

  const handleDeleteJob = async (jobId) => {
    if(window.confirm('Are you sure you want to delete this job?')) {
      try {
        await axios.delete(`/api/jobs/${jobId}`);
        setJobs(jobs.filter(j => j._id !== jobId));
        toast.success("Job deleted successfully");
      } catch (err) {
        toast.error("Failed to delete job");
      }
    }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-slate-50"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div></div>;

  const myPostedJobs = jobs.filter(job => job.employer?._id === user?._id);
  const totalApplicants = myPostedJobs.reduce((sum, job) => sum + job.applicantCount, 0);
  
  // Get an array of Job IDs that the applicant has already applied to
  const appliedJobIds = myApplications.map(app => app.job?._id).filter(Boolean);

  const filteredJobs = jobs.filter(job => {
    const matchesSearch = job.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          job.company?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === 'All' || job.category === categoryFilter;
    const matchesTab = viewTab === 'all' || (viewTab === 'saved' && savedJobs.includes(job._id));
    
    // Application Filter Logic
    const isApplied = appliedJobIds.includes(job._id);
    let matchesApplicationStatus = true;
    if (applicationFilter === 'applied') matchesApplicationStatus = isApplied;
    if (applicationFilter === 'not-applied') matchesApplicationStatus = !isApplied;

    return matchesSearch && matchesCategory && matchesTab && matchesApplicationStatus;
  });

  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      <Navbar />

      <main className="flex-grow max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
        
        {/* EMPLOYER DASHBOARD */}
        {user?.role === 'employer' && (
          <div>
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <div>
                <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Employer Dashboard</h1>
                <p className="text-gray-500 mt-1">Manage your vacancies and review candidates.</p>
              </div>
              <Link to="/post-job" className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-bold shadow-md hover:bg-indigo-700 transition-all flex items-center gap-2">
                <span className="text-xl">+</span> Post New Vacancy
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-8">
              <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-gray-500 mb-1">Active Jobs</p>
                  <h3 className="text-3xl font-extrabold text-gray-900">{myPostedJobs.length}</h3>
                </div>
                <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center text-2xl">💼</div>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-gray-500 mb-1">Total Applicants</p>
                  <h3 className="text-3xl font-extrabold text-gray-900">{totalApplicants}</h3>
                </div>
                <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center text-2xl">👥</div>
              </div>
            </div>

            {myPostedJobs.length > 0 && (
              <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm mb-8">
                <h3 className="text-lg font-bold text-gray-800 mb-6">Applicants per Job</h3>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={myPostedJobs}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                      <XAxis dataKey="title" tick={{fill: '#6B7280', fontSize: 12}} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{fill: '#6B7280', fontSize: 12}} axisLine={false} tickLine={false} />
                      <Tooltip cursor={{fill: '#F3F4F6'}} />
                      <Bar dataKey="applicantCount" fill="#4F46E5" radius={[6, 6, 0, 0]} barSize={40} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            <div className="grid gap-6 md:grid-cols-2">
              {myPostedJobs.map(job => (
                <div key={job._id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col h-full">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="text-xl font-bold text-gray-900">{job.title}</h3>
                      <p className="text-sm text-gray-600 font-medium">{job.company}</p>
                    </div>
                    <span className="px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700">{job.applicantCount} Applicants</span>
                  </div>
                  <div className="flex gap-3 mt-auto pt-4">
                    <Link to={`/job/${job._id}`} className="flex-1 text-center bg-indigo-50 text-indigo-700 px-4 py-3 rounded-xl font-bold text-sm hover:bg-indigo-100">View Applicants</Link>
                    <button onClick={() => handleDeleteJob(job._id)} className="bg-red-50 text-red-600 px-4 py-3 rounded-xl font-bold text-sm hover:bg-red-100">Delete</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* APPLICANT DASHBOARD */}
        {user?.role === 'applicant' && (
          <div>
            <div className="mb-10">
              <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Find Your Next Role</h1>
              <p className="text-gray-500 mt-1">Explore open positions and track your applications.</p>
            </div>

            {myApplications.length > 0 && (
              <div className="mb-12">
                <h2 className="text-xl font-bold text-gray-800 mb-4">My Submitted Applications</h2>
                <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
                  <ul className="divide-y divide-gray-100">
                    {myApplications.map(app => (
                      <li key={app._id} className="p-5 flex justify-between items-center hover:bg-gray-50">
                        <div>
                          <p className="font-bold text-gray-900 text-lg">{app.job?.title}</p>
                          <p className="text-sm text-gray-500">{app.job?.company}</p>
                          {app.interviewDate && (
                            <p className="text-sm font-bold text-green-600 mt-2 flex items-center gap-1">
                              📅 Interview: {new Date(app.interviewDate).toLocaleString()}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`px-4 py-1.5 rounded-full text-xs font-bold border ${
                            app.status === 'Shortlisted' ? 'bg-green-50 text-green-700 border-green-100' : 
                            app.status === 'Rejected' ? 'bg-red-50 text-red-700 border-red-100' : 
                            'bg-gray-50 text-gray-700 border-gray-100'
                          }`}>{app.status}</span>
                          <button onClick={() => handleWithdraw(app._id)} className="text-sm text-red-500 font-semibold underline">Withdraw</button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* TABS FOR ALL / SAVED JOBS */}
            <div className="flex gap-6 mb-6 border-b border-gray-200">
              <button 
                onClick={() => setViewTab('all')} 
                className={`pb-3 font-bold text-lg transition-colors ${viewTab === 'all' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-gray-400 hover:text-gray-600'}`}
              >
                All Vacancies
              </button>
              <button 
                onClick={() => setViewTab('saved')} 
                className={`pb-3 font-bold text-lg transition-colors flex items-center gap-2 ${viewTab === 'saved' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-gray-400 hover:text-gray-600'}`}
              >
                Saved Jobs <span className="bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full text-xs">{savedJobs.length}</span>
              </button>
            </div>

            {/* SEARCH & FILTERS */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <input 
                type="text" 
                placeholder="Search jobs..." 
                className="w-full p-3.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-indigo-500 bg-white"
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              
              <select 
                className="p-3.5 rounded-xl border border-gray-200 bg-white font-semibold text-gray-600"
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="All">All Categories</option>
                <option value="Technology">Technology</option>
                <option value="Design">Design</option>
                <option value="Marketing">Marketing</option>
                <option value="Finance">Finance</option>
                <option value="Customer Service">Customer Service</option>
              </select>

              {/* NEW: APPLICATION STATUS FILTER */}
              <select 
                className="p-3.5 rounded-xl border border-indigo-200 bg-indigo-50 font-bold text-indigo-700"
                onChange={(e) => setApplicationFilter(e.target.value)}
              >
                <option value="all">Show All Jobs</option>
                <option value="not-applied">Jobs I Haven't Applied To</option>
                <option value="applied">Jobs I've Applied To</option>
              </select>
            </div>

            {filteredJobs.length === 0 ? (
              <div className="text-center py-24 bg-white rounded-2xl border border-dashed border-gray-300">
                <span className="text-4xl mb-4 block">🔍</span>
                <h3 className="text-lg font-semibold text-gray-900">No jobs found</h3>
                <p className="text-gray-500 mt-1">Try adjusting your search or filters.</p>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredJobs.map(job => {
                  const isApplied = appliedJobIds.includes(job._id);
                  return (
                    <div key={job._id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col h-full relative group">
                      
                      {/* SAVE BUTTON */}
                      <button 
                        onClick={() => toggleSaveJob(job._id)}
                        className={`absolute top-4 right-4 p-2 rounded-full transition-colors ${savedJobs.includes(job._id) ? 'text-indigo-600 bg-indigo-50' : 'text-gray-400 hover:text-indigo-600 hover:bg-gray-100'}`}
                      >
                        <svg className="w-5 h-5" fill={savedJobs.includes(job._id) ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"></path></svg>
                      </button>

                      <div className="flex items-center gap-2 mb-1 pr-10">
                         <h3 className="text-xl font-bold text-gray-900 truncate">{job.title}</h3>
                         {/* APPLIED BADGE */}
                         {isApplied && (
                           <span className="bg-green-100 text-green-700 text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wide border border-green-200">
                             Applied
                           </span>
                         )}
                      </div>
                      
                      <p className="text-sm text-indigo-600 font-semibold mb-1">{job.company}</p>
                      <span className="text-xs font-bold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-md w-fit mb-3">{job.category || 'General'}</span>
                      
                      <p className="text-gray-600 text-sm mb-6 flex-grow line-clamp-3">{job.description}</p>
                      
                      <Link to={`/job/${job._id}`} className={`block w-full text-center px-4 py-2.5 rounded-xl font-bold text-sm mt-auto transition-colors ${isApplied ? 'bg-green-50 text-green-700 border border-green-200 hover:bg-green-100' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}>
                        {isApplied ? 'View Application Status' : 'View Details & Apply'}
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}