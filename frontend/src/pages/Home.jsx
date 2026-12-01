import { Link } from 'react-router-dom';
import Footer from '../components/Footer';

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-white">
      {/* Navigation */}
      <nav className="flex justify-between items-center px-8 py-6 max-w-7xl mx-auto w-full">
        <div className="flex items-center gap-2">
          <span className="text-3xl">💼</span>
          <span className="text-2xl font-extrabold text-indigo-600 tracking-tight">JobPortal</span>
        </div>
        <div className="flex gap-4">
          <Link to="/login" className="px-5 py-2.5 text-gray-600 font-semibold hover:text-indigo-600 transition-colors">Log in</Link>
          <Link to="/login" className="px-5 py-2.5 bg-indigo-600 text-white rounded-lg font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all">Get Started</Link>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="flex-grow max-w-7xl mx-auto px-8 pt-20 pb-32 text-center w-full">
        <div className="inline-block px-4 py-1.5 bg-indigo-50 text-indigo-600 rounded-full font-semibold text-sm mb-6 border border-indigo-100">
          🚀 The #1 Portal for Vacancies & Applications
        </div>
        <h1 className="text-5xl md:text-7xl font-extrabold text-gray-900 tracking-tight leading-tight mb-8">
          Find your next <br className="hidden md:block"/> 
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">
            dream career.
          </span>
        </h1>
        <p className="text-xl text-gray-500 max-w-2xl mx-auto mb-10">
          Whether you are looking for top talent or your next big opportunity, JobPortal connects the best employers with the brightest applicants.
        </p>
        <div className="flex justify-center gap-4">
          <Link to="/login" className="px-8 py-4 bg-indigo-600 text-white rounded-xl font-bold text-lg hover:bg-indigo-700 shadow-xl shadow-indigo-200 transition-all transform hover:-translate-y-1">
            Browse Open Jobs
          </Link>
          <Link to="/login" className="px-8 py-4 bg-white text-indigo-600 border-2 border-indigo-100 rounded-xl font-bold text-lg hover:border-indigo-600 hover:bg-indigo-50 transition-all">
            Post a Vacancy
          </Link>
        </div>
      </main>

      {/* Features Section */}
      <section className="bg-gray-50 py-24 w-full">
        <div className="max-w-7xl mx-auto px-8">
          <div className="grid md:grid-cols-3 gap-8">
            
            {/* CARD 1 */}
            <Link to="/login" className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-xl hover:-translate-y-1 hover:border-indigo-200 transition-all duration-300 group cursor-pointer block">
              <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-xl flex items-center justify-center text-2xl mb-6 group-hover:scale-110 transition-transform">🏢</div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">For Employers</h3>
              <p className="text-gray-500 mb-4">Post vacancies, review applications, and download CVs securely from one dashboard.</p>
              <span className="text-indigo-600 font-semibold text-sm flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                Post a job now <span className="text-lg leading-none">&rarr;</span>
              </span>
            </Link>

            {/* CARD 2 */}
            <Link to="/login" className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-xl hover:-translate-y-1 hover:border-purple-200 transition-all duration-300 group cursor-pointer block">
              <div className="w-12 h-12 bg-purple-100 text-purple-600 rounded-xl flex items-center justify-center text-2xl mb-6 group-hover:scale-110 transition-transform">🎯</div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">For Applicants</h3>
              <p className="text-gray-500 mb-4">Find jobs that match your skills, upload your CV, and track your application status easily.</p>
              <span className="text-purple-600 font-semibold text-sm flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                Find a job now <span className="text-lg leading-none">&rarr;</span>
              </span>
            </Link>

            {/* CARD 3 */}
            <Link to="/login" className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 hover:shadow-xl hover:-translate-y-1 hover:border-green-200 transition-all duration-300 group cursor-pointer block">
              <div className="w-12 h-12 bg-green-100 text-green-600 rounded-xl flex items-center justify-center text-2xl mb-6 group-hover:scale-110 transition-transform">🔒</div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Secure & Fast</h3>
              <p className="text-gray-500 mb-4">Built with modern technology to ensure your data and files are always safe and accessible.</p>
              <span className="text-green-600 font-semibold text-sm flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                Join us today <span className="text-lg leading-none">&rarr;</span>
              </span>
            </Link>

          </div>
        </div>
      </section>
      
      <Footer />
    </div>
  );
}