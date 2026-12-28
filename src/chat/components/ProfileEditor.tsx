import React, { useEffect, useRef, useState } from 'react';
import { Avatar, EMOJI_AVATARS, MAX_NAME_LENGTH, Profile, sanitizeName } from '../profile';
import { fileToAvatarDataUrl } from '../avatarImage';
import './ProfileEditor.css';

interface ProfileEditorProps {
  profile: Profile;
  onAvatarChange: (avatar: Avatar) => void;
  onNameChange: (name: string) => void;
  onClose: () => void;
}

const ProfileEditor: React.FC<ProfileEditorProps> = ({
  profile,
  onAvatarChange,
  onNameChange,
  onClose,
}) => {
  const [nameDraft, setNameDraft] = useState(profile.name);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    dialogRef.current?.focus();
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const commitName = () => {
    const cleaned = sanitizeName(nameDraft);
    if (cleaned !== profile.name) onNameChange(cleaned);
    setNameDraft(cleaned);
  };

  const isEmojiSelected = (emoji: string): boolean =>
    profile.avatar.type === 'emoji' && profile.avatar.value === emoji;

  const handleEmojiClick = (emoji: string) => {
    commitName();
    onAvatarChange({ type: 'emoji', value: emoji });
    onClose();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError(null);
    setIsProcessing(true);
    try {
      const dataUrl = await fileToAvatarDataUrl(file);
      commitName();
      onAvatarChange({ type: 'image', dataUrl });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unbekannter Fehler.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDone = () => {
    commitName();
    onClose();
  };

  return (
    <div
      className="profile-editor__backdrop"
      onClick={handleDone}
      role="presentation"
    >
      <div
        ref={dialogRef}
        className="profile-editor"
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-editor-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <header className="profile-editor__header">
          <h2 id="profile-editor-title" className="profile-editor__title">
            Profil bearbeiten
          </h2>
          <button
            type="button"
            className="profile-editor__close"
            onClick={handleDone}
            aria-label="Schließen"
          >
            ×
          </button>
        </header>

        <div className="profile-editor__section">
          <label className="profile-editor__label" htmlFor="profile-editor-name">
            Name
          </label>
          <input
            id="profile-editor-name"
            type="text"
            className="profile-editor__name-input"
            value={nameDraft}
            maxLength={MAX_NAME_LENGTH}
            onChange={(e) => setNameDraft(e.target.value)}
            onBlur={commitName}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleDone();
              }
            }}
            placeholder="Wie heißt du?"
            autoComplete="off"
          />
        </div>

        <div className="profile-editor__section">
          <p className="profile-editor__label">Emoji</p>
          <div
            className="profile-editor__grid"
            role="radiogroup"
            aria-label="Emoji-Avatar auswählen"
          >
            {EMOJI_AVATARS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                role="radio"
                aria-checked={isEmojiSelected(emoji)}
                className={`profile-editor__emoji${
                  isEmojiSelected(emoji) ? ' profile-editor__emoji--active' : ''
                }`}
                onClick={() => handleEmojiClick(emoji)}
              >
                <span aria-hidden>{emoji}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="profile-editor__section">
          <p className="profile-editor__label">Eigenes Bild</p>
          <button
            type="button"
            className="profile-editor__upload"
            onClick={() => fileInputRef.current?.click()}
            disabled={isProcessing}
          >
            {isProcessing ? 'Wird verarbeitet…' : 'Bild hochladen'}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="profile-editor__file-input"
            onChange={handleFileChange}
          />
          <p className="profile-editor__hint">
            Das Bild bleibt nur in deinem Browser (max. 5 MB).
          </p>
          {error && (
            <p className="profile-editor__error" role="alert">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfileEditor;
