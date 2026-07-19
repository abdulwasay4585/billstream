import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Eye, EyeOff } from 'lucide-react';

export default function Auth() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const mode = new URLSearchParams(location.search).get('mode') || 'login';
  
  const [isLogin, setIsLogin] = useState(mode !== 'register');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        await login(email, password);
        navigate('/dashboard');
      } else {
        await register({ email, password, full_name: fullName, company_name: companyName });
        navigate('/dashboard');
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-brand-app px-6">
      <div className="w-full max-w-md">
        <div className="flex justify-center mb-8">
          <div className="flex items-center gap-3">
            <div className="flex items-end gap-[3px]">
              <div className="w-[5px] h-5 bg-revenue-green rounded-full" />
              <div className="w-[5px] h-7 bg-revenue-green rounded-full" />
              <div className="w-[5px] h-4 bg-revenue-green rounded-full" />
            </div>
            <span className="font-heading font-bold text-xl tracking-tight text-white">BillStream</span>
          </div>
        </div>

        <div className="bs-card p-8 bg-brand-primary">
          <h2 className="text-2xl font-bold font-heading text-white mb-2">
            {isLogin ? 'Welcome back' : 'Create an account'}
          </h2>
          <p className="text-text-secondary text-sm mb-6">
            {isLogin ? 'Sign in to access your dashboard' : 'Start billing your customers today'}
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-error-coral/10 border border-error-coral/20 text-error-coral text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <>
                <div>
                  <label className="block text-xs font-mono text-text-muted mb-1.5 uppercase">Full Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full bg-brand-surface border border-brand-border rounded-lg px-3 py-2 text-white focus:outline-none focus:border-revenue-green transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono text-text-muted mb-1.5 uppercase">Company Name</label>
                  <input
                    type="text"
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full bg-brand-surface border border-brand-border rounded-lg px-3 py-2 text-white focus:outline-none focus:border-revenue-green transition-colors"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-mono text-text-muted mb-1.5 uppercase">Email address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-brand-surface border border-brand-border rounded-lg px-3 py-2 text-white focus:outline-none focus:border-revenue-green transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-mono text-text-muted mb-1.5 uppercase">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-brand-surface border border-brand-border rounded-lg pl-3 pr-10 py-2 text-white focus:outline-none focus:border-revenue-green transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-white transition-colors"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-revenue-green text-brand-app font-semibold py-2.5 rounded-btn mt-6 hover:bg-revenue-green/90 transition-colors disabled:opacity-50"
            >
              {loading ? 'Processing...' : isLogin ? 'Sign In' : 'Create Account'}
            </button>
          </form>


          <div className="mt-6 text-center text-sm text-text-secondary">
            {isLogin ? "Don't have an account? " : "Already have an account? "}
            <button
              onClick={() => {
                setIsLogin(!isLogin);
                setError('');
              }}
              className="text-white hover:text-revenue-green transition-colors"
            >
              {isLogin ? 'Sign up' : 'Sign in'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
