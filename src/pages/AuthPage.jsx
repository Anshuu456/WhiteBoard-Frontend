import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
    const { login, register } = useAuth();
    const navigate = useNavigate();

    const [tab, setTab] = useState('login'); // 'login' | 'register'
    const [form, setForm] = useState({ username: '', email: '', password: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const set = (field) => (e) => {
        setForm((f) => ({ ...f, [field]: e.target.value }));
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            if (tab === 'login') {
                await login(form.email, form.password);
            } else {
                if (!form.username.trim()) return setError('Username is required');
                await register(form.username, form.email, form.password);
            }
            navigate('/');
        } catch (err) {
            setError(err.response?.data?.message || 'Something went wrong');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="home-page">
            <div className="blob blob-1" />
            <div className="blob blob-2" />
            <div className="blob blob-3" />

            <div className="home-card auth-card">
                {/* Logo */}
                <Link to="/" className="logo" style={{ textDecoration: 'none' }}>
                    <span className="logo-icon">🎨</span>
                    <h1 className="logo-text">
                        White<span className="logo-accent">Board</span>
                    </h1>
                </Link>

                {/* Tab Switcher */}
                <div className="auth-tabs">
                    <button
                        className={`auth-tab ${tab === 'login' ? 'active' : ''}`}
                        onClick={() => { setTab('login'); setError(''); }}
                    >
                        Login
                    </button>
                    <button
                        className={`auth-tab ${tab === 'register' ? 'active' : ''}`}
                        onClick={() => { setTab('register'); setError(''); }}
                    >
                        Register
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="auth-form">
                    {/* Username (register only) */}
                    {tab === 'register' && (
                        <div className="input-group">
                            <label>Username</label>
                            <input
                                type="text"
                                placeholder="Your display name"
                                value={form.username}
                                onChange={set('username')}
                                maxLength={30}
                                required
                            />
                        </div>
                    )}

                    <div className="input-group">
                        <label>Email</label>
                        <input
                            type="email"
                            placeholder="you@example.com"
                            value={form.email}
                            onChange={set('email')}
                            required
                        />
                    </div>

                    <div className="input-group">
                        <label>Password</label>
                        <input
                            type="password"
                            placeholder="••••••••"
                            value={form.password}
                            onChange={set('password')}
                            minLength={6}
                            required
                        />
                    </div>

                    {error && <p className="error-msg">{error}</p>}

                    <button
                        id="auth-submit-btn"
                        type="submit"
                        className="btn btn-primary"
                        disabled={loading}
                    >
                        {loading
                            ? 'Please wait...'
                            : tab === 'login'
                                ? '🔑 Login'
                                : '✨ Create Account'}
                    </button>
                </form>

                <p className="home-footer">
                    {tab === 'login' ? "Don't have an account? " : 'Already have an account? '}
                    <button
                        className="auth-switch-btn"
                        onClick={() => { setTab(tab === 'login' ? 'register' : 'login'); setError(''); }}
                    >
                        {tab === 'login' ? 'Register' : 'Login'}
                    </button>
                </p>
            </div>
        </div>
    );
}
