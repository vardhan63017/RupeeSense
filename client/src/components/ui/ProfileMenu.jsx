import React, { useState, useRef, useEffect } from 'react';
import { User, Settings, ShieldCheck, LogOut, ChevronDown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function ProfileMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="User profile menu"
        className="flex items-center gap-2 p-1.5 pl-2 pr-2.5 rounded-xl hover:bg-slate-100 transition-colors focus:outline-none focus:ring-2 focus:ring-[#0F5132]/20"
      >
        <div className="w-8 h-8 rounded-lg bg-[#0F5132] text-white flex items-center justify-center font-semibold text-xs shadow-sm">
          SV
        </div>
        <div className="hidden sm:block text-left leading-tight">
          <p className="text-xs font-semibold text-slate-800">Shanmuka V.</p>
          <p className="text-[10px] text-slate-500">Personal Account</p>
        </div>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 bg-white rounded-card-sm border border-slate-200 shadow-elevated z-50 py-1 overflow-hidden animate-in fade-in duration-150">
          <div className="px-4 py-2.5 border-b border-slate-100">
            <p className="text-xs font-semibold text-slate-900">Shanmuka Vardhana</p>
            <p className="text-[11px] text-slate-500 truncate">INR Primary Account</p>
          </div>

          <div className="py-1">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                navigate('/settings');
              }}
              className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
            >
              <User className="w-3.5 h-3.5 text-slate-500" />
              <span>Account Profile</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                navigate('/settings');
              }}
              className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
            >
              <Settings className="w-3.5 h-3.5 text-slate-500" />
              <span>Preferences</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                navigate('/settings');
              }}
              className="w-full text-left px-4 py-2 text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2.5"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-slate-500" />
              <span>Security & Data</span>
            </button>
          </div>

          <div className="border-t border-slate-100 py-1">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                alert('Sign out preview (authentication in Stage 4)');
              }}
              className="w-full text-left px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 font-medium"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
