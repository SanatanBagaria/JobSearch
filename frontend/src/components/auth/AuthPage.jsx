import React, { useState, useEffect } from 'react';
import { ArrowRight, Sparkles, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function AuthPage() {
  const { loginWithPassword = async () => {}, registerWithPassword = async () => {} } = useAuth() || {};
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Check URL params for OAuth errors on initial load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const err = params.get('error');
    if (err) {
      setErrorMessage(decodeURIComponent(err));
    }
  }, []);

  const handleGitHubLogin = () => {
    // Redirect through backend OAuth endpoint
    window.location.href = '/api/auth/github/login';
  };

  const handleGoogleLogin = () => {
    window.location.href = '/api/auth/google/login';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage('');

    try {
      if (mode === 'login') {
        await loginWithPassword(form.email, form.password);
      } else {
        await registerWithPassword(form.name, form.email, form.password);
      }
    } catch (err) {
      setErrorMessage(err.message || 'Authentication failed. Please verify your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FBFBFA] flex flex-col justify-center items-center px-4 py-12 selection:bg-[#37352F] selection:text-white">
      {/* Brand Header */}
      <div className="w-full max-w-md text-center mb-8">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#2E7D32]/10 text-[#2E7D32] mb-4">
          <Sparkles className="w-6 h-6" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#37352F]">
          Job Targeter
        </h1>
        <p className="text-sm text-[#787774] mt-1.5">
          Precision matching for Indian tech opportunities
        </p>
      </div>

      {/* Main Auth Card */}
      <div className="w-full max-w-md bg-white border border-[#ECEAE4] rounded-2xl shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] p-6 sm:p-8">
        
        {/* Social Authentication */}
        <div className="space-y-2.5 mb-6">
          <button
            type="button"
            onClick={handleGitHubLogin}
            className="w-full flex items-center justify-center gap-3 py-2.5 px-4 bg-[#24292F] hover:bg-[#1a1e22] text-white text-xs sm:text-sm font-semibold rounded-xl shadow-sm transition-all cursor-pointer"
          >
            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/>
            </svg>
            <span>Continue with GitHub</span>
          </button>

          <button
            type="button"
            onClick={handleGoogleLogin}
            className="w-full flex items-center justify-center gap-3 py-2.5 px-4 bg-white hover:bg-[#F7F6F3] text-[#37352F] border border-[#ECEAE4] text-xs sm:text-sm font-semibold rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.17z"/>
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.36 24 12 24z"/>
              <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"/>
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.36 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
            </svg>
            <span>Continue with Google</span>
          </button>
        </div>

        {/* Divider */}
        <div className="relative flex items-center justify-center my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-[#ECEAE4]" />
          </div>
          <span className="relative bg-white px-3 text-[11px] font-medium uppercase tracking-wider text-[#9B9A97]">
            or with email
          </span>
        </div>

        {/* Mode Toggle */}
        <div className="flex bg-[#F7F6F3] p-1 rounded-xl mb-6">
          <button
            type="button"
            onClick={() => { setMode('login'); setErrorMessage(''); }}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
              mode === 'login'
                ? 'bg-white text-[#37352F] shadow-sm'
                : 'text-[#787774] hover:text-[#37352F]'
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setErrorMessage(''); }}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
              mode === 'register'
                ? 'bg-white text-[#37352F] shadow-sm'
                : 'text-[#787774] hover:text-[#37352F]'
            }`}
          >
            Create Account
          </button>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="mb-4 p-3 bg-[#FFEBEE] border border-[#FFCDD2] rounded-xl text-xs text-[#C62828]">
            {errorMessage}
          </div>
        )}

        {/* Production MongoDB Auth Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-semibold text-[#37352F] mb-1.5">Full Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Enter your name"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#ECEAE4] focus:border-[#37352F] focus:ring-1 focus:ring-[#37352F] rounded-xl outline-none transition-all"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#37352F] mb-1.5">Email Address</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm(prev => ({ ...prev, email: e.target.value }))}
              placeholder="name@company.com"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#ECEAE4] focus:border-[#37352F] focus:ring-1 focus:ring-[#37352F] rounded-xl outline-none transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#37352F] mb-1.5">Password</label>
            <input
              type="password"
              required
              value={form.password}
              onChange={(e) => setForm(prev => ({ ...prev, password: e.target.value }))}
              placeholder="••••••••••••"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#ECEAE4] focus:border-[#37352F] focus:ring-1 focus:ring-[#37352F] rounded-xl outline-none transition-all"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 py-2.5 px-4 bg-[#37352F] hover:bg-[#22211E] text-white text-sm font-semibold rounded-xl shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
          >
            <span>{isLoading ? 'Processing...' : mode === 'login' ? 'Sign In to Dashboard' : 'Create Account'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Security Footnote */}
      <div className="flex items-center gap-2 mt-8 text-xs text-[#787774]">
        <Shield className="w-3.5 h-3.5 text-[#2E7D32]" />
        <span>Secured with MongoDB Atlas, OAuth 2.0 &amp; signed JWT tokens</span>
      </div>
    </div>
  );
}
