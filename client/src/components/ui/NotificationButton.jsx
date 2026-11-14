import React, { useState, useRef, useEffect } from 'react';
import { Bell, BellRing, CheckCheck, Info, AlertCircle, Leaf } from 'lucide-react';
import { api } from '../../lib/api';
import { useTransactionModal } from '../../app/TransactionContext';

export default function NotificationButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef(null);
  const { dataVersion } = useTransactionModal();

  const load = () => {
    setLoading(true);
    api
      .get('/notifications?limit=30')
      .then((data) => {
        setItems(data.items || []);
        setUnreadCount(data.unreadCount || 0);
      })
      .catch(() => {
        setItems([]);
        setUnreadCount(0);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (isOpen) load();
    else load();
  }, [dataVersion]); // refresh feed when data changes

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const timeAgo = (iso) => {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.round(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.round(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.round(hours / 24)}d ago`;
  };

  const markRead = async (n) => {
    if (n.read) return;
    try {
      await api.patch(`/notifications/${n.id}/read`);
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // non-fatal
    }
  };

  const iconFor = (type) =>
    type === 'daily_summary' ? (
      <Leaf className="w-4 h-4" />
    ) : type === 'alert' ? (
      <AlertCircle className="w-4 h-4" />
    ) : (
      <Info className="w-4 h-4" />
    );

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) load();
        }}
        aria-label="View notifications"
        className="relative p-2 rounded-xl text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-colors focus:outline-none focus:ring-2 focus:ring-[#6A00F4]/20"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-[#6A00F4] text-white text-[9px] font-bold flex items-center justify-center ring-2 ring-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-surface rounded-card-sm border border-slate-200 shadow-elevated z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200/70 flex items-center justify-between">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Notifications</h4>
            <span className="text-[11px] text-[#6A00F4] font-medium flex items-center gap-1">
              {unreadCount === 0 ? (
                <>
                  <CheckCheck className="w-3.5 h-3.5" /> All caught up
                </>
              ) : (
                <>
                  <BellRing className="w-3.5 h-3.5" /> {unreadCount} unread
                </>
              )}
            </span>
          </div>

          <div className="divide-y divide-slate-200 max-h-80 overflow-y-auto">
            {loading && <div className="p-4 text-xs text-slate-500 text-center">Loading…</div>}
            {!loading && items.length === 0 && (
              <div className="p-4 text-xs text-slate-500 text-center leading-relaxed">
                No notifications yet.
                <br />
                Your daily money summary will appear here every evening.
              </div>
            )}
            {!loading &&
              items.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => markRead(n)}
                  className={`w-full text-left p-3.5 hover:bg-slate-50 transition-colors flex items-start gap-3 ${n.read ? 'opacity-60' : ''}`}
                >
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                      n.type === 'alert' ? 'bg-rose-500/10 text-rose-600' : 'bg-violet-500/10 text-[#6A00F4]'
                    }`}
                  >
                    {iconFor(n.type)}
                  </div>
                  <div className="text-xs">
                    <p className="font-medium text-slate-800">{n.title}</p>
                    <p className="text-slate-500 mt-0.5 leading-relaxed">{n.body}</p>
                    <span className="text-[10px] text-slate-500 mt-1 block">{timeAgo(n.createdAt)}</span>
                  </div>
                  {!n.read && <span className="w-2 h-2 rounded-full bg-[#6A00F4] shrink-0 mt-1" />}
                </button>
              ))}
          </div>

          <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200/70 text-center">
            <span className="text-[11px] text-slate-500">Daily summaries are generated from your real records</span>
          </div>
        </div>
      )}
    </div>
  );
}
