import useWhiteboardStore from '../store/useWhiteboardStore';

// Generate a consistent color per userId so each user's cursor has a unique color
function userColor(userId) {
    let hash = 0;
    for (let i = 0; i < userId.length; i++) {
        hash = userId.charCodeAt(i) + ((hash << 5) - hash);
    }
    const h = Math.abs(hash) % 360;
    return `hsl(${h}, 80%, 65%)`;
}

export default function Cursors() {
    const cursors = useWhiteboardStore((s) => s.cursors);

    return (
        <div className="cursors-overlay" aria-hidden="true">
            {Object.entries(cursors).map(([userId, pos]) => (
                <div
                    key={userId}
                    className="remote-cursor"
                    style={{
                        left: pos.x,
                        top: pos.y,
                        '--cursor-color': userColor(userId),
                    }}
                >
                    {/* Simple SVG cursor arrow */}
                    <svg width="18" height="18" viewBox="0 0 24 24" fill={userColor(userId)}>
                        <path d="M4 0 L20 12 L12 12 L8 20 Z" />
                    </svg>
                    <span
                        className="cursor-label"
                        style={{ background: userColor(userId) }}
                    >
                        {userId.slice(0, 4)}
                    </span>
                </div>
            ))}
        </div>
    );
}
