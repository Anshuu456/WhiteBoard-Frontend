import { useState } from 'react';
import { jsPDF } from 'jspdf';
import axios from 'axios';
import socket from '../socket';
import useWhiteboardStore from '../store/useWhiteboardStore';
import { useAuth } from '../context/AuthContext';
import SaveModal from './SaveModal';

const API = 'http://localhost:4000/api';

const TOOLS = [
    { id: 'pen', label: '✏️', title: 'Pen' },
    { id: 'eraser', label: '🧹', title: 'Eraser' },
    { id: 'line', label: '╱', title: 'Line' },
    { id: 'rect', label: '▭', title: 'Rectangle' },
    { id: 'circle', label: '◯', title: 'Circle' },
    { id: 'text', label: 'T', title: 'Text' },
];

const COLORS = [
    '#A78BFA', '#60A5FA', '#34D399', '#F87171',
    '#FBBF24', '#F472B6', '#38BDF8', '#FFFFFF', '#94A3B8',
];

export default function Toolbar({ canvasRef, roomId }) {
    const { tool, setTool, color, setColor, brushSize, setBrushSize, popUndo, clearStrokes } =
        useWhiteboardStore();
    const { user, token } = useAuth();

    const [showSaveModal, setShowSaveModal] = useState(false);
    const [saveLoading, setSaveLoading] = useState(false);
    const [toast, setToast] = useState('');

    const showToast = (msg) => {
        setToast(msg);
        setTimeout(() => setToast(''), 3000);
    };

    // ── Undo ──────────────────────────────────────────────────────────────────
    const handleUndo = () => popUndo();

    // ── Clear Board ───────────────────────────────────────────────────────────
    const handleClear = () => {
        clearStrokes();
        socket.emit('clear-board', { roomId });
    };

    // ── Export PNG ────────────────────────────────────────────────────────────
    const handleExportPng = () => {
        const canvas = canvasRef.current?.getCanvas();
        if (!canvas) return;
        const link = document.createElement('a');
        link.download = `whiteboard-${roomId}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
    };

    // ── Export PDF ────────────────────────────────────────────────────────────
    const handleExportPdf = () => {
        const canvas = canvasRef.current?.getCanvas();
        if (!canvas) return;

        const imgData = canvas.toDataURL('image/png');
        const pdf = new jsPDF({
            orientation: canvas.width > canvas.height ? 'landscape' : 'portrait',
            unit: 'px',
            format: [canvas.width, canvas.height],
        });
        pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
        pdf.save(`whiteboard-${roomId}.pdf`);
        showToast('📄 PDF exported!');
    };

    // ── Save Board to MongoDB ─────────────────────────────────────────────────
    const handleSave = async (title) => {
        if (!user || !token) {
            showToast('Please login to save boards');
            return;
        }
        setSaveLoading(true);
        try {
            const strokes = useWhiteboardStore.getState().strokes;
            await axios.post(
                `${API}/boards/save`,
                { title, roomId, strokes },
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setShowSaveModal(false);
            showToast('💾 Board saved!');
        } catch (err) {
            showToast(err.response?.data?.message || 'Failed to save board');
        } finally {
            setSaveLoading(false);
        }
    };

    return (
        <>
            <div className="toolbar" role="toolbar" aria-label="Drawing tools">
                {/* Tool Buttons */}
                <div className="toolbar-section">
                    {TOOLS.map((t) => (
                        <button
                            key={t.id}
                            id={`tool-${t.id}`}
                            className={`tool-btn ${tool === t.id ? 'active' : ''}`}
                            title={t.title}
                            onClick={() => setTool(t.id)}
                            aria-pressed={tool === t.id}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>

                <div className="toolbar-divider" />

                {/* Color Palette */}
                <div className="toolbar-section colors-section">
                    {COLORS.map((c) => (
                        <button
                            key={c}
                            className={`color-swatch ${color === c ? 'active' : ''}`}
                            style={{ background: c }}
                            title={c}
                            onClick={() => setColor(c)}
                            aria-label={`Color ${c}`}
                        />
                    ))}
                    <label className="color-picker-label" title="Custom color">
                        🎨
                        <input
                            type="color"
                            className="color-picker-input"
                            value={color}
                            onChange={(e) => setColor(e.target.value)}
                        />
                    </label>
                </div>

                <div className="toolbar-divider" />

                {/* Brush Size */}
                <div className="toolbar-section brush-section">
                    <span className="brush-label">Size</span>
                    <input
                        id="brush-size-slider"
                        type="range"
                        min="1"
                        max="30"
                        value={brushSize}
                        onChange={(e) => setBrushSize(Number(e.target.value))}
                        className="brush-slider"
                    />
                    <span className="brush-value">{brushSize}</span>
                </div>

                <div className="toolbar-divider" />

                {/* Action Buttons */}
                <div className="toolbar-section">
                    <button id="undo-btn" className="action-btn" title="Undo" onClick={handleUndo}>↩ Undo</button>
                    <button id="clear-btn" className="action-btn action-btn--danger" title="Clear board for everyone" onClick={handleClear}>🗑 Clear</button>
                    <button id="export-png-btn" className="action-btn" title="Export as PNG" onClick={handleExportPng}>⬇ PNG</button>
                    <button id="export-pdf-btn" className="action-btn" title="Export as PDF" onClick={handleExportPdf}>📄 PDF</button>
                    {user && (
                        <button
                            id="save-board-btn"
                            className="action-btn action-btn--save"
                            title="Save board to My Boards"
                            onClick={() => setShowSaveModal(true)}
                        >
                            💾 Save
                        </button>
                    )}
                </div>
            </div>

            {/* Save Board Modal */}
            {showSaveModal && (
                <SaveModal
                    onSave={handleSave}
                    onClose={() => setShowSaveModal(false)}
                    loading={saveLoading}
                />
            )}

            {/* Toast */}
            {toast && <div className="toast">{toast}</div>}
        </>
    );
}
