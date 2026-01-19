
import React from 'react';

// --- Types ---
export interface BoardTheme {
  id: string;
  name: string;
  type: 'color' | 'image';
  light: string; // Tailwind class or Hex
  dark: string;  // Tailwind class or Hex
  image?: string; // Background Image URL for the whole board (optional overlay)
}

export interface PieceSet {
  id: string;
  name: string;
  type: 'icon' | 'image';
  // If type is icon, we use Material Symbols classes/styles
  // If type is image, we assume a specific URL pattern
}

// --- Data Registries ---

export const BOARD_THEMES: Record<string, BoardTheme> = {
  wood: { 
    id: 'wood', 
    name: 'Classic Wood', 
    type: 'color', 
    light: 'bg-[#ebecd0]', 
    dark: 'bg-[#779556]' 
  },
  green: { 
    id: 'green', 
    name: 'Tournament Green', 
    type: 'color', 
    light: 'bg-[#eeeed2]', 
    dark: 'bg-[#769656]' 
  },
  midnight: { 
    id: 'midnight', 
    name: 'Midnight Blue', 
    type: 'color', 
    light: 'bg-[#dee3e6]', 
    dark: 'bg-[#4b7399]' 
  },
  neon: { 
    id: 'neon', 
    name: 'Cyber Neon', 
    type: 'color', 
    light: 'bg-[#222] shadow-[inset_0_0_10px_#0ff]', 
    dark: 'bg-[#111] shadow-[inset_0_0_10px_#f0f]' 
  },
  glass: {
    id: 'glass',
    name: 'Crystal Glass',
    type: 'color',
    light: 'bg-white/20 backdrop-blur-md border border-white/10',
    dark: 'bg-black/40 backdrop-blur-md border border-white/5'
  },
  lava: {
    id: 'lava',
    name: 'Molten Lava',
    type: 'color',
    light: 'bg-[#feb236]',
    dark: 'bg-[#d64161]'
  }
};

export const PIECE_SETS: Record<string, PieceSet> = {
  standard: { id: 'standard', name: 'Standard', type: 'icon' },
  diagram: { id: 'diagram', name: 'Classic Print', type: 'icon' }, // New Set
  pixel: { id: 'pixel', name: '8-Bit Pixel', type: 'icon' }, 
  medieval: { id: 'medieval', name: 'Medieval', type: 'icon' },
  neon_set: { id: 'neon_set', name: 'Neon Glow', type: 'icon' },
  fantasy: { id: 'fantasy', name: 'Fantasy RPG', type: 'icon' },
  space: { id: 'space', name: 'Cosmic', type: 'icon' },
  minimal: { id: 'minimal', name: 'Minimalist', type: 'icon' },
};

// Helper to get piece icon based on set
export const getPieceIcon = (setId: string, type: string, color: 'w' | 'b'): string => {
  const baseMap: Record<string, string> = {
    'p': 'chess_pawn',
    'n': 'chess_knight',
    'b': 'chess_bishop',
    'r': 'chess_rook',
    'q': 'chess_queen',
    'k': 'chess_king'
  };

  // Here we could return different icons or image URLs based on setId
  // For this demo using Material Symbols, we simulate styles via classes in the component
  return baseMap[type] || 'help';
};
