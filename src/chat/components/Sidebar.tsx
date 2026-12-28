import React, { useState } from 'react';
import { Conversation } from '../types';
import { useProfile } from '../useProfile';
import ChangePinDialog from './ChangePinDialog';
import ProfileEditor from './ProfileEditor';
import UserAvatar from './UserAvatar';
import './Sidebar.css';

interface SidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  isStreaming?: boolean;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  onLock?: () => void;
  onChangePin?: (currentPin: string, newPin: string) => Promise<void>;
  onLogout?: () => void;
  userEmail?: string;
}

const Sidebar: React.FC<SidebarProps> = ({
  conversations,
  activeId,
  isStreaming,
  onSelect,
  onNew,
  onDelete,
  onLock,
  onChangePin,
  onLogout,
  userEmail,
}) => {
  const { profile, setAvatar, setName } = useProfile();
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isChangePinOpen, setIsChangePinOpen] = useState(false);

  return (
    <aside className="sidebar" aria-label="Chatverlauf">
      <div className="sidebar__header">
        <div className="sidebar__brand">
          <img
            className="sidebar__logo"
            src={`${process.env.PUBLIC_URL}/icon.svg`}
            alt=""
            aria-hidden="true"
          />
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
        <button
          type="button"
          className="sidebar__user"
          onClick={() => setIsEditorOpen(true)}
          aria-label="Profil bearbeiten"
          aria-haspopup="dialog"
        >
          <UserAvatar
            avatar={profile.avatar}
            className="sidebar__avatar"
            spinning={isStreaming}
          />
          <span className="sidebar__user-name" title={profile.name}>
            {profile.name}
          </span>
          <span className="sidebar__user-edit" aria-hidden>✎</span>
        </button>
        {onChangePin && (
          <button
            type="button"
            className="sidebar__lock"
            onClick={() => setIsChangePinOpen(true)}
            aria-label="PIN ändern"
            title="PIN ändern"
          >
            <span aria-hidden>🔑</span>
            <span>PIN ändern</span>
          </button>
        )}
        {onLock && (
          <button
            type="button"
            className="sidebar__lock"
            onClick={onLock}
            aria-label="App sperren"
            title="App sperren"
          >
            <span aria-hidden>🔒</span>
            <span>Sperren</span>
          </button>
        )}
        {onLogout && (
          <button
            type="button"
            className="sidebar__lock"
            onClick={onLogout}
            aria-label="Abmelden"
            title={userEmail ? `Abmelden (${userEmail})` : 'Abmelden'}
          >
            <span aria-hidden>🚪</span>
            <span>Abmelden</span>
          </button>
        )}
      </div>

      {isEditorOpen && (
        <ProfileEditor
          profile={profile}
          onAvatarChange={setAvatar}
          onNameChange={setName}
          onClose={() => setIsEditorOpen(false)}
        />
      )}

      {isChangePinOpen && onChangePin && (
        <ChangePinDialog
          onChangePin={onChangePin}
          onClose={() => setIsChangePinOpen(false)}
        />
      )}
    </aside>
  );
};

export default Sidebar;
