import { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function Login() {
  const [isRegister, setIsRegister] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false); 
  const [isVerifyingLogin, setIsVerifyingLogin] = useState(false); 
  const [formData, setFormData] = useState({ name: '', email: '', password: '', role: 'applicant' });
  const [otp, setOtp] = useState('');
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [testEmailUrl, setTestEmailUrl] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setTestEmailUrl('');
    setLoading(true); 
    
    try {
      const url = isRegister ? '/api/auth/register' : '/api/auth/login';
      const res = await axios.post(url, formData);
      
      if (isRegister) {
        setIsVerifying(true);
        setMessage(res.data.message);
        if (res.data.testPreviewUrl) setTestEmailUrl(res.data.testPreviewUrl);
      } else {
        if (res.data.requireOtp) {
          setIsVerifyingLogin(true);
          setMessage(res.data.message);
          if (res.data.testPreviewUrl) setTestEmailUrl(res.data.testPreviewUrl);
          toast.success('OTP sent! Check your email.');
        } else {
          login(res.data.user, res.data.token);
          navigate('/dashboard');
        }
      }
    } catch (err) {
      if (err.code === 'ECONNABORTED' || err.message.includes('timeout')) {
        setError('The server is waking up. Please wait 30 seconds and try again.');
      } else {
        // CHANGE: Show the ACTUAL error from the backend
        const backendError = err.response?.data?.details || err.response?.data?.error || err.message || 'Something went wrong.';
        setError(`Error: ${backendError}`);
      }
    } finally {
      setLoading(false); 
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const res = await axios.post('/api/auth/verify-otp', { email: formData.email, otp });
      setMessage(res.data.message); setIsVerifying(false); setIsRegister(false);
      toast.success('Account verified! Please log in.');
    } catch (err) { setError(err.response?.data?.error || 'Invalid OTP.'); } finally { setLoading(false); }
  };

  const handleVerifyLoginOTP = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const res = await axios.post('/api/auth/verify-login-otp', { email: formData.email, otp });
      login(res.data.user, res.data.token); toast.success('Logged in successfully!'); navigate('/dashboard');
    } catch (err) { setError(err.response?.data?.error || 'Invalid OTP.'); } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex bg-white">
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-indigo-900 via-indigo-700 to-purple-800 p-12 flex-col justify-between relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0">
          <div className="absolute -top-20 -left-20 w-96 h-96 bg-white opacity-10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-10 right-10 w-72 h-72 bg-purple-500 opacity-20 rounded-full blur-3xl"></div>
        </div>
        <div className="relative z-10">
          <div className="flex items-center gap-3 text-white mb-12">
            <span className="text-3xl">💼</span>
            <span className="text-2xl font-bold tracking-wider">JobPortal</span>
          </div>
          <h1 className="text-4xl font-extrabold text-white leading-tight mb-6">
            Find your dream job.<br/>Hire the perfect talent.
          </h1>
          <p className="text-indigo-100 text-lg max-w-md">
            Join thousands of professionals and top employers connecting on our modern application portal.
          </p>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-8 sm:p-12">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center lg:text-left">
            <h2 className="text-3xl font-extrabold text-gray-900">
              {isVerifying ? 'Verify your Email' : (isVerifyingLogin ? 'Two-Factor Authentication' : (isRegister ? 'Create an account' : 'Welcome back'))}
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              {isVerifying || isVerifyingLogin ? 'Enter the 6-digit code sent to your email.' : (isRegister ? 'Start your journey with us today.' : 'Please enter your details to sign in.')}
            </p>
          </div>

          {error && <div className="bg-red-50 text-red-600 p-3 rounded-xl text-sm font-medium border border-red-100">{error}</div>}
          {message && <div className="bg-green-50 text-green-600 p-3 rounded-xl text-sm font-medium border border-green-100">{message}</div>}
          
          {testEmailUrl && (
            <div className="bg-blue-50 text-blue-700 p-4 rounded-xl text-sm font-medium border border-blue-200 mt-2">
              <p className="mb-2">Gmail is blocked on this server. We used a test email instead.</p>
              <a href={testEmailUrl} target="_blank" rel="noreferrer" className="bg-blue-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-blue-700 inline-block">
                Click Here to View Your OTP
              </a>
            </div>
          )}

          {isVerifying ? (
            <form className="mt-8 space-y-5" onSubmit={handleVerifyOTP}>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Verification Code</label>
                <input type="text" required maxLength="6" className="w-full border border-gray-300 p-3.5 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-center text-2xl tracking-widest font-bold" placeholder="123456" onChange={e => setOtp(e.target.value)} />
              </div>
              <button type="submit" disabled={loading} className="w-full bg-indigo-600 text-white py-3.5 rounded-xl font-bold text-lg hover:bg-indigo-700 shadow-lg transition-all disabled:opacity-70">
                {loading ? 'Verifying...' : 'Verify Account'}
              </button>
            </form>
          ) : isVerifyingLogin ? (
            <form className="mt-8 space-y-5" onSubmit={handleVerifyLoginOTP}>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Login Code</label>
                <input type="text" required maxLength="6" className="w-full border border-gray-300 p-3.5 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-center text-2xl tracking-widest font-bold" placeholder="123456" onChange={e => setOtp(e.target.value)} />
              </div>
              <button type="submit" disabled={loading} className="w-full bg-indigo-600 text-white py-3.5 rounded-xl font-bold text-lg hover:bg-indigo-700 shadow-lg transition-all disabled:opacity-70">
                {loading ? 'Verifying...' : 'Verify & Log In'}
              </button>
            </form>
          ) : (
            <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
              {isRegister && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Full Name</label>
                  <input type="text" required className="w-full border border-gray-300 p-3.5 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="John Doe" onChange={e => setFormData({...formData, name: e.target.value})} />
                </div>
              )}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Email address</label>
                <input type="email" required className="w-full border border-gray-300 p-3.5 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="you@example.com" onChange={e => setFormData({...formData, email: e.target.value})} />
              </div>
              <div>
                <div className="flex justify-between mb-2">
                  <label className="text-sm font-semibold text-gray-700">Password</label>
                  {!isRegister && <Link to="/forgot-password" className="text-sm font-semibold text-indigo-600 hover:text-indigo-800">Forgot password?</Link>}
                </div>
                <input type="password" required className="w-full border border-gray-300 p-3.5 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="••••••••" onChange={e => setFormData({...formData, password: e.target.value})} />
              </div>
              {isRegister && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">I am joining as a...</label>
                  <div className="flex gap-4">
                    <button type="button" onClick={() => setFormData({...formData, role: 'applicant'})} className={`flex-1 py-3 rounded-xl border text-sm font-bold transition-all ${formData.role === 'applicant' ? 'bg-indigo-600 text-white border-indigo-600 shadow-md' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'}`}>Applicant</button>
                    <button type="button" onClick={() => setFormData({...formData, role: 'employer'})} className={`flex-1 py-3 rounded-xl border text-sm font-bold transition-all ${formData.role === 'employer' ? 'bg-indigo-600 text-white border-indigo-600 shadow-md' : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'}`}>Employer</button>
                  </div>
                </div>
              )}
              <button type="submit" disabled={loading} className="w-full bg-indigo-600 text-white py-3.5 rounded-xl font-bold text-lg hover:bg-indigo-700 shadow-lg transition-all disabled:opacity-70 flex flex-col justify-center items-center gap-1">
                {loading ? (
                  <>
                    <div className="flex items-center gap-2">
                       <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                       <span>Signing In...</span>
                    </div>
                    <span className="text-xs font-normal opacity-80">Connecting to server...</span>
                  </>
                ) : (
                  isRegister ? 'Sign Up' : 'Sign In'
                )}
              </button>
            </form>
          )}
          
          <div className="text-center mt-6">
            <p className="text-sm text-gray-600">
              {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
              <button onClick={() => { setIsRegister(!isRegister); setIsVerifying(false); setIsVerifyingLogin(false); setError(''); setMessage(''); setTestEmailUrl(''); }} className="text-indigo-600 font-bold hover:text-indigo-800 ml-1">
                {isRegister ? 'Log in' : 'Sign up for free'}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}