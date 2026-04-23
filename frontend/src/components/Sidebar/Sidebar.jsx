import React, { useState } from 'react';
import { formatDate, truncate } from '../../utils/formatters';
import './Sidebar.css';

const Sidebar = ({
    conversations,
    activeId,
    loading,
    onNew,
    onSelect,
    onDelete,
    onRename,
    isOpen,
    onToggle,
}) => {
    const [editingId, setEditingId] = useState(null);
    const [editTitle, setEditTitle] = useState('');

    const startEdit = (e, conv) => {
        e.stopPropagation();
        setEditingId(conv._id);
        setEditTitle(conv.title);
    };

    const submitEdit = (id) => {
        if (editTitle.trim()) onRename(id, editTitle.trim());
        setEditingId(null);
    };

    // Group conversations by date
    const grouped = conversations.reduce((acc, conv) => {
        const label = formatDate(conv.updatedAt);
        if (!acc[label]) acc[label] = [];
        acc[label].push(conv);
        return acc;
    }, {});

    return (
        <>
            <button className="sidebar-toggle" onClick={onToggle} title={isOpen ? 'Close sidebar' : 'Open sidebar'}>
                {isOpen ? '←' : '☰'}
            </button>

            <aside className={`sidebar ${isOpen ? 'sidebar--open' : 'sidebar--closed'}`}>
                <div className="sidebar__header">
                    <span className="sidebar__logo"></span>
                    <button className="sidebar__new-btn" onClick={onNew} title="New chat">
                        <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                            <path d="M12 5v14M5 12h14" strokeLinecap="round" />
                        </svg>
                        New chat
                    </button>
                </div>

                <div className="sidebar__list">
                    {loading && <div className="sidebar__loading">Loading…</div>}

                    {Object.entries(grouped).map(([label, convs]) => (
                        <div key={label} className="sidebar__group">
                            <div className="sidebar__group-label">{label}</div>
                            {convs.map((conv) => (
                                <div
                                    key={conv._id}
                                    className={`sidebar__item ${activeId === conv._id ? 'sidebar__item--active' : ''}`}
                                    onClick={() => onSelect(conv._id)}
                                >
                                    {editingId === conv._id ? (
                                        <input
                                            className="sidebar__edit-input"
                                            value={editTitle}
                                            onChange={(e) => setEditTitle(e.target.value)}
                                            onBlur={() => submitEdit(conv._id)}
                                            onKeyDown={(e) => e.key === 'Enter' && submitEdit(conv._id)}
                                            onClick={(e) => e.stopPropagation()}
                                            autoFocus
                                        />
                                    ) : (
                                        <>
                                            <span className="sidebar__item-title">{truncate(conv.title, 35)}</span>
                                            <div className="sidebar__item-actions">
                                                <button
                                                    className="sidebar__icon-btn"
                                                    onClick={(e) => startEdit(e, conv)}
                                                    title="Rename"
                                                >✎</button>
                                                <button
                                                    className="sidebar__icon-btn sidebar__icon-btn--danger"
                                                    onClick={(e) => { e.stopPropagation(); onDelete(conv._id); }}
                                                    title="Delete"
                                                >✕</button>
                                            </div>
                                        </>
                                    )}
                                </div>
                            ))}
                        </div>
                    ))}

                    {!loading && conversations.length === 0 && (
                        <div className="sidebar__empty">No conversations yet.<br />Start a new chat!</div>
                    )}
                </div>
            </aside>
        </>
    );
};

export default Sidebar;
