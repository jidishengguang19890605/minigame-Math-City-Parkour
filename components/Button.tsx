import React from 'react';

interface ButtonProps {
  onClick: () => void;
  children: React.ReactNode;
  color?: 'green' | 'blue' | 'red' | 'yellow';
  className?: string;
  disabled?: boolean;
}

export const Button: React.FC<ButtonProps> = ({ 
  onClick, 
  children, 
  color = 'blue', 
  className = '',
  disabled = false
}) => {
  const colorMap = {
    green: 'bg-green-500 hover:bg-green-600 border-green-700 text-white',
    blue: 'bg-sky-500 hover:bg-sky-600 border-sky-700 text-white',
    red: 'bg-red-500 hover:bg-red-600 border-red-700 text-white',
    yellow: 'bg-amber-400 hover:bg-amber-500 border-amber-600 text-amber-900',
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`
        px-6 py-3 rounded-xl border-b-4 active:border-b-0 active:translate-y-1
        font-bold text-xl shadow-lg transition-all duration-150
        disabled:opacity-50 disabled:cursor-not-allowed
        ${colorMap[color]}
        ${className}
      `}
    >
      {children}
    </button>
  );
};
