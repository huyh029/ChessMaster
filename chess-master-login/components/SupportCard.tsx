import React from 'react';

const SupportCard: React.FC = () => {
  return (
    <div className="w-full">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-xl border border-surface-border bg-background-dark/60 backdrop-blur-md p-4 px-6 hover:border-primary/30 hover:bg-surface-dark/80 transition-all duration-300 group cursor-pointer">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center size-10 rounded-full bg-surface-border text-text-muted group-hover:text-primary group-hover:bg-primary/10 transition-colors">
            <span className="material-symbols-outlined">support_agent</span>
          </div>
          <div className="flex flex-col text-center sm:text-left">
            <p className="text-white text-sm font-bold leading-tight group-hover:text-primary transition-colors">Need help?</p>
            <p className="text-text-muted text-xs font-normal">Contact support</p>
          </div>
        </div>
        
        <div className="flex items-center gap-1 text-xs font-bold text-white group-hover:text-primary transition-colors">
          Help Center
          <span className="material-symbols-outlined text-[16px] transform group-hover:translate-x-1 transition-transform">arrow_forward</span>
        </div>
      </div>
    </div>
  );
};

export default SupportCard;