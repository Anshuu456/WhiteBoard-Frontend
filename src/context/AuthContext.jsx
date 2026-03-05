import { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const API = 'http://localhost:4000/api';
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);    // { id, username, email }
    const [token, setToken] = useState(() => localStorage.getItem('wb_token') || null);
    const [loading, setLoading] = useState(true); // checking initial auth

    // On mount: verify saved token and load user info
    useEffect(() => {
        if (!token) {
            setLoading(false);
            return;
        }
        axios
            .get(`${API}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
            .then((res) => setUser(res.data))
            .catch(() => {
                // Token expired or invalid → clear it
                localStorage.removeItem('wb_token');
                setToken(null);
            })
            .finally(() => setLoading(false));
    }, [token]);

    // ── register ─────────────────────────────────────────────────────────────
    const register = async (username, email, password) => {
        const res = await axios.post(`${API}/auth/register`, { username, email, password });
        const { token: newToken, user: newUser } = res.data;
        localStorage.setItem('wb_token', newToken);
        setToken(newToken);
        setUser(newUser);
        return newUser;
    };

    // ── login ─────────────────────────────────────────────────────────────────
    const login = async (email, password) => {
        const res = await axios.post(`${API}/auth/login`, { email, password });
        const { token: newToken, user: newUser } = res.data;
        localStorage.setItem('wb_token', newToken);
        setToken(newToken);
        setUser(newUser);
        return newUser;
    };

    // ── logout ────────────────────────────────────────────────────────────────
    const logout = () => {
        localStorage.removeItem('wb_token');
        setToken(null);
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ user, token, loading, register, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

// Custom hook for cleaner access
export function useAuth() {
    return useContext(AuthContext);
}

export default AuthContext;
