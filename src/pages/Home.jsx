import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function generateRoomId() {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export default function Home() {
    const navigate = useNavigate();
    const { user, logout } = useAuth();

    const [joinCode, setJoinCode] = useState('');
    const [error, setError] = useState('');

    const handleCreate = () => {
        const roomId = generateRoomId();
        const username = user?.username || 'Guest';
        navigate(`/room/${roomId}`, { state: { username } });
    };

    const handleJoin = () => {
        const code = joinCode.trim().toUpperCase();
        if (!code) { setError('Please enter a room code.'); return; }
        const username = user?.username || 'Guest';
        navigate(`/room/${code}`, { state: { username } });
    };

    return (
        <div className="home-page">
            <div className="blob blob-1" />
            <div className="blob blob-2" />
            <div className="blob blob-3" />

            {/* Top-right auth controls */}
            <div className="home-topbar">
                {user ? (
                    <>
                        <Link to="/my-boards" className="topbar-btn" id="my-boards-link">
                            📋 My Boards
                        </Link>
                        <span className="topbar-user">👤 {user.username}</span>
                        <button className="topbar-btn" onClick={logout}>Logout</button>
                    </>
                ) : (
                    <Link to="/auth" className="topbar-btn topbar-btn--accent" id="login-btn">
                        🔑 Login
                    </Link>
                )}
            </div>

            <div className="home-card">
                <div className="logo">
                    <span className="logo-icon">🎨</span>
                    <h1 className="logo-text">
                        White<span className="logo-accent">Board</span>
                    </h1>
                </div>
                <p className="home-subtitle">Draw together. Think together. In real-time.</p>

                <button id="create-room-btn" className="btn btn-primary" onClick={handleCreate}>
                    ✨ Create New Room
                </button>

                <div className="divider"><span>or join existing</span></div>

                <div className="input-group">
                    <label htmlFor="room-code-input">Room Code</label>
                    <input
                        id="room-code-input"
                        type="text"
                        placeholder="Enter room code e.g. XK7F2A"
                        value={joinCode}
                        onChange={(e) => { setJoinCode(e.target.value); setError(''); }}
                        onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
                        maxLength={10}
                    />
                </div>
                {error && <p className="error-msg">{error}</p>}

                <button id="join-room-btn" className="btn btn-secondary" onClick={handleJoin}>
                    🚀 Join Room
                </button>

                <p className="home-footer">No account needed to draw · Free · Open source</p>
            </div>
        </div>
    );
}
