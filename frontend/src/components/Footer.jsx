import React from 'react';

export default function Footer() {
  return (
    <footer className="bg-gray-900 text-white pt-16 pb-8 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 items-start text-center md:text-left">
          
          {/* Project Info */}
          <div className="flex flex-col items-center md:items-start">
            <div className="flex items-center gap-3 mb-4">
              <span className="text-4xl">💼</span>
              <h2 className="text-2xl font-extrabold tracking-wider text-indigo-400">JobPortal</h2>
            </div>
            <h3 className="text-xl font-bold text-white mb-2 leading-tight">
              Job Vacancy and <br/> Application Portal
            </h3>
            <p className="text-gray-400 text-sm max-w-xs mt-3">
              A secure, comprehensive platform designed to streamline the hiring process and job hunting experience for modern professionals.
            </p>
          </div>

          {/* Developer Info (Centered and Styled) */}
          <div className="flex flex-col items-center justify-center p-6 bg-gray-800 rounded-3xl shadow-2xl border border-gray-700">
            <img 
              src="https://ui-avatars.com/api/?name=Nikubwayo+Leandre&background=4F46E5&color=fff&size=150&rounded=true&bold=true" 
              alt="Nikubwayo Leandre" 
              className="w-24 h-24 rounded-full mb-4 shadow-lg border-4 border-indigo-500"
            />
            <h3 className="text-xl font-extrabold text-white">Nikubwayo Leandre</h3>
            <p className="text-indigo-300 font-mono text-sm mt-2 bg-gray-900 px-4 py-1.5 rounded-full border border-gray-600">
              Reg No: 223015716
            </p>
            <p className="text-gray-500 text-xs mt-4 uppercase tracking-widest font-semibold">Lead Developer</p>
          </div>

          {/* Quick Links */}
          <div className="flex flex-col items-center md:items-end md:text-right">
            <h4 className="text-lg font-bold text-white mb-4">Quick Links</h4>
            <ul className="space-y-2 text-gray-400 text-sm">
              <li><a href="/" className="hover:text-indigo-400 transition-colors">Home</a></li>
              <li><a href="/dashboard" className="hover:text-indigo-400 transition-colors">Dashboard</a></li>
              <li><a href="/login" className="hover:text-indigo-400 transition-colors">Login</a></li>
              <li><a href="mailto:nikubwayojimmy@gmail.com" className="hover:text-indigo-400 transition-colors">Contact Support</a></li>
            </ul>
          </div>
          
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-gray-800 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center text-xs text-gray-500">
          <p>© {new Date().getFullYear()} JobPortal System. Built by Nikubwayo Leandre.</p>
          <div className="flex gap-6 mt-4 md:mt-0">
            <a href="#" className="hover:text-indigo-400 transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-indigo-400 transition-colors">Terms of Service</a>
          </div>
        </div>

      </div>
    </footer>
  );
}