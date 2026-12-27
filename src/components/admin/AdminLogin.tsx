import { useState } from 'react';
import { AiOutlineExclamationCircle, AiOutlineEye, AiOutlineEyeInvisible } from 'react-icons/ai';
import { adminApi } from './api/adminApi';
import { errorMessage } from './api/http';
import type { AdminUser } from '../../types';
import AdminAuthShell from './AdminAuthShell';

interface AdminLoginProps {
    onLogin: (token: string, admin: AdminUser) => void;
    onBack: () => void;
}

const AdminLogin = ({ onLogin, onBack }: AdminLoginProps) => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!email || !password) { setError('Please enter both email and password'); return; }
        setLoading(true);
        setError(null);
        try {
            const { token, admin } = await adminApi.auth.login(email, password);
            onLogin(token, admin);
        } catch (err) {
            setError(errorMessage(err, 'An error occurred during login'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <AdminAuthShell onBack={onBack}>
        {/* Form card */}
        <div className="al-card">
            <h1 className="al-card-title">Admin sign in</h1>
            <p className="al-card-sub">For event staff only.</p>

            <form onSubmit={handleSubmit}>
                <div className="al-field">
                    <label className="al-label" htmlFor="al-email">Email</label>
                    <input
                        id="al-email"
                        className="ad-input"
                        type="email"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        placeholder="Enter email address"
                        autoFocus
                        autoComplete="email"
                    />
                </div>

                <div className="al-field">
                    <label className="al-label" htmlFor="al-password">Password</label>
                    <div className="al-pass-wrap">
                        <input
                            id="al-password"
                            className="ad-input"
                            type={showPassword ? 'text' : 'password'}
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            placeholder="••••••••"
                            autoComplete="current-password"
                        />
                        <button
                            type="button"
                            className="al-pass-toggle"
                            onClick={() => setShowPassword(!showPassword)}
                            title={showPassword ? 'Hide password' : 'Show password'}
                        >
                            {showPassword ? <AiOutlineEyeInvisible /> : <AiOutlineEye />}
                        </button>
                    </div>
                </div>

                {error && (
                    <div className="ad-error" role="alert">
                        <AiOutlineExclamationCircle />
                        <span>{error}</span>
                    </div>
                )}

                <button type="submit" className="ad-btn ad-btn-primary ad-btn-full" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
            </form>
        </div>
        </AdminAuthShell>
    );
};

export default AdminLogin;
