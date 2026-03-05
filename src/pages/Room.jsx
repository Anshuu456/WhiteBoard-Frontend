import { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useLocation, useNavigate, Link } from 'react-router-dom';
import socket from '../socket';
import useWhiteboardStore from '../store/useWhiteboardStore';
import Canvas from '../components/Canvas';
import Toolbar from '../components/Toolbar';
import Cursors from '../components/Cursors';
import { useAuth } from '../context/AuthContext';

export default function Room() {
    const { roomId } = useParams();
    const location = useLocation();
    const navigate = useNavigate();
    const { user } = useAuth();

    // Prefer name from logged-in user, then route state, then Guest
    const username = user?.username || location.state?.username || 'Guest';

    // Pre-loaded strokes when coming from "My Boards"
    const preloadStrokes = location.state?.preloadStrokes || null;

    const { setStrokes, addStroke, clearStrokes, setUserCount, setCursor, removeCursor } =
        useWhiteboardStore();

    const [copied, setCopied] = useState(false);
    const canvasRef = useRef(null);

    // ---------- Socket setup ----------
    useEffect(() => {
        socket.connect();
        socket.emit('join-room', { roomId, username });

        socket.on('stroke-history', (strokes) => setStrokes(strokes));
        socket.on('draw-stroke', (stroke) => addStroke(stroke));
        socket.on('clear-board', () => clearStrokes());
        socket.on('user-count', (count) => setUserCount(count));
        socket.on('cursor-move', ({ userId, x, y }) => setCursor(userId, { x, y }));
        socket.on('user-left', ({ userId }) => removeCursor(userId));

        return () => {
            socket.off('stroke-history');
            socket.off('draw-stroke');
            socket.off('clear-board');
            socket.off('user-count');
            socket.off('cursor-move');
            socket.off('user-left');
            socket.disconnect();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [roomId]);

    // If user loaded a saved board, push those strokes into the room
    useEffect(() => {
        if (preloadStrokes && preloadStrokes.length > 0) {
            // Small delay so socket join completes first
            const t = setTimeout(() => {
                socket.emit('load-board', { roomId, strokes: preloadStrokes });
            }, 600);
            return () => clearTimeout(t);
        }
    }, [roomId, preloadStrokes]);

    const copyLink = useCallback(() => {
        const url = `${window.location.origin}/room/${roomId}`;
        navigator.clipboard.writeText(url).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    }, [roomId]);

    return (
        <div className="room-page">
            {/* Header */}
            <header className="room-header">
                <div className="room-header-left">
                    <button className="back-btn" onClick={() => navigate('/')} title="Go back home">←</button>
                    <span className="room-logo">🎨 <span className="logo-accent">WhiteBoard</span></span>
                </div>

                <div className="room-header-center">
                    <span className="room-id-label">Room</span>
                    <code className="room-id-code">{roomId}</code>
                    <button id="copy-link-btn" className="copy-btn" onClick={copyLink}>
                        {copied ? '✅ Copied!' : '🔗 Copy Link'}
                    </button>
                </div>

                <div className="room-header-right">
                    {user ? (
                        <Link to="/my-boards" className="copy-btn" style={{ textDecoration: 'none' }}>
                            📋 My Boards
                        </Link>
                    ) : (
                        <Link to="/auth" className="copy-btn" style={{ textDecoration: 'none' }}>
                            🔑 Login to Save
                        </Link>
                    )}
                    <UserCount />
                </div>
            </header>

            <Toolbar canvasRef={canvasRef} roomId={roomId} />

            <div className="canvas-container">
                <Canvas ref={canvasRef} roomId={roomId} />
                <Cursors />
            </div>
        </div>
    );
}

function UserCount() {
    const userCount = useWhiteboardStore((s) => s.userCount);
    return (
        <div className="user-count" title="Users currently in this room">
            <span className="user-dot" />
            {userCount} {userCount === 1 ? 'user' : 'users'} online
        </div>
    );
}
