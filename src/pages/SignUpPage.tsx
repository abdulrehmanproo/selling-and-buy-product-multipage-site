import React, { useState } from 'react';
import { authApi, setStoredToken } from '../services/api';

interface SignUpPageProps {
  onSuccess: (user: { _id?: string; name: string; email: string; role?: string; avatar?: string }) => void;
  onGoSignIn: () => void;
}

export default function SignUpPage({ onSuccess, onGoSignIn }: SignUpPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password !== confirmPass) { setError('Passwords do not match.'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    setLoading(true);
    try {
      const res = await authApi.register({ name, email, password });
      if (res.success && res.data) {
        setStoredToken(res.data.token);
        onSuccess(res.data);
      } else {
        setError(res.message || 'Registration failed. Please try again.');
      }
    } catch (err: any) {
      setError(err.message || 'Registration failed. Email may already be in use.');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '0.75rem 1rem', borderRadius: '12px',
    background: 'rgba(37,40,48,0.8)', border: '1px solid rgba(70,69,84,0.5)',
    color: '#e0e3e5', fontSize: '0.9rem', outline: 'none',
    boxSizing: 'border-box', transition: 'border-color 0.2s',
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0a0c0d 0%, #101415 60%, #12151a 100%)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '1rem', fontFamily: "'Inter', 'Segoe UI', sans-serif",
    }}>
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', background: 'radial-gradient(ellipse 60% 50% at 50% 0%, rgba(192,193,255,0.08) 0%, transparent 70%)' }} />

      <div style={{
        width: '100%', maxWidth: '440px',
        background: 'rgba(29,32,34,0.95)',
        border: '1px solid rgba(70,69,84,0.4)',
        borderRadius: '24px', padding: '2.5rem 2rem',
        boxShadow: '0 32px 80px rgba(0,0,0,0.5)',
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
          <p style={{ color: '#7b7fa6', fontSize: '0.85rem', margin: 0 }}>Create your premium account</p>
        </div>

        {/* Error */}
        {error && (
          <div style={{
            padding: '0.75rem 1rem', borderRadius: '10px', marginBottom: '1rem',
            background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
            color: '#fca5a5', fontSize: '0.825rem',
          }}>⚠️ {error}</div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Name */}
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', color: '#9b9eb8', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem', letterSpacing: '0.03em' }}>FULL NAME</label>
            <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="Your full name" required style={inputStyle}
              onFocus={e => (e.target.style.borderColor = '#c0c1ff')} onBlur={e => (e.target.style.borderColor = 'rgba(70,69,84,0.5)')} />
          </div>

          {/* Email */}
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', color: '#9b9eb8', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem', letterSpacing: '0.03em' }}>EMAIL ADDRESS</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required style={inputStyle}
              onFocus={e => (e.target.style.borderColor = '#c0c1ff')} onBlur={e => (e.target.style.borderColor = 'rgba(70,69,84,0.5)')} />
          </div>

          {/* Password */}
          <div style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', color: '#9b9eb8', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem', letterSpacing: '0.03em' }}>PASSWORD</label>
            <div style={{ position: 'relative' }}>
              <input type={showPass ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} placeholder="Min. 6 characters" required style={{ ...inputStyle, paddingRight: '3rem' }}
                onFocus={e => (e.target.style.borderColor = '#c0c1ff')} onBlur={e => (e.target.style.borderColor = 'rgba(70,69,84,0.5)')} />
              <button type="button" onClick={() => setShowPass(!showPass)} style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#7b7fa6', cursor: 'pointer', padding: '0.25rem' }}>
                {showPass ? <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg> : <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{ display: 'block', color: '#9b9eb8', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem', letterSpacing: '0.03em' }}>CONFIRM PASSWORD</label>
            <input type="password" value={confirmPass} onChange={e => setConfirmPass(e.target.value)} placeholder="Re-enter password" required style={inputStyle}
              onFocus={e => (e.target.style.borderColor = '#c0c1ff')} onBlur={e => (e.target.style.borderColor = 'rgba(70,69,84,0.5)')} />
          </div>

          <button type="submit" disabled={loading} style={{
            width: '100%', padding: '0.85rem', borderRadius: '12px',
            background: loading ? 'rgba(192,193,255,0.5)' : '#c0c1ff',
            color: '#1000a9', fontSize: '0.9rem', fontWeight: 700,
            border: 'none', cursor: loading ? 'not-allowed' : 'pointer', transition: 'all 0.2s',
          }}
            onMouseEnter={e => { if (!loading) { e.currentTarget.style.background = '#8083ff'; e.currentTarget.style.color = '#fff'; } }}
            onMouseLeave={e => { if (!loading) { e.currentTarget.style.background = '#c0c1ff'; e.currentTarget.style.color = '#1000a9'; } }}>
            {loading ? '⏳ Creating account...' : '→ Create Account'}
          </button>
        </form>

        <p style={{ textAlign: 'center', color: '#7b7fa6', fontSize: '0.85rem', marginTop: '1.25rem', marginBottom: 0 }}>
          Already have an account?{' '}
          <button onClick={onGoSignIn} style={{ background: 'none', border: 'none', color: '#c0c1ff', cursor: 'pointer', fontWeight: 700, fontSize: '0.85rem', padding: 0 }}>
            Sign In →
          </button>
        </p>
      </div>
    </div>
  );
}
