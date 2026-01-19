
import React from 'react';
import { getPieceIcon } from '../utils/gameAssets';

interface ChessPieceProps {
  type: string;
  color: 'w' | 'b';
  setId: string;
  size?: 'small' | 'medium' | 'large';
  isGhost?: boolean;
}

const ChessPiece: React.FC<ChessPieceProps> = ({ type, color, setId, size = 'large', isGhost = false }) => {
  const iconName = getPieceIcon(setId, type, color);
  
  // Size Classes
  const sizeClass = 
    size === 'small' ? 'text-xl' : 
    size === 'medium' ? 'text-2xl' : 
    'text-3xl lg:text-5xl';

  // Opacity for ghost/drag preview
  const ghostClass = isGhost ? 'opacity-40' : 'opacity-100';

  // Theme/Set Logic (Simulating different sets using CSS filters/colors)
  let themeClasses = '';
  let fontSettings = "'wght' 400"; // Default weight

  if (setId === 'pixel') {
    // Pixel style simulation
    themeClasses = color === 'w' 
      ? 'text-white drop-shadow-[2px_2px_0_#000] font-mono' 
      : 'text-black drop-shadow-[2px_2px_0_#fff] font-mono';
    fontSettings = "'wght' 700";
  } else if (setId === 'neon_set') {
    // Neon style
    themeClasses = color === 'w'
      ? 'text-cyan-400 drop-shadow-[0_0_5px_rgba(34,211,238,0.8)]'
      : 'text-fuchsia-500 drop-shadow-[0_0_5px_rgba(217,70,239,0.8)]';
  } else if (setId === 'medieval') {
    // Medieval (Gold/Silver look)
    themeClasses = color === 'w'
      ? 'text-[#e5e7eb] drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]'
      : 'text-[#374151] drop-shadow-[0_1px_1px_rgba(255,255,255,0.3)]';
  } else if (setId === 'fantasy') {
    // Fantasy (Amber Gold vs Dark Stone)
    themeClasses = color === 'w'
      ? 'text-amber-300 drop-shadow-[1px_2px_0_#78350f]'
      : 'text-stone-800 drop-shadow-[1px_2px_0_#000]';
  } else if (setId === 'space') {
    // Cosmic (Starlight vs Void Purple)
    themeClasses = color === 'w'
      ? 'text-blue-50 drop-shadow-[0_0_8px_rgba(96,165,250,0.9)]'
      : 'text-[#0f172a] drop-shadow-[0_0_6px_rgba(192,132,252,1)]';
  } else if (setId === 'minimal') {
    // Minimal (High contrast flat)
    themeClasses = color === 'w'
      ? 'text-white/90 drop-shadow-sm'
      : 'text-black/80 drop-shadow-sm';
  } else if (setId === 'diagram') {
    // Diagram (Classic Print 2D) - High contrast, solid colors, heavy fill
    themeClasses = color === 'w'
      ? 'text-white drop-shadow-[0_0_2px_rgba(0,0,0,1)]' // White with strong black outline
      : 'text-black drop-shadow-[0_0_2px_rgba(255,255,255,0.8)]'; // Black with white outline
    fontSettings = "'FILL' 1, 'wght' 600"; // Force fill and bold
  } else {
    // Standard
    themeClasses = color === 'w' 
      ? "text-white drop-shadow-[0_2px_2px_rgba(0,0,0,0.5)]" 
      : "text-[#1a1a1a] drop-shadow-[0_0_1px_rgba(255,255,255,0.7)]";
  }

  return (
    <span 
      className={`material-symbols-outlined ${sizeClass} absolute z-10 ${themeClasses} ${ghostClass} select-none pointer-events-none transition-transform duration-200`}
      style={{ 
        fontVariationSettings: fontSettings
      }}
    >
      {iconName}
    </span>
  );
};

export default ChessPiece;
