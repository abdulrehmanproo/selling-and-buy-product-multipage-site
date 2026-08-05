import React from 'react';
import { Menu, Search, Gem, Layers, LogOut, User as UserIcon, LayoutDashboard, Inbox } from 'lucide-react';
import { ScreenMode } from '../types';

interface NavbarProps {
  currentScreen: ScreenMode;
  onSelectScreen: (screen: ScreenMode) => void;
  onOpenSearch: () => void;
  onOpenInbox?: () => void;
  inboxUnread?: number;
  isLoggedIn?: boolean;
  isAdmin?: boolean;
  userProfile?: { name?: string; email?: string; role?: string; avatar?: string } | null;
  onSignOut?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentScreen,
  onSelectScreen,
  onOpenSearch,
  onOpenInbox,
  inboxUnread = 0,
  isLoggedIn = false,
  isAdmin = false,
  userProfile = null,
  onSignOut
}) => {
  const [showScreenSwitcher, setShowScreenSwitcher] = React.useState(false);
  const [showProfileMenu, setShowProfileMenu] = React.useState(false);

  const userDisplayName = userProfile?.name || 'Luxe Member';
  const userInitials = userDisplayName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || 'LM';

  return (
    <>
      <header id="top-nav" className="fixed top-0 w-full z-50 bg-[#101415]/85 backdrop-blur-xl border-b border-[#464554]/20 flex justify-between items-center px-4 md:px-8 h-16 shadow-[0_8px_32px_0_rgba(0,0,0,0.3)] transition-all">
        {/* Left: Menu & Brand */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowScreenSwitcher(!showScreenSwitcher)}
            className="text-[#c0c1ff] hover:opacity-80 transition-opacity active:scale-95 duration-200 p-1.5 rounded-xl hover:bg-white/5 relative"
            title="Switch Screen Mockup View"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            onClick={() => onSelectScreen('home')}
            className="flex items-center gap-2 group"
          >
            <Gem className="w-6 h-6 text-[#c0c1ff] group-hover:scale-110 transition-transform" />
            <h1 className="font-display text-xl md:text-2xl font-bold tracking-tighter text-[#e0e3e5]">
              LuxeMobile
            </h1>
          </button>
        </div>

        {/* Center: Quick Nav Pills */}
        <div className="hidden md:flex items-center gap-1 bg-[#1d2022] border border-[#464554]/40 rounded-full p-1 text-xs font-medium">
          {([
            { screen: 'home', label: 'Home' },
            { screen: 'shop', label: 'Products' },
            ...(isAdmin ? [{ screen: 'admin', label: 'Admin' }] : []),
          ] as { screen: ScreenMode; label: string }[]).map(({ screen, label }) => (
            <button
              key={screen}
              onClick={() => onSelectScreen(screen)}
              className={`px-3.5 py-1 rounded-full transition-all ${currentScreen === screen
                ? 'bg-[#c0c1ff] text-[#1000a9] font-bold shadow-sm'
                : 'text-[#c7c4d7] hover:text-white'
                }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Right: Search & Auth */}
        <div className="flex items-center gap-3">
          {/* Search Button */}
          <button
            onClick={onOpenSearch}
            className="text-[#c7c4d7] hover:text-white hover:opacity-80 transition-opacity active:scale-95 duration-200 p-1.5 rounded-full hover:bg-white/5"
            title="Search Devices"
          >
            <Search className="w-5 h-5" />
          </button>

          {/* Inbox Button — user & admin, with unread badge */}
          {isLoggedIn && (
            <button
              onClick={() => onOpenInbox?.()}
              className="relative text-[#c7c4d7] hover:text-white hover:opacity-80 transition-opacity active:scale-95 duration-200 p-1.5 rounded-full hover:bg-white/5"
              title="Inbox — messages from customers"
            >
              <Inbox className="w-5 h-5" />
              {inboxUnread > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-[#ffb783] text-black text-[9px] font-bold flex items-center justify-center">
                  {inboxUnread}
                </span>
              )}
            </button>
          )}

          {/* Sign In Button — switches to the login screen */}
          {!isLoggedIn && (
            <button
              id="sign-in-btn"
              onClick={() => onSelectScreen('login')}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold transition-all duration-200 bg-[#c0c1ff] text-[#1000a9] border border-[#c0c1ff] hover:bg-[#8083ff] hover:text-white shadow-md active:scale-95 cursor-pointer"
              title="Sign In"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <span>Sign In</span>
            </button>
          )}

          {/* My Profile + Avatar menu — shown when signed in */}
          {isLoggedIn && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => onSelectScreen('profile')}
                className="hidden sm:flex items-center gap-2 bg-[#1d2022] border border-[#c0c1ff]/30 hover:border-[#c0c1ff] px-3 py-1 rounded-full text-xs transition-all cursor-pointer active:scale-95"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-[#e0e3e5] font-semibold text-xs">My Profile</span>
              </button>

              <div className="relative">
                <button
                  onClick={() => setShowProfileMenu(!showProfileMenu)}
                  className="w-9 h-9 rounded-full ring-2 ring-[#c0c1ff]/50 hover:ring-[#c0c1ff] transition-all cursor-pointer flex items-center justify-center bg-[#c0c1ff] text-[#1000a9] font-bold text-sm overflow-hidden"
                  title="Account Menu"
                >
                  {userProfile?.avatar ? (
                    <img
                      src={userProfile.avatar}
                      alt="Profile"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    userInitials
                  )}
                </button>

                {showProfileMenu && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setShowProfileMenu(false)}
                    />
                    <div className="absolute right-0 top-11 z-50 w-52 bg-[#1d2022] border border-[#464554]/50 shadow-2xl rounded-2xl p-2">
                      <div className="flex items-center gap-2 px-3 py-2 border-b border-[#464554]/30">
                        <div className="w-8 h-8 rounded-full bg-[#c0c1ff]/20 overflow-hidden flex items-center justify-center shrink-0">
                          {userProfile?.avatar ? (
                            <img src={userProfile.avatar} alt="Profile" className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-[10px] font-bold text-[#c0c1ff]">{userInitials}</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-white truncate">{userDisplayName}</p>
                          <p className="text-xs text-[#c0c1ff] truncate">{userProfile?.email || ''}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => { setShowProfileMenu(false); onSelectScreen('profile'); }}
                        className="w-full flex items-center gap-2 px-3 py-2 mt-1 rounded-xl text-sm text-[#e0e3e5] hover:bg-[#c0c1ff]/10 hover:text-[#c0c1ff] transition-colors cursor-pointer"
                      >
                        <UserIcon className="w-4 h-4" /> View Profile
                      </button>
                      {isAdmin && (
                        <button
                          onClick={() => { setShowProfileMenu(false); onSelectScreen('admin'); }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-[#e0e3e5] hover:bg-[#c0c1ff]/10 hover:text-[#c0c1ff] transition-colors cursor-pointer"
                        >
                          <LayoutDashboard className="w-4 h-4" /> Admin Dashboard
                        </button>
                      )}
                      <button
                        onClick={() => { setShowProfileMenu(false); onSignOut?.(); }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" /> Sign Out
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

        </div>
      </header>

      {/* Screen Switcher Drawer */}
      {showScreenSwitcher && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs"
          onClick={() => setShowScreenSwitcher(false)}
        >
          <div
            className="absolute top-16 left-4 w-72 bg-[#1d2022] border border-[#464554]/50 rounded-2xl p-4 shadow-2xl space-y-3 animate-in fade-in slide-in-from-top-3 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-[#464554]/30">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#bec6e0] flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#c0c1ff]" />
                Screens
              </span>
              <button onClick={() => setShowScreenSwitcher(false)} className="text-xs text-[#c0c1ff] hover:underline">
                Close
              </button>
            </div>

            <div className="space-y-1">
              {([
                { screen: 'home' as ScreenMode, label: '1. Marketplace (Home)' },
                { screen: 'shop' as ScreenMode, label: '2. Collection (Shop & Filters)' },
                { screen: 'product-detail' as ScreenMode, label: '3. Product Detail & Seller Chat' },
                { screen: 'profile' as ScreenMode, label: '4. My Profile & Orders' },
                { screen: 'wishlist' as ScreenMode, label: '5. Wishlist' },
                ...(isAdmin ? [{ screen: 'admin' as ScreenMode, label: '6. Admin Dashboard' }] : []),
              ]).map(({ screen, label }) => (
                <button
                  key={screen}
                  onClick={() => { onSelectScreen(screen); setShowScreenSwitcher(false); }}
                  className={`w-full text-left px-3 py-2.5 rounded-xl font-medium text-sm flex items-center justify-between transition-colors ${currentScreen === screen
                    ? 'bg-[#c0c1ff]/15 text-[#c0c1ff] border border-[#c0c1ff]/30'
                    : 'text-[#e0e3e5] hover:bg-white/5'
                    }`}
                >
                  <span>{label}</span>
                  {currentScreen === screen && <span className="w-2 h-2 rounded-full bg-[#c0c1ff]" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
