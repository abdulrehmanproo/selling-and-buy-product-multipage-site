import React, { useState } from 'react';
import { authApi, setStoredToken, API_BASE_URL } from '../services/api';

interface SignInPageProps {
  onSuccess: (user: { _id?: string; name: string; email: string; role?: string; avatar?: string }) => void;
  onGoSignUp: () => void;
}

export default function SignInPage({ onSuccess, onGoSignUp }: SignInPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await authApi.login({ email, password });
      if (res.success && res.data) {
        setStoredToken(res.data.token);
        onSuccess(res.data);
      } else {
        setError(res.message || 'Login failed. Please try again.');
      }
    } catch (err: any) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    setError('');
    // With the Vite proxy the API is same-origin, so the backend origin
    // is just the current window origin.
    const apiOrigin = API_BASE_URL.startsWith('http')
      ? new URL(API_BASE_URL).origin
      : window.location.origin;

    // Popup → backend demo Google sign-in page → posts token back to this window
    window.open(
      `${apiOrigin}/api/auth/google/signin?origin=${encodeURIComponent(window.location.origin)}`,
      'LuxeMobileGoogleSignIn',
      'width=460,height=640,left=200,top=100'
    );

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== apiOrigin) return;
      const data = (event.data || {}) as { type?: string; success?: boolean; token?: string; user?: any; error?: string };
      if (data.type !== 'LUXEMOBILE_GOOGLE_AUTH') return;
      window.removeEventListener('message', onMessage);
      if (data.success && data.token && data.user) {
        setStoredToken(data.token);
        onSuccess(data.user);
      } else {
        setError(data.error || 'Google Sign In was cancelled or failed. Please try again.');
      }
    };

    window.addEventListener('message', onMessage);
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a0c0d 0%, #101415 60%, #12151a 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '1rem',
      fontFamily: "'Inter', 'Segoe UI', sans-serif",
    }}>
      {/* Glow BG */}
      <div style={{
        position: 'fixed', inset: 0, pointerEvents: 'none',
        background: 'radial-gradient(ellipse 60% 50% at 50% 0%, rgba(192,193,255,0.08) 0%, transparent 70%)',
      }} />

      <div style={{
        width: '100%', maxWidth: '440px',
        background: 'rgba(29,32,34,0.95)',
        border: '1px solid rgba(70,69,84,0.4)',
        borderRadius: '24px',
        padding: '2.5rem 2rem',
        boxShadow: '0 32px 80px rgba(0,0,0,0.5)',
        position: 'relative',
        backdropFilter: 'blur(20px)',
      }}>

        {/* Brand */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', justifyContent: 'center', marginBottom: '0.4rem' }}>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#c0c1ff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
            <span style={{ fontSize: '1.5rem', fontWeight: 800, color: '#e0e3e5', letterSpacing: '-0.04em' }}>LuxeMobile</span>
          </div>
          <p style={{ color: '#7b7fa6', fontSize: '0.85rem', margin: 0 }}>Welcome back! Sign in to your account</p>
        </div>

        {/* Google Button */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          style={{
            width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
            gap: '0.6rem', padding: '0.75rem', borderRadius: '12px',
            background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(70,69,84,0.5)',
            color: '#e0e3e5', fontSize: '0.875rem', fontWeight: 600,
            cursor: 'pointer', transition: 'all 0.2s', marginBottom: '1.25rem',
          }}
          onMouseEnter={e => (e.currentTarget.style.borderColor = '#c0c1ff')}
          onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(70,69,84,0.5)')}
        >
          {/* Google Icon */}
          <svg width="18" height="18" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
          </svg>
          Continue with Google
        </button>

        {/* Divider */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
          <div style={{ flex: 1, height: '1px', background: 'rgba(70,69,84,0.4)' }} />
          <span style={{ color: '#5a5d7a', fontSize: '0.75rem', fontWeight: 500 }}>or sign in with email</span>
          <div style={{ flex: 1, height: '1px', background: 'rgba(70,69,84,0.4)' }} />
        </div>

        {/* Error */}
        {error && (
          <div style={{
            padding: '0.75rem 1rem', borderRadius: '10px', marginBottom: '1rem',
            background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
            color: '#fca5a5', fontSize: '0.825rem',
          }}>
            ⚠️ {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit}>
          {/* Email */}
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', color: '#9b9eb8', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem', letterSpacing: '0.03em' }}>
              EMAIL ADDRESS
            </label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              style={{
                width: '100%', padding: '0.75rem 1rem', borderRadius: '12px',
                background: 'rgba(37,40,48,0.8)', border: '1px solid rgba(70,69,84,0.5)',
                color: '#e0e3e5', fontSize: '0.9rem', outline: 'none',
                boxSizing: 'border-box', transition: 'border-color 0.2s',
              }}
              onFocus={e => (e.target.style.borderColor = '#c0c1ff')}
              onBlur={e => (e.target.style.borderColor = 'rgba(70,69,84,0.5)')}
            />
          </div>

          {/* Password */}
          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{ display: 'block', color: '#9b9eb8', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem', letterSpacing: '0.03em' }}>
              PASSWORD
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPass ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                style={{
                  width: '100%', padding: '0.75rem 3rem 0.75rem 1rem', borderRadius: '12px',
                  background: 'rgba(37,40,48,0.8)', border: '1px solid rgba(70,69,84,0.5)',
                  color: '#e0e3e5', fontSize: '0.9rem', outline: 'none',
                  boxSizing: 'border-box', transition: 'border-color 0.2s',
                }}
                onFocus={e => (e.target.style.borderColor = '#c0c1ff')}
                onBlur={e => (e.target.style.borderColor = 'rgba(70,69,84,0.5)')}
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                style={{
                  position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)',
                  background: 'none', border: 'none', color: '#7b7fa6', cursor: 'pointer', padding: '0.25rem',
                }}
              >
                {showPass ? (
                  <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
                ) : (
                  <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                )}
              </button>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%', padding: '0.85rem', borderRadius: '12px',
              background: loading ? 'rgba(192,193,255,0.5)' : '#c0c1ff',
              color: '#1000a9', fontSize: '0.9rem', fontWeight: 700,
              border: 'none', cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s', letterSpacing: '0.02em',
            }}
            onMouseEnter={e => { if (!loading) e.currentTarget.style.background = '#8083ff'; e.currentTarget.style.color = '#fff'; }}
            onMouseLeave={e => { if (!loading) { e.currentTarget.style.background = '#c0c1ff'; e.currentTarget.style.color = '#1000a9'; } }}
          >
            {loading ? '⏳ Signing in...' : '→ Sign In'}
          </button>
        </form>

        {/* Demo credentials */}
        <div style={{
          marginTop: '1.25rem', padding: '0.75rem 1rem', borderRadius: '10px',
          background: 'rgba(192,193,255,0.06)', border: '1px solid rgba(192,193,255,0.15)',
        }}>
          <p style={{ color: '#9b9eb8', fontSize: '0.78rem', margin: '0 0 0.3rem', fontWeight: 600 }}>🔑 Demo Accounts:</p>
          <p style={{ color: '#c0c1ff', fontSize: '0.78rem', margin: 0 }}>Admin: admin@luxemobile.com / admin123Password!</p>
          <p style={{ color: '#c0c1ff', fontSize: '0.78rem', margin: 0 }}>User: user@luxemobile.com / user123Password!</p>
        </div>

        {/* Sign Up Link */}
        <p style={{ textAlign: 'center', color: '#7b7fa6', fontSize: '0.85rem', marginTop: '1.25rem', marginBottom: 0 }}>
          Don't have an account?{' '}
          <button
            onClick={onGoSignUp}
            style={{ background: 'none', border: 'none', color: '#c0c1ff', cursor: 'pointer', fontWeight: 700, fontSize: '0.85rem', padding: 0 }}
          >
            Sign Up →
          </button>
        </p>
      </div>
    </div>
  );
}
