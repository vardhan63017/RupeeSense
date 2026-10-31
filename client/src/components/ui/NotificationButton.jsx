import React, { useState, useRef, useEffect } from 'react';
import { Bell, CheckCheck, Info } from 'lucide-react';

export default function NotificationButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [hasUnread, setHasUnread] = useState(true);
  const dropdownRef = useRef(null);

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
        onClick={() => {
          setIsOpen(!isOpen);
          setHasUnread(false);
        }}
        aria-label="View notifications"
        className="relative p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors focus:outline-none focus:ring-2 focus:ring-[#0F5132]/20"
      >
        <Bell className="w-5 h-5" />
        {hasUnread && (
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-600 ring-2 ring-white"></span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-card-sm border border-slate-200 shadow-elevated z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Notifications
            </h4>
            <span className="text-[11px] text-emerald-700 font-medium flex items-center gap-1">
              <CheckCheck className="w-3.5 h-3.5" /> All caught up
            </span>
          </div>

          <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
            <div className="p-3.5 hover:bg-slate-50 transition-colors flex items-start gap-3">
              <div className="w-7 h-7 rounded-lg bg-emerald-50 text-[#0F5132] flex items-center justify-center shrink-0 mt-0.5">
                <Info className="w-4 h-4" />
              </div>
              <div className="text-xs">
                <p className="font-medium text-slate-800">RupeeSense Ready</p>
                <p className="text-slate-500 mt-0.5 leading-relaxed">
                  Stage 1 frontend foundation initialized. Manual expense tracking ready for test.
                </p>
                <span className="text-[10px] text-slate-400 mt-1 block">Just now</span>
              </div>
            </div>
          </div>

          <div className="px-4 py-2.5 bg-slate-50/80 border-t border-slate-100 text-center">
            <span className="text-[11px] text-slate-500">
              Deterministic alerts only • No spam
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
