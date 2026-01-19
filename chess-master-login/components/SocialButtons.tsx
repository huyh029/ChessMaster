import React from 'react';

const SocialButtons: React.FC = () => {
  return (
    <div className="flex gap-3 justify-center">
      <button 
        type="button"
        className="flex-1 h-10 flex items-center justify-center gap-2 rounded-full border border-surface-border bg-surface-dark/50 hover:bg-surface-border hover:border-text-muted/30 transition-all duration-200 active:scale-[0.98] group"
      >
        <img 
          src="https://lh3.googleusercontent.com/aida-public/AB6AXuC80G6HpYDqP5F7yCIRZkSORUCW6I1A3PRUFtkdC2_n_mpM1T1gRa-V7gSu7aARLtD_Nh5df17Gbe-YwZyTzfLNbEP1d8ius-DOQgMvDMDCx9vib0Bn_3kfdRHoZ1pMPQQRwuTLeTEeA8l9s8N5pBFj3ZjepzfR_X0cZrp6wqxQkjMmV93jfFDPY--nMiww-4qXyr9gLw2IUSbxmuaKkgKtPT5ufkrZ3abVidXi0Kq6o5MLn2PiZAXCmgkSfb3M-g-Xj-UcAmYXTI-m" 
          alt="Google Logo" 
          className="w-5 h-5 opacity-80 group-hover:opacity-100 transition-opacity"
        />
        <span className="text-white text-sm font-medium group-hover:text-primary transition-colors">Google</span>
      </button>

      <button 
        type="button"
        className="flex-1 h-10 flex items-center justify-center gap-2 rounded-full border border-surface-border bg-surface-dark/50 hover:bg-surface-border hover:border-text-muted/30 transition-all duration-200 active:scale-[0.98] group"
      >
        <span className="material-symbols-outlined text-white text-[20px] group-hover:text-primary transition-colors">grid_view</span>
        <span className="text-white text-sm font-medium group-hover:text-primary transition-colors">Apple</span>
      </button>
    </div>
  );
};

export default SocialButtons;