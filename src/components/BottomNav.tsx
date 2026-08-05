import React from 'react';
import { Home, Store, Heart, User } from 'lucide-react';
import { ScreenMode } from '../types';

interface BottomNavProps {
  currentScreen: ScreenMode;
  onSelectScreen: (screen: ScreenMode) => void;
  wishlistCount: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  currentScreen,
  onSelectScreen,
  wishlistCount
}) => {
  // If we are in login mode or viewing full product checkout, we can still show or hide as needed,
  // but let's make it always accessible or hide on login screen per mockup
  if (currentScreen === 'login' || currentScreen === 'admin') return null;

  return (
    <nav className="fixed bottom-0 w-full z-40 rounded-t-lg bg-[#1d2022]/80 backdrop-blur-xl border-t border-[#464554]/20 shadow-[0_-10px_40px_rgba(0,0,0,0.5)] flex justify-around items-center h-20 pb-1 px-4">
      {/* Home Tab */}
      <button
        onClick={() => onSelectScreen('home')}
        className={`flex flex-col items-center justify-center transition-all duration-200 ease-out active:scale-90 ${
          currentScreen === 'home'
            ? 'text-[#c0c1ff] font-bold bg-[#c0c1ff]/10 rounded-xl px-4 py-1.5 shadow-xs'
            : 'text-[#c7c4d7]/70 hover:text-[#c0c1ff]'
        }`}
      >
        <Home className="w-5 h-5 mb-0.5" />
        <span className="text-xs font-medium">Home</span>
      </button>

      {/* Shop Tab */}
      <button
        onClick={() => onSelectScreen('shop')}
        className={`flex flex-col items-center justify-center transition-all duration-200 ease-out active:scale-90 ${
          currentScreen === 'shop'
            ? 'text-[#c0c1ff] font-bold bg-[#c0c1ff]/10 rounded-xl px-4 py-1.5 shadow-xs'
            : 'text-[#c7c4d7]/70 hover:text-[#c0c1ff]'
        }`}
      >
        <Store className="w-5 h-5 mb-0.5" />
        <span className="text-xs font-medium">Shop</span>
      </button>

      {/* Wishlist Tab */}
      <button
        onClick={() => onSelectScreen('wishlist')}
        className={`flex flex-col items-center justify-center transition-all duration-200 ease-out active:scale-90 relative ${
          currentScreen === 'wishlist'
            ? 'text-[#c0c1ff] font-bold bg-[#c0c1ff]/10 rounded-xl px-4 py-1.5 shadow-xs'
            : 'text-[#c7c4d7]/70 hover:text-[#c0c1ff]'
        }`}
      >
        <div className="relative">
          <Heart className="w-5 h-5 mb-0.5" />
          {wishlistCount > 0 && (
            <span className="absolute -top-1 -right-2 bg-[#ffb783] text-[#452000] text-[9px] font-bold w-3.5 h-3.5 rounded-full flex items-center justify-center">
              {wishlistCount}
            </span>
          )}
        </div>
        <span className="text-xs font-medium">Wishlist</span>
      </button>

      {/* Profile Tab */}
      <button
        onClick={() => onSelectScreen('profile')}
        className={`flex flex-col items-center justify-center transition-all duration-200 ease-out active:scale-90 ${
          currentScreen === 'profile'
            ? 'text-[#c0c1ff] font-bold bg-[#c0c1ff]/10 rounded-xl px-4 py-1.5 shadow-xs'
            : 'text-[#c7c4d7]/70 hover:text-[#c0c1ff]'
        }`}
      >
        <User className="w-5 h-5 mb-0.5" />
        <span className="text-xs font-medium">Profile</span>
      </button>
    </nav>
  );
};
