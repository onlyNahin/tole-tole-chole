
import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useSiteConfig } from '../SiteConfigContext';

import { supabase } from '../services/supabaseClient';

const AdminLogin: React.FC = () => {
  const navigate = useNavigate();
  const { config } = useSiteConfig();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [isLoading, setIsLoading] = useState(false);

  const location = useLocation();
  const [error, setError] = useState('');
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    setError('');
    try {
      const { data, error } = await supabase.auth.signInWithPassword(formData);
      if (error) throw error;
      const result = await supabase.from('admin_users').select('role').eq('user_id', data.user.id).maybeSingle();
      if (!result.data) {
        await supabase.auth.signOut();
        navigate('/admin-login', { replace: true, state: { denied: true } });
        return;
      }
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally { setIsLoading(false); }
  };

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans">
      {/* Admin Theme Background */}
      <div className="absolute top-[-10%] right-[-10%] w-96 h-96 bg-primary/10 rounded-full blur-[100px]"></div>
      <div className="absolute bottom-[-10%] left-[-10%] w-96 h-96 bg-blue-600/10 rounded-full blur-[100px]"></div>

      <div className="w-full max-w-md bg-gray-800 rounded-2xl shadow-2xl p-8 relative z-10 border border-gray-700/50 backdrop-blur-sm">
        <div className="flex flex-col items-center mb-8 text-center">
          <div className="w-16 h-16 bg-gray-700/50 rounded-2xl flex items-center justify-center shadow-inner mb-4 border border-gray-600 ring-1 ring-white/5 overflow-hidden">
             {config.brandingIcon ? (
                <img src={config.brandingIcon} alt="Logo" className="w-10 h-10 object-contain" />
             ) : (
                <span className="material-icons-round text-3xl text-primary">admin_panel_settings</span>
             )}
          </div>
          <h1 className="text-2xl font-bold font-display text-white mb-1">
            Staff sign-in
          </h1>
          <p className="text-sm text-gray-400">Secure Access Management</p>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-5">
          
          {(error || location.state?.denied) && <p role="alert" className="text-red-300">{error || "Staff access required."}</p>}


          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5 ml-1">Email Address</label>
            <div className="relative group">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 material-icons-round text-gray-500 group-focus-within:text-primary transition-colors">email</span>
              <input 
                type="email" 
                required
                className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-gray-700 bg-gray-900/50 text-white focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none transition-all placeholder-gray-600"
                placeholder="Email address"
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1.5 ml-1">Password</label>
            <div className="relative group">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 material-icons-round text-gray-500 group-focus-within:text-primary transition-colors">vpn_key</span>
              <input 
                type="password" 
                required
                className="w-full pl-11 pr-4 py-3.5 rounded-xl border border-gray-700 bg-gray-900/50 text-white focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none transition-all placeholder-gray-600"
                placeholder="••••••••"
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
              />
            </div>
          </div>

          <button 
            type="submit" 
            disabled={isLoading}
            className={`w-full font-bold py-4 rounded-xl shadow-lg transform hover:-translate-y-0.5 active:scale-[0.98] transition-all flex items-center justify-center gap-2 mt-4 text-white bg-primary hover:bg-primary-dark`}
          >
            {isLoading ? (
              <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
            ) : (
              <>
                Sign in <span className="material-icons-round text-lg">arrow_forward</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-8 text-center border-t border-gray-700 pt-6">
          <Link to="/" className="text-sm text-gray-500 hover:text-white transition-colors flex items-center justify-center gap-2 group">
            <span className="material-icons-round text-sm group-hover:-translate-x-1 transition-transform">arrow_back</span>
            Back to {config.appName}
          </Link>
        </div>
      </div>
      
      <div className="mt-8 text-center text-gray-600 text-xs">
        <p>&copy; 2024 {config.appName} Inc. Restricted Area.</p>
        <p>Unauthorized access is prohibited.</p>
      </div>
    </div>
  );
};

export default AdminLogin;
