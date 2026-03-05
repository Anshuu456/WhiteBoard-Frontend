import { useState } from 'react';

export default function SaveModal({ onSave, onClose, loading }) {
    const [title, setTitle] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave(title.trim() || 'Untitled Board');
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
                <h3 className="modal-title">💾 Save Board</h3>
                <p className="modal-subtitle">Give your board a name to find it later in My Boards.</p>

                <form onSubmit={handleSubmit}>
                    <div className="input-group" style={{ marginBottom: '16px' }}>
                        <label htmlFor="board-title-input">Board Title</label>
                        <input
                            id="board-title-input"
                            type="text"
                            placeholder="e.g. Project Brainstorm"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            maxLength={60}
                            autoFocus
                        />
                    </div>

                    <div className="modal-actions">
                        <button
                            type="button"
                            className="action-btn"
                            onClick={onClose}
                            disabled={loading}
                        >
                            Cancel
                        </button>
                        <button
                            id="confirm-save-btn"
                            type="submit"
                            className="btn btn-primary"
                            style={{ width: 'auto', padding: '10px 24px' }}
                            disabled={loading}
                        >
                            {loading ? 'Saving...' : '💾 Save'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
