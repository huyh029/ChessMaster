import React, { useState } from 'react';
import { authApi, AuthResult } from '../utils/api';

interface LoginFormProps {
  onLoginSuccess?: (auth: AuthResult) => void;
}

const LoginForm: React.FC<LoginFormProps> = ({ onLoginSuccess }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('ChallengerOne');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('password123');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Transition states
  const [isExiting, setIsExiting] = useState(false);
  const [showScanline, setShowScanline] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    
    try {
      if (!isLogin && password !== confirmPassword) {
        throw new Error("Mật khẩu xác nhận không khớp");
      }

      const authResult = isLogin
        ? await authApi.login({ email, password })
        : await authApi.register({ name, email, password });

      localStorage.setItem("authToken", authResult.token);
      localStorage.setItem("player", JSON.stringify(authResult.player));

      if (onLoginSuccess) {
        onLoginSuccess(authResult);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Không thể kết nối tới máy chủ";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleMode = (e: React.MouseEvent) => {
    e.preventDefault();
    if (isExiting) return;
    setError(null);
    setPassword("");
    setConfirmPassword("");

    // Start exit animation
    setIsExiting(true);
    setShowScanline(true);

    // Wait for exit animation to complete before switching state
    setTimeout(() => {
      setIsLogin(!isLogin);
      // Reset fields when switching, but keep username for convenience
      if (isLogin) {
        setConfirmPassword('');
        setEmail('');
      }
      
      // Allow DOM to update then trigger enter animation
      requestAnimationFrame(() => {
        setIsExiting(false);
        setTimeout(() => setShowScanline(false), 300);
      });
    }, 300); // Matches hologram-out duration
  };

  return (
    <div className="relative glass-panel border border-surface-border rounded-xl p-8 shadow-2xl backdrop-blur-2xl transition-all duration-500 ease-in-out overflow-hidden min-h-[460px] flex flex-col justify-center">
      
      {/* Scanline Effect */}
      {showScanline && (
        <div className="absolute left-0 right-0 h-1 bg-primary/50 shadow-[0_0_15px_rgba(54,226,123,0.8)] z-50 animate-scan-line pointer-events-none" />
      )}

      {/* Main Content Wrapper - Key change forces re-render of children for entrance animations */}
      <div 
        className={`${isExiting ? 'animate-hologram-out' : 'animate-hologram-in'}`}
      >
        <div key={isLogin ? 'login' : 'register'} className="flex flex-col gap-5">
          
          {/* Header Section */}
          <div className="flex flex-col gap-2 mb-4 text-center animate-fade-in-up" style={{ animationDelay: '0ms' }}>
            <h1 className="text-3xl font-black leading-tight tracking-tight text-white drop-shadow-md">
              {isLogin ? 'Welcome Back' : 'Create Account'}
            </h1>
            <p className="text-text-muted text-sm font-normal">
              {isLogin 
                ? 'Enter your credentials to continue your strategic journey.' 
                : 'Join the community and start your strategic journey today.'}
            </p>
          </div>

          {/* Form Section */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            {/* Display Name (Register Only) */}
            {!isLogin && (
              <div className="animate-fade-in-up" style={{ animationDelay: '100ms' }}>
                <label className="flex flex-col gap-1.5 group">
                  <span className="text-white text-xs font-bold uppercase tracking-wider ml-1 group-focus-within:text-primary transition-colors duration-300">Display Name</span>
                  <div className="flex w-full items-center rounded-full bg-surface-dark border border-surface-border group-focus-within:border-primary group-focus-within:ring-1 group-focus-within:ring-primary/50 transition-all duration-300 h-12 overflow-hidden relative">
                    <div className="flex items-center justify-center pl-4 text-text-muted group-focus-within:text-primary transition-colors duration-300">
                      <span className="material-symbols-outlined text-[20px]">person</span>
                    </div>
                    <input 
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-transparent border-none text-white placeholder-text-muted focus:ring-0 text-sm px-3 h-full outline-none"
                      placeholder="Grandmaster_01"
                      required={!isLogin}
                    />
                  </div>
                </label>
              </div>
            )}

            {/* Email Input */}
            <div className="animate-fade-in-up" style={{ animationDelay: isLogin ? '100ms' : '150ms' }}>
              <label className="flex flex-col gap-1.5 group">
                <span className="text-white text-xs font-bold uppercase tracking-wider ml-1 group-focus-within:text-primary transition-colors duration-300">Email</span>
                <div className="flex w-full items-center rounded-full bg-surface-dark border border-surface-border group-focus-within:border-primary group-focus-within:ring-1 group-focus-within:ring-primary/50 transition-all duration-300 h-12 overflow-hidden relative">
                  <div className="flex items-center justify-center pl-4 text-text-muted group-focus-within:text-primary transition-colors duration-300">
                    <span className="material-symbols-outlined text-[20px]">mail</span>
                  </div>
                  <input 
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-transparent border-none text-white placeholder-text-muted focus:ring-0 text-sm px-3 h-full outline-none"
                    placeholder="you@example.com"
                    required
                  />
                </div>
              </label>
            </div>

            {/* Password Input */}
            <div className="animate-fade-in-up" style={{ animationDelay: isLogin ? '150ms' : '200ms' }}>
              <label className="flex flex-col gap-1.5 group">
                <div className="flex justify-between items-center ml-1">
                  <span className="text-white text-xs font-bold uppercase tracking-wider group-focus-within:text-primary transition-colors duration-300">Password</span>
                </div>
                <div className="flex w-full items-center rounded-full bg-surface-dark border border-surface-border group-focus-within:border-primary group-focus-within:ring-1 group-focus-within:ring-primary/50 transition-all duration-300 h-12 overflow-hidden relative">
                  <div className="flex items-center justify-center pl-4 text-text-muted group-focus-within:text-primary transition-colors duration-300">
                    <span className="material-symbols-outlined text-[20px]">lock</span>
                  </div>
                  <input 
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-transparent border-none text-white placeholder-text-muted focus:ring-0 text-sm px-3 h-full outline-none"
                    placeholder="••••••••••••"
                    required
                  />
                  <button 
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="flex items-center justify-center pr-4 text-text-muted hover:text-white transition-colors focus:outline-none"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    <span className="material-symbols-outlined text-[20px] transition-transform duration-200 hover:scale-110">
                      {showPassword ? 'visibility' : 'visibility_off'}
                    </span>
                  </button>
                </div>
              </label>
            </div>

            {/* Confirm Password (Register Only) */}
            {!isLogin && (
              <div className="animate-fade-in-up" style={{ animationDelay: '250ms' }}>
                <label className="flex flex-col gap-1.5 group">
                  <span className="text-white text-xs font-bold uppercase tracking-wider ml-1 group-focus-within:text-primary transition-colors duration-300">Confirm Password</span>
                  <div className="flex w-full items-center rounded-full bg-surface-dark border border-surface-border group-focus-within:border-primary group-focus-within:ring-1 group-focus-within:ring-primary/50 transition-all duration-300 h-12 overflow-hidden relative">
                    <div className="flex items-center justify-center pl-4 text-text-muted group-focus-within:text-primary transition-colors duration-300">
                      <span className="material-symbols-outlined text-[20px]">lock_reset</span>
                    </div>
                    <input 
                      type={showPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full bg-transparent border-none text-white placeholder-text-muted focus:ring-0 text-sm px-3 h-full outline-none"
                      placeholder="••••••••••••"
                      required={!isLogin}
                    />
                  </div>
                </label>
              </div>
            )}

            {/* Error banner */}
            {error && (
              <div className="animate-fade-in-up" style={{ animationDelay: isLogin ? '200ms' : '300ms' }}>
                <div className="flex items-start gap-2 rounded-lg border border-red-500/60 bg-red-900/40 px-4 py-3 text-red-100">
                  <span className="material-symbols-outlined text-[18px] mt-[2px]">error</span>
                  <span className="text-sm leading-snug">{error}</span>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <div className="animate-fade-in-up" style={{ animationDelay: isLogin ? '200ms' : '300ms' }}>
              <button 
                type="submit"
                disabled={isLoading}
                className="mt-2 flex w-full cursor-pointer items-center justify-center overflow-hidden rounded-full h-12 px-5 bg-primary hover:bg-primary-hover active:scale-[0.98] text-background-dark text-base font-bold leading-normal tracking-wide transition-all duration-300 shadow-[0_0_20px_rgba(54,226,123,0.2)] hover:shadow-[0_0_25px_rgba(54,226,123,0.4)] disabled:opacity-70 disabled:cursor-not-allowed group relative"
              >
                {/* Button Glow Effect */}
                <div className="absolute inset-0 bg-white/20 translate-y-[100%] group-hover:translate-y-[-100%] transition-transform duration-700 ease-in-out"></div>
                
                {isLoading ? (
                  <span className="flex items-center gap-2 relative z-10">
                    <svg className="animate-spin h-5 w-5 text-background-dark" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Processing...
                  </span>
                ) : (
                  <div className="flex items-center gap-2 relative z-10">
                    <span className="truncate transition-transform duration-300 group-hover:-translate-x-1">{isLogin ? 'Login' : 'Sign Up'}</span>
                    <span className="material-symbols-outlined text-[20px] transition-all duration-300 group-hover:translate-x-1">
                      {isLogin ? 'login' : 'person_add'}
                    </span>
                  </div>
                )}
              </button>
            </div>
          </form>

          {/* Footer Action */}
          <div className="pt-4 border-t border-surface-border text-center animate-fade-in" style={{ animationDelay: isLogin ? '250ms' : '350ms' }}>
            <p className="text-text-muted text-sm">
              {isLogin ? "New player? " : "Already have an account? "}
              <button 
                onClick={toggleMode} 
                className="text-primary font-bold hover:underline hover:text-primary-hover transition-colors focus:outline-none"
              >
                {isLogin ? "Create Account" : "Login"}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginForm;
