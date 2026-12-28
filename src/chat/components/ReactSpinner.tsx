import React from 'react';
import './ReactSpinner.css';

interface ReactSpinnerProps {
  size?: number;
  color?: string;
  speed?: number;
  className?: string;
  title?: string;
}

const ReactSpinner: React.FC<ReactSpinnerProps> = ({
  size = 64,
  color = '#61dafb',
  speed = 8,
  className,
  title = 'Lädt…',
}) => {
  const style: React.CSSProperties = {
    width: size,
    height: size,
    color,
    animationDuration: `${speed}s`,
  };

  return (
    <svg
      className={`react-spinner${className ? ` ${className}` : ''}`}
      style={style}
      viewBox="-11.5 -10.23174 23 20.46348"
      role="img"
      aria-label={title}
    >
      <title>{title}</title>
      <circle cx="0" cy="0" r="2.05" fill="currentColor" />
      <g stroke="currentColor" strokeWidth="1" fill="none">
        <ellipse rx="11" ry="4.2" />
        <ellipse rx="11" ry="4.2" transform="rotate(60)" />
        <ellipse rx="11" ry="4.2" transform="rotate(120)" />
      </g>
    </svg>
  );
};

export default ReactSpinner;
