import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const API = 'http://localhost:4000/api';

// Format date nicely
function fmt(dateStr) {
    return new Date(dateStr).toLocaleDateString('en-IN', {
        day: 'numeric', month: 'short', year: 'numeric',
    });
}

export default function MyBoards() {
    const { user, token, logout } = useAuth();
    const navigate = useNavigate();
    const [boards, setBoards] = useState([]);
    const [loading, setLoading] = useState(true);
    const [deleting, setDeleting] = useState(null); // board id being deleted
    const [toast, setToast] = useState('');

    // Redirect to login if not authenticated
    useEffect(() => {
        if (!token) navigate('/auth');
    }, [token]);

    // Fetch user's boards
    useEffect(() => {
        if (!token) return;
        axios
            .get(`${API}/boards`, { headers: { Authorization: `Bearer ${token}` } })
            .then((res) => setBoards(res.data))
            .catch(() => showToast('Failed to load boards'))
            .finally(() => setLoading(false));
    }, [token]);

    const showToast = (msg) => {
        setToast(msg);
        setTimeout(() => setToast(''), 3000);
    };

    const handleLoad = (board) => {
        // Navigate to room with the board's strokes pre-loaded
        navigate(`/room/${board.roomId}`, {
            state: { username: user?.username, preloadStrokes: board.strokes, boardTitle: board.title },
        });
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this board? This cannot be undone.')) return;
        setDeleting(id);
        try {
            await axios.delete(`${API}/boards/${id}`, {
                headers: { Authorization: `Bearer ${token}` },
            });
            setBoards((b) => b.filter((board) => board._id !== id));
            showToast('Board deleted');
        } catch {
            showToast('Failed to delete board');
        } finally {
            setDeleting(null);
        }
    };

    return (
        <div className="myboards-page">
            {/* Blobs */}
            <div className="blob blob-1" />
            <div className="blob blob-2" />

            {/* Navbar */}
            <nav className="myboards-nav">
                <Link to="/" className="logo" style={{ textDecoration: 'none' }}>
                    <span className="logo-icon">🎨</span>
                    <span className="logo-text">
                        White<span className="logo-accent">Board</span>
                    </span>
                </Link>
                <div className="myboards-nav-right">
                    <span className="nav-username">👤 {user?.username}</span>
                    <button className="action-btn" onClick={() => { logout(); navigate('/'); }}>
                        Logout
                    </button>
                </div>
            </nav>

            <div className="myboards-content">
                <div className="myboards-header">
                    <h2 className="myboards-title">My Boards</h2>
                    <Link to="/" className="btn btn-primary" style={{ textDecoration: 'none', width: 'auto', padding: '10px 20px' }}>
                        + New Room
                    </Link>
                </div>

                {loading && <p className="boards-empty">Loading your boards...</p>}

                {!loading && boards.length === 0 && (
                    <div className="boards-empty">
                        <p>No saved boards yet.</p>
                        <p style={{ marginTop: 8, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                            Draw something in a room and click 💾 Save to save your first board!
                        </p>
                    </div>
                )}

                <div className="boards-grid">
                    {boards.map((board) => (
                        <div key={board._id} className="board-card">
                            <div className="board-card-preview">
                                <span className="board-card-icon">🎨</span>
                            </div>
                            <div className="board-card-body">
                                <p className="board-card-title">{board.title}</p>
                                <p className="board-card-meta">
                                    Room: <code>{board.roomId}</code>
                                </p>
                                <p className="board-card-meta">Saved {fmt(board.createdAt)}</p>
                            </div>
                            <div className="board-card-actions">
                                <button
                                    className="action-btn"
                                    onClick={() => handleLoad(board)}
                                >
                                    📂 Load
                                </button>
                                <button
                                    className="action-btn action-btn--danger"
                                    onClick={() => handleDelete(board._id)}
                                    disabled={deleting === board._id}
                                >
                                    {deleting === board._id ? '...' : '🗑'}
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Toast notification */}
            {toast && <div className="toast">{toast}</div>}
        </div>
    );
}
