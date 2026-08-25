import React from 'react';
import { Bell, Volume2, VolumeX, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useRestaurant } from '../../context/RestaurantContext';

interface NotificationBannerProps {
  onViewOrders: () => void;
}

export const NotificationBanner: React.FC<NotificationBannerProps> = ({ onViewOrders }) => {
  const { isAdmin } = useAuth();
  const { latestNotification, clearNotification, isSoundEnabled, setIsSoundEnabled } = useRestaurant();

  if (!latestNotification) return null;

  return (
    <aside
      aria-label="Order Notifications"
      className="fixed bottom-6 right-6 z-50 max-w-sm w-full bg-[#181818] border-2 border-amber-500 rounded-2xl shadow-2xl p-4 text-white animate-in slide-in-from-bottom-5 duration-300"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500 flex items-center justify-center text-black shadow-lg shadow-amber-500/30 shrink-0">
            <Bell className="w-5 h-5 animate-bounce" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white">{latestNotification.title}</h4>
            <p className="text-xs text-zinc-300 mt-0.5">{latestNotification.message}</p>
          </div>
        </div>

        <button
          onClick={clearNotification}
          className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between">
        <button
          onClick={() => setIsSoundEnabled(!isSoundEnabled)}
          className="text-xs text-zinc-400 hover:text-amber-400 flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          {isSoundEnabled ? <Volume2 className="w-3.5 h-3.5 text-amber-400" /> : <VolumeX className="w-3.5 h-3.5" />}
          {isSoundEnabled ? 'Chime Active' : 'Chime Muted'}
        </button>

        <button
          onClick={() => {
            clearNotification();
            onViewOrders();
          }}
          className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold transition-all cursor-pointer shadow-md"
        >
          {isAdmin ? 'View in Dashboard' : 'View My Orders'}
        </button>
      </div>
    </aside>
  );
};
