import React from 'react';
import { Conversation } from '../types';
import './Sidebar.css';

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  conversations,
  activeId,
  onSelect,
  onNew,
  onDelete,
}) => {
  return (
    <aside className="sidebar" aria-label="Chatverlauf">
      <div className="sidebar__header">
        <div className="sidebar__brand">
          <span className="sidebar__logo" aria-hidden>✨</span>
          <span className="sidebar__title">KI für Kinder</span>
        </div>
        <button
          type="button"
          className="sidebar__new"
          onClick={onNew}
          aria-label="Neuen Chat starten"
        >
          <span aria-hidden>＋</span>
          Neuer Chat
        </button>
      </div>

      <nav className="sidebar__list" aria-label="Unterhaltungen">
        {conversations.map((conv) => {
          const isActive = conv.id === activeId;
          return (
            <div
              key={conv.id}
              className={`sidebar__item${isActive ? ' sidebar__item--active' : ''}`}
            >
              <button
                type="button"
                className="sidebar__item-title"
                onClick={() => onSelect(conv.id)}
                title={conv.title}
              >
                <span aria-hidden className="sidebar__item-icon">💬</span>
                <span className="sidebar__item-text">{conv.title}</span>
              </button>
              <button
                type="button"
                className="sidebar__item-delete"
                aria-label={`Chat "${conv.title}" löschen`}
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(conv.id);
                }}
              >
                ×
              </button>
            </div>
          );
        })}
      </nav>

      <div className="sidebar__footer">
        <div className="sidebar__user">
          <span className="sidebar__avatar" aria-hidden>🧒</span>
          <span className="sidebar__user-name">Kleiner Entdecker</span>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
