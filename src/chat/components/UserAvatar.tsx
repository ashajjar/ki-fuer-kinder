import React from 'react';
import { Avatar } from '../profile';

interface UserAvatarProps {
  avatar: Avatar;
  className?: string;
  spinning?: boolean;
}

const UserAvatar: React.FC<UserAvatarProps> = ({
  avatar,
  className,
  spinning,
}) => {
  const combined = [
    'user-avatar',
    spinning ? 'user-avatar--spinning' : null,
    className,
  ]
    .filter(Boolean)
    .join(' ');
  if (avatar.type === 'image') {
    return (
      <span className={combined} aria-hidden>
        <img className="user-avatar__img" src={avatar.dataUrl} alt="" />
      </span>
    );
  }
  return (
    <span className={combined} aria-hidden>
      {avatar.value}
    </span>
  );
};

export default UserAvatar;
