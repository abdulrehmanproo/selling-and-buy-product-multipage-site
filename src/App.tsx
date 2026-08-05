import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  Heart,
  Search,
  Star,
  Check,
  ArrowRight,
  ShieldCheck,
  Truck,
  RotateCcw,
  Zap,
  SlidersHorizontal,
  X,
  Sparkles,
  Headphones,
  Smartphone,
  Watch,
  BatteryCharging,
  Grid,
  Lock,
  MapPin,
  Phone,
  MessageCircle,
  Loader2,
  PackageSearch,
  BadgeCheck,
  LayoutDashboard,
  Send,
  Inbox
} from 'lucide-react';
import { Navbar } from './components/Navbar';
import { BottomNav } from './components/BottomNav';
import { PhoneCanvasHero } from './components/PhoneCanvasHero';
import { ProductCard } from './components/ProductCard';
import { InboxDrawer } from './components/InboxDrawer';
import { ScreenMode, Product, ProductFinish } from './types';
import { normalizeProduct } from './utils/normalize';
import { productApi, authApi, messageApi, getStoredToken, removeStoredToken } from './services/api';
import SignInPage from './pages/SignInPage';
import SignUpPage from './pages/SignUpPage';
import ProfilePage from './pages/ProfilePage';
import AdminPanel from './pages/AdminPanel';

// ============================================================================
// Helpers
// ============================================================================

const buildWhatsAppLink = (product: Product): string => {
  const phone = (product.seller?.phone || '').replace(/\D/g, '');
  const msg = `Hello, I'm interested in this product: ${product.name}. Is it still available?`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
};

const categoryIcon = (category: string) => {
  switch (category) {
    case 'smartphones': return Smartphone;
    case 'audio': return Headphones;
    case 'watches': return Watch;
    case 'accessories': return BatteryCharging;
    default: return Grid;
  }
};

const EmptyCatalogState: React.FC<{ title?: string; subtitle?: string }> = ({
  title = 'No products found.',
  subtitle = 'Products added by the admin will appear here instantly.'
}) => (
  <div className="text-center py-20 bg-[#1d2022]/40 rounded-3xl border border-[#464554]/30">
    <PackageSearch className="w-12 h-12 text-[#c7c4d7]/40 mx-auto mb-3" />
    <p className="text-xl font-bold text-white">{title}</p>
    <p className="text-sm text-[#c7c4d7] mt-1">{subtitle}</p>
  </div>
);

// ============================================================================
// App
// ============================================================================

export default function App() {
  // Navigation & Screen State
  const [currentScreen, setCurrentScreen] = useState<ScreenMode>('home');
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);

  // Catalog data — populated exclusively from the Express backend.
  const [allProductsList, setAllProductsList] = useState<Product[]>([]);
  const [catalogLoading, setCatalogLoading] = useState<boolean>(true);
  const [backendOnline, setBackendOnline] = useState<boolean>(false);

  // Home Page Selected Category Filter State
  const [homeCategoryFilter, setHomeCategoryFilter] = useState<string>('all');

  // Wishlist State
  const [wishlist, setWishlist] = useState<string[]>([]);

  // Modals & Overlay Drawers State
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);

  // Shop Filters State
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedBrand, setSelectedBrand] = useState<string>('All');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Product Detail Selection State
  const [selectedFinish, setSelectedFinish] = useState<ProductFinish | null>(null);
  const [selectedStorage, setSelectedStorage] = useState<string>('Default');
  const [selectedImageIndex, setSelectedImageIndex] = useState<number>(0);

  // ── Local Auth State (Express Backend JWT) ─────────
  const [userProfile, setUserProfile] = useState<{ _id?: string; name: string; email: string; role?: string; avatar?: string } | null>(null);
  const [authScreen, setAuthScreen] = useState<'signin' | 'signup'>('signin');

  // ── Chat with Owner (Message button → admin inbox, admin replies here) ──
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatForProduct, setChatForProduct] = useState<Product | null>(null);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatText, setChatText] = useState('');
  const [chatSending, setChatSending] = useState(false);
  const [chatError, setChatError] = useState('');

  // ── Global Inbox (navbar button — user & admin) ──
  const [isInboxOpen, setIsInboxOpen] = useState(false);
  const [inboxUnread, setInboxUnread] = useState(0);

  const refreshInboxUnread = useCallback(() => {
    if (!getStoredToken()) return;
    messageApi
      .getUnreadCount()
      .then(res => setInboxUnread(res?.count || 0))
      .catch(() => {});
  }, []);

  const loadChat = useCallback(() => {
    if (!chatForProduct) return;
    // Only show the loading spinner on the very first load — polling
    // updates must not flicker the conversation (looks like a reload).
    setChatMessages(prev => {
      if (prev.length === 0) setChatLoading(true);
      return prev;
    });
    messageApi
      .getMine(chatForProduct.id)
      .then(res => {
        if (res.success && Array.isArray(res.data)) setChatMessages(res.data);
      })
      .catch(() => {})
      .finally(() => setChatLoading(false));
  }, [chatForProduct]);

  // Load conversation on open + poll every 5s so admin replies appear live
  useEffect(() => {
    if (!isChatOpen) return;
    loadChat();
    const timer = setInterval(loadChat, 5000);
    return () => clearInterval(timer);
  }, [isChatOpen, loadChat]);

  const openChat = (product: Product) => {
    if (!isLoggedIn) {
      setCurrentScreen('login');
      return;
    }
    setChatForProduct(product);
    setChatText('');
    setChatError('');
    setIsChatOpen(true);
  };

  const sendChat = async () => {
    const text = chatText.trim();
    if (!text || !chatForProduct) return;
    setChatSending(true);
    setChatError('');
    try {
      let res;
      if (isAdmin) {
        // Admin chatting from a product: reply to the customer's latest
        // message about this product so it lands in THEIR chat (not an
        // orphan message that only the admin sees).
        const conv = await messageApi.getMine(chatForProduct.id);
        const customerMsg = (conv?.data || []).find(m => m.from?.role !== 'admin');
        if (customerMsg) {
          res = await messageApi.reply(customerMsg._id, text);
        } else {
          res = await messageApi.send({
            message: text,
            subject: `Interested in: ${chatForProduct.name}`,
            productId: chatForProduct.id,
            productName: chatForProduct.name
          });
        }
      } else {
        res = await messageApi.send({
          message: text,
          subject: `Interested in: ${chatForProduct.name}`,
          productId: chatForProduct.id,
          productName: chatForProduct.name
        });
      }
      if (res.success && res.data) {
        setChatMessages(prev => [res.data, ...prev]);
        setChatText('');
        refreshInboxUnread();
      }
    } catch (err: any) {
      setChatError(err?.message || 'Failed to send message');
    } finally {
      setChatSending(false);
    }
  };

  // Simple logged in check
  const isLoggedIn = !!userProfile;
  const isAdmin = userProfile?.role === 'admin';

  // Poll unread badge every 10s while signed in
  useEffect(() => {
    if (!isLoggedIn) {
      setInboxUnread(0);
      return;
    }
    refreshInboxUnread();
    const timer = setInterval(refreshInboxUnread, 10000);
    return () => clearInterval(timer);
  }, [isLoggedIn, refreshInboxUnread]);

  // ── Catalog refresh (single source of truth from backend) ─────────
  const refreshCatalog = useCallback(() => {
    setCatalogLoading(true);
    productApi
      .getProducts({ limit: 200 })
      .then(res => {
        if (res.success && Array.isArray(res.data)) {
          setAllProductsList(res.data.map(normalizeProduct));
          setBackendOnline(true);
        }
      })
      .catch(() => {
        setAllProductsList([]);
        setBackendOnline(false);
      })
      .finally(() => setCatalogLoading(false));
  }, []);

  // Fetch logged in profile from local Express backend if token present
  useEffect(() => {
    if (getStoredToken()) {
      authApi.getProfile()
        .then(res => {
          if (res.success && res.data) {
            setUserProfile(res.data);
          }
        })
        .catch(() => {
          removeStoredToken();
          setUserProfile(null);
        });
    }
  }, []);

  // Initial catalog load — no static/demo fallback, backend only.
  useEffect(() => {
    refreshCatalog();
  }, [refreshCatalog]);

  // Silent re-fetch when returning to home/shop so products added from
  // any device (or the admin panel) show up immediately without flicker.
  // Also polls every 15s while on those screens so new products appear
  // even if the admin adds them from another device/browser.
  useEffect(() => {
    if (currentScreen !== 'home' && currentScreen !== 'shop') return;
    const fetchSilent = () => {
      productApi
        .getProducts({ limit: 200 })
        .then(res => {
          if (res.success && Array.isArray(res.data)) {
            setAllProductsList(res.data.map(normalizeProduct));
            setBackendOnline(true);
          }
        })
        .catch(() => setBackendOnline(false));
    };
    fetchSilent();
    const timer = setInterval(fetchSilent, 15000);
    return () => clearInterval(timer);
  }, [currentScreen]);

  // Auth success callback (called from SignInPage / SignUpPage)
  const handleAuthSuccess = (userData: { _id?: string; name: string; email: string; role?: string; avatar?: string }) => {
    setUserProfile(userData);
    setAuthScreen('signin');
    setCurrentScreen(userData.role === 'admin' ? 'admin' : 'home');
  };

  // Sign out
  const handleSignOut = () => {
    removeStoredToken();
    setUserProfile(null);
    setCurrentScreen('home');
  };

  // Profile update handler
  const handleProfileUpdate = async (data: { name?: string; avatar?: string }) => {
    try {
      const res = await authApi.updateProfile(data);
      if (res.success && res.data) {
        setUserProfile(res.data);
      }
    } catch (err) {
      console.error('[Profile Update]', err);
    }
  };

  // Wishlist Handlers
  const toggleWishlist = (productId: string) => {
    setWishlist(prev =>
      prev.includes(productId) ? prev.filter(id => id !== productId) : [...prev, productId]
    );
  };

  // Dynamic filter options derived from the live catalog
  const availableBrands = useMemo(
    () => ['All', ...Array.from(new Set(allProductsList.map(p => p.brand).filter(Boolean)))],
    [allProductsList]
  );

  const availableCategories = useMemo(
    () => Array.from(new Set(allProductsList.map(p => p.category).filter(Boolean))),
    [allProductsList]
  );

  // Filtered Products for Shop View
  const filteredProducts = useMemo(() => {
    return allProductsList.filter(product => {
      const matchesSearch =
        searchQuery === '' ||
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.brand.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (product.keywords || []).some(k => k.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesBrand = selectedBrand === 'All' || product.brand === selectedBrand;
      const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory;

      return matchesSearch && matchesBrand && matchesCategory;
    });
  }, [allProductsList, searchQuery, selectedBrand, selectedCategory]);

  // Home Page Products Filtered by Category Tabs
  const homeFilteredProducts = useMemo(() => {
    if (homeCategoryFilter === 'all') return allProductsList;
    return allProductsList.filter(p => p.category === homeCategoryFilter);
  }, [allProductsList, homeCategoryFilter]);

  // ── Live Search Overlay (queries the backend, admin-added products only) ──
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [searching, setSearching] = useState<boolean>(false);

  useEffect(() => {
    if (!isSearchOpen) return;
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    const timer = window.setTimeout(() => {
      productApi
        .getProducts({ search: q, limit: 8 })
        .then(res => setSearchResults(Array.isArray(res.data) ? res.data.map(normalizeProduct) : []))
        .catch(() => setSearchResults([]))
        .finally(() => setSearching(false));
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchQuery, isSearchOpen]);

  // Open Product Details
  const handleSelectProduct = (product: Product) => {
    setActiveProduct(product);
    setSelectedFinish(product.finishes[0]);
    setSelectedStorage(product.storageOptions[0] || 'Default');
    setSelectedImageIndex(0);
    setCurrentScreen('product-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const sellerName = activeProduct?.seller?.name || 'LuxeMobile Seller';
  const sellerPhone = activeProduct?.seller?.phone || '';
  const sellerInitials = sellerName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || 'SE';

  return (
    <div className="min-h-screen bg-[#101415] text-[#e0e3e5] font-body selection:bg-[#c0c1ff]/30 pb-24">
      {/* Top Fixed Header */}
      <Navbar
        currentScreen={currentScreen}
        onSelectScreen={setCurrentScreen}
        onOpenSearch={() => setIsSearchOpen(true)}
        onOpenInbox={() => setIsInboxOpen(true)}
        inboxUnread={inboxUnread}
        isLoggedIn={isLoggedIn}
        isAdmin={isAdmin}
        userProfile={userProfile}
        onSignOut={handleSignOut}
      />

      {/* Main Content Router View */}
      <main className="pt-20 px-4 md:px-8 max-w-7xl mx-auto space-y-12">
        {/* Backend offline banner */}
        {!backendOnline && !catalogLoading && (
          <div className="flex items-start gap-3 px-4 py-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/40 text-amber-400 text-sm">
            <span className="mt-0.5 w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0" />
            <div>
              <p className="font-bold">Backend not reachable</p>
              <p className="text-xs text-amber-200/80">
                Start the full app with <code className="bg-black/40 px-1.5 py-0.5 rounded">npm run dev</code> (runs backend on :5000 + website on :3000 together). Your products and login will then work here.
              </p>
            </div>
          </div>
        )}

        {/* ========================================== */}
        {/* 1. HOME SCREEN VIEW */}
        {/* ========================================== */}
        {currentScreen === 'home' && (
          <div className="space-y-14 animate-in fade-in duration-300">
            {/* Live Product Deals Hero */}
            <PhoneCanvasHero onExplore={() => setCurrentScreen('shop')} products={allProductsList} />

            {/* Value Propositions / Badges */}
            <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-[#1d2022]/60 border border-[#464554]/30 flex items-center gap-3 shadow-md">
                <div className="p-3 rounded-xl bg-[#c0c1ff]/10 text-[#c0c1ff]">
                  <Truck className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Trusted Marketplace</h4>
                  <p className="text-xs text-[#c7c4d7]/70">New & used devices listed by sellers</p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#1d2022]/60 border border-[#464554]/30 flex items-center gap-3 shadow-md">
                <div className="p-3 rounded-xl bg-[#c0c1ff]/10 text-[#c0c1ff]">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Verified Sellers</h4>
                  <p className="text-xs text-[#c7c4d7]/70">Contact directly via WhatsApp</p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#1d2022]/60 border border-[#464554]/30 flex items-center gap-3 shadow-md">
                <div className="p-3 rounded-xl bg-[#c0c1ff]/10 text-[#c0c1ff]">
                  <RotateCcw className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Negotiable Prices</h4>
                  <p className="text-xs text-[#c7c4d7]/70">Message sellers directly</p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#1d2022]/60 border border-[#464554]/30 flex items-center gap-3 shadow-md">
                <div className="p-3 rounded-xl bg-[#c0c1ff]/10 text-[#c0c1ff]">
                  <Zap className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Live Listings</h4>
                  <p className="text-xs text-[#c7c4d7]/70">Updated in real time by admins</p>
                </div>
              </div>
            </section>

            {/* INTERACTIVE CATEGORY QUICK FILTER BAR */}
            <section className="bg-[#1d2022]/80 border border-[#464554]/40 rounded-2xl p-3 flex items-center justify-between overflow-x-auto hide-scrollbar gap-2">
              <span className="text-xs font-bold uppercase text-[#c0c1ff] tracking-wider px-3 whitespace-nowrap hidden sm:inline-block">
                Browse Catalog:
              </span>
              <span className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${backendOnline ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400'}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${backendOnline ? 'bg-emerald-400' : 'bg-amber-400'} animate-pulse`} />
                {backendOnline ? 'Backend Connected' : 'Offline'}
              </span>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  onClick={() => setHomeCategoryFilter('all')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
                    homeCategoryFilter === 'all'
                      ? 'bg-[#c0c1ff] text-[#1000a9] shadow-md'
                      : 'bg-[#101415] text-[#c7c4d7] hover:text-white border border-[#464554]/30'
                  }`}
                >
                  <Grid className="w-3.5 h-3.5" />
                  All Products ({allProductsList.length})
                </button>

                {availableCategories.map(cat => {
                  const Icon = categoryIcon(cat);
                  return (
                    <button
                      key={cat}
                      onClick={() => setHomeCategoryFilter(cat)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap capitalize ${
                        homeCategoryFilter === cat
                          ? 'bg-[#c0c1ff] text-[#1000a9] shadow-md'
                          : 'bg-[#101415] text-[#c7c4d7] hover:text-white border border-[#464554]/30'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {cat} ({allProductsList.filter(p => p.category === cat).length})
                    </button>
                  );
                })}
              </div>
            </section>

            {/* PRODUCT GRID */}
            {catalogLoading ? (
              <div className="flex items-center justify-center py-24 text-[#c7c4d7]">
                <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading products...
              </div>
            ) : allProductsList.length === 0 ? (
              <EmptyCatalogState />
            ) : (
              <section className="space-y-6">
                <div className="flex justify-between items-end">
                  <div>
                    <span className="text-xs uppercase font-bold text-[#c0c1ff] tracking-widest flex items-center gap-1.5 mb-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      {homeCategoryFilter === 'all' ? 'Latest Listings' : homeCategoryFilter}
                    </span>
                    <h2 className="text-2xl md:text-3xl font-bold font-display text-white">
                      {homeCategoryFilter === 'all' ? 'All Products' : `${homeCategoryFilter.charAt(0).toUpperCase()}${homeCategoryFilter.slice(1)}`} ({homeFilteredProducts.length})
                    </h2>
                  </div>
                  <button
                    onClick={() => setCurrentScreen('shop')}
                    className="text-sm text-[#c0c1ff] hover:underline flex items-center gap-1 font-medium"
                  >
                    Explore Shop <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {homeFilteredProducts.length === 0 ? (
                  <EmptyCatalogState title="No products found." subtitle="No items in this category yet." />
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    {homeFilteredProducts.map(product => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        inWishlist={wishlist.includes(product.id)}
                        onSelect={handleSelectProduct}
                        onToggleWishlist={toggleWishlist}
                      />
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* VIP RESERVE PROMOTIONAL BANNER */}
            <section className="rounded-3xl bg-gradient-to-r from-[#1d2022] via-[#2a2d38] to-[#101415] border border-[#c0c1ff]/30 p-8 md:p-12 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-8">
              <div className="space-y-3 max-w-xl">
                <span className="px-3 py-1 rounded-full bg-[#c0c1ff]/20 text-[#c0c1ff] text-xs font-bold uppercase tracking-wider">
                  Sell With Us
                </span>
                <h2 className="text-2xl md:text-4xl font-extrabold font-display text-white">
                  Have a device to sell? We'll list it for you.
                </h2>
                <p className="text-sm text-[#c7c4d7]">
                  Contact us through the admin panel to publish your listing and reach buyers instantly with WhatsApp chat.
                </p>
              </div>

              <button
                onClick={() => setCurrentScreen(isAdmin ? 'admin' : 'login')}
                className="bg-[#c0c1ff] text-[#1000a9] px-8 py-4 rounded-2xl font-bold text-sm hover:bg-[#8083ff] hover:text-white transition-all shadow-xl shadow-[#c0c1ff]/20 whitespace-nowrap active:scale-95"
              >
                {isAdmin ? 'Open Admin Panel' : 'Sign In to Your Account'}
              </button>
            </section>
          </div>
        )}

        {/* ========================================== */}
        {/* 2. SHOP / COLLECTION SCREEN VIEW */}
        {/* ========================================== */}
        {currentScreen === 'shop' && (
          <div className="space-y-8 animate-in fade-in duration-300">
            {/* Header & Filter Controls */}
            <div className="bg-[#1d2022]/90 border border-[#464554]/40 rounded-3xl p-6 shadow-xl space-y-6">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h2 className="text-2xl md:text-3xl font-bold font-display text-white">
                    Explore Collection
                  </h2>
                  <p className="text-sm text-[#c7c4d7]">
                    {allProductsList.length} listing(s) — updated live from the database.
                  </p>
                </div>

                {/* Search Bar Input */}
                <div className="relative w-full md:w-72">
                  <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-[#c7c4d7]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Search by name, brand, keywords..."
                    className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#101415] border border-[#464554]/50 text-sm text-white focus:border-[#c0c1ff] outline-none"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-3 text-xs text-[#c7c4d7] hover:text-white"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {/* Brand Pills (dynamic) */}
              <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar pb-1">
                <span className="text-xs text-[#c7c4d7] font-semibold uppercase tracking-wider mr-2 flex items-center gap-1">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#c0c1ff]" /> Brand:
                </span>
                {availableBrands.map(brand => (
                  <button
                    key={brand}
                    onClick={() => setSelectedBrand(brand)}
                    className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all ${
                      selectedBrand === brand
                        ? 'bg-[#c0c1ff] text-[#1000a9] font-bold shadow-md'
                        : 'bg-[#101415] text-[#c7c4d7] hover:text-white border border-[#464554]/30'
                    }`}
                  >
                    {brand}
                  </button>
                ))}
              </div>

              {/* Category & Price slider */}
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pt-4 border-t border-[#464554]/30">
                <div className="flex items-center gap-2 overflow-x-auto hide-scrollbar">
                  {['all', ...availableCategories].map(cat => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1 rounded-lg text-xs capitalize transition-colors ${
                        selectedCategory === cat
                          ? 'bg-[#c0c1ff]/20 text-[#c0c1ff] font-bold border border-[#c0c1ff]/40'
                          : 'text-[#c7c4d7]/70 hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

              </div>
            </div>

            {/* Product Grid Results */}
            {filteredProducts.length === 0 ? (
              <EmptyCatalogState
                title="No products found."
                subtitle={
                  allProductsList.length === 0
                    ? 'The catalog is empty. Products added by the admin will appear here.'
                    : 'Try adjusting your search query or filter options.'
                }
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {filteredProducts.map(product => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    inWishlist={wishlist.includes(product.id)}
                    onSelect={handleSelectProduct}
                    onToggleWishlist={toggleWishlist}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ========================================== */}
        {/* 3. PRODUCT DETAIL SCREEN VIEW */}
        {/* ========================================== */}
        {currentScreen === 'product-detail' && activeProduct && (
          <div className="space-y-12 animate-in fade-in duration-300">
            {/* Breadcrumb Back Action */}
            <button
              onClick={() => setCurrentScreen('shop')}
              className="text-xs text-[#c0c1ff] hover:underline flex items-center gap-1 font-medium"
            >
              ← Back to Collection
            </button>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 bg-[#1d2022]/80 border border-[#464554]/40 rounded-3xl p-6 md:p-10 shadow-2xl">
              {/* Left Column: Image Viewer */}
              <div className="space-y-4">
                <div className="h-80 md:h-[420px] rounded-2xl bg-[#101415] border border-[#464554]/30 flex items-center justify-center p-6 relative overflow-hidden">
                  <img
                    src={activeProduct.images[selectedImageIndex] || activeProduct.image}
                    alt={activeProduct.name}
                    className="max-h-full max-w-full object-contain drop-shadow-[0_20px_40px_rgba(0,0,0,0.8)]"
                  />
                  {activeProduct.status === 'sold' && (
                    <span className="absolute top-4 left-4 bg-[#ffb783] text-[#452000] text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                      Sold
                    </span>
                  )}
                </div>

                {/* Thumbnails */}
                {activeProduct.images.length > 1 && (
                  <div className="flex items-center gap-3 overflow-x-auto">
                    {activeProduct.images.map((img, idx) => (
                      <button
                        key={idx}
                        onClick={() => setSelectedImageIndex(idx)}
                        className={`w-20 h-20 rounded-xl bg-[#101415] border p-2 flex items-center justify-center transition-all ${
                          selectedImageIndex === idx
                            ? 'border-[#c0c1ff] ring-2 ring-[#c0c1ff]/30 scale-105'
                            : 'border-[#464554]/40 opacity-60 hover:opacity-100'
                        }`}
                      >
                        <img src={img} alt="thumb" className="max-h-full object-contain" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Right Column: Product Info & Purchase Options */}
              <div className="space-y-6 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-xs uppercase font-bold text-[#c0c1ff] tracking-widest">
                        {activeProduct.brand} • {activeProduct.category} • {activeProduct.condition}
                      </span>
                      <h1 className="text-3xl md:text-4xl font-bold font-display text-white mt-1">
                        {activeProduct.name}
                      </h1>
                    </div>
                    <button
                      onClick={() => toggleWishlist(activeProduct.id)}
                      className={`p-3 rounded-full border border-[#464554]/30 ${
                        wishlist.includes(activeProduct.id)
                          ? 'bg-[#ffb783]/20 text-[#ffb783]'
                          : 'bg-[#101415] text-[#c7c4d7] hover:text-white'
                      }`}
                    >
                      <Heart className={`w-5 h-5 ${wishlist.includes(activeProduct.id) ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  {/* Price */}
                  <div className="mt-4 flex items-baseline gap-3">
                    <span className="text-3xl font-bold text-white">${activeProduct.price}</span>
                    {activeProduct.originalPrice && (
                      <span className="text-sm text-[#c7c4d7]/60 line-through">
                        ${activeProduct.originalPrice}
                      </span>
                    )}
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      activeProduct.status === 'sold'
                        ? 'bg-[#ffb783]/15 text-[#ffb783]'
                        : 'bg-emerald-500/15 text-emerald-400'
                    }`}>
                      {activeProduct.status === 'sold' ? 'Sold' : 'Available'}
                    </span>
                  </div>

                  <p className="text-sm text-[#c7c4d7] mt-4 leading-relaxed">
                    {activeProduct.description}
                  </p>

                  {/* ── Seller Card: WhatsApp / Call / Message ── */}
                  <div className="mt-6 rounded-2xl bg-[#101415]/80 border border-[#464554]/30 p-5 space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-full bg-[#c0c1ff]/20 text-[#c0c1ff] font-bold flex items-center justify-center text-sm shrink-0">
                        {sellerInitials}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-white flex items-center gap-1.5 truncate">
                          {sellerName}
                          <BadgeCheck className="w-4 h-4 text-[#c0c1ff] shrink-0" />
                        </p>
                        <p className="text-xs text-[#c7c4d7] flex items-center gap-1 truncate">
                          <MapPin className="w-3 h-3 shrink-0" />
                          {activeProduct.location || 'Location not specified'}
                        </p>
                      </div>
                    </div>

                    {sellerPhone && (
                      <p className="text-xs text-[#c7c4d7]">
                        Phone: <span className="text-white font-semibold">{sellerPhone}</span>
                      </p>
                    )}

                    <div className="grid grid-cols-3 gap-2">
                      <a
                        href={buildWhatsAppLink(activeProduct)}
                        target="_blank"
                        rel="noreferrer"
                        className="flex flex-col items-center justify-center gap-1 py-3 rounded-xl bg-[#25D366] text-white text-xs font-bold hover:bg-[#1fb457] transition-all active:scale-95"
                        title="Chat on WhatsApp"
                      >
                        <MessageCircle className="w-4 h-4" />
                        WhatsApp
                      </a>
                      <a
                        href={`tel:${sellerPhone}`}
                        className={`flex flex-col items-center justify-center gap-1 py-3 rounded-xl text-xs font-bold transition-all active:scale-95 ${
                          sellerPhone
                            ? 'bg-[#c0c1ff] text-[#1000a9] hover:bg-[#8083ff] hover:text-white'
                            : 'bg-[#1d2022] text-[#c7c4d7]/50 border border-[#464554]/30 cursor-not-allowed pointer-events-none'
                        }`}
                        title={sellerPhone ? 'Call the seller' : 'No phone number available'}
                      >
                        <Phone className="w-4 h-4" />
                        Call
                      </a>
                      <button
                        type="button"
                        onClick={() => openChat(activeProduct)}
                        className="flex flex-col items-center justify-center gap-1 py-3 rounded-xl bg-[#101415] border border-[#464554]/40 text-[#c7c4d7] text-xs font-bold hover:border-[#c0c1ff]/60 hover:text-[#c0c1ff] transition-all active:scale-95"
                        title="Chat with the owner — messages go to the admin inbox and replies come back here"
                      >
                        <MessageCircle className="w-4 h-4" />
                        Message
                      </button>
                    </div>
                  </div>

                  {/* Storage Options */}
                  {activeProduct.storageOptions && activeProduct.storageOptions.length > 0 && (
                    <div className="mt-6 space-y-2">
                      <label className="text-xs font-semibold uppercase text-[#c7c4d7] tracking-wider">
                        Storage Capacity / Option
                      </label>
                      <div className="grid grid-cols-4 gap-2">
                        {activeProduct.storageOptions.map(option => (
                          <button
                            key={option}
                            onClick={() => setSelectedStorage(option)}
                            className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                              selectedStorage === option
                                ? 'bg-[#c0c1ff] text-[#1000a9] border-[#c0c1ff]'
                                : 'bg-[#101415] text-[#c7c4d7] border-[#464554]/40 hover:border-white'
                            }`}
                          >
                            {option}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Highlights Grid */}
                  {activeProduct.specs.length > 0 && (
                    <div className="grid grid-cols-2 gap-3 mt-6 pt-6 border-t border-[#464554]/30">
                      {activeProduct.specs.map((spec, i) => (
                        <div key={i} className="p-3 rounded-xl bg-[#101415]/60 border border-[#464554]/20">
                          <span className="text-xs font-bold text-white block">{spec.title}</span>
                          <span className="text-[11px] text-[#c7c4d7]/70 block">{spec.subtitle}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================== */}
        {/* 4. ADMIN DASHBOARD SCREEN VIEW */}
        {/* ========================================== */}
        {currentScreen === 'admin' && (
          <AdminPanel
            isAdmin={isAdmin}
            userProfile={userProfile}
            onGoSignIn={() => setCurrentScreen('login')}
            onProductsChanged={refreshCatalog}
          />
        )}

        {/* ========================================== */}
        {/* 5. SECURE LOGIN SCREEN VIEW */}
        {/* ========================================== */}
        {currentScreen === 'login' && (
          <div className="max-w-md mx-auto py-8 animate-in fade-in duration-300">
            {isLoggedIn ? (
              <div className="bg-[#1d2022]/90 border border-[#464554]/40 rounded-3xl p-8 shadow-2xl space-y-6 text-center">
                <div className="inline-flex p-3 rounded-2xl bg-[#c0c1ff]/15 text-[#c0c1ff] mb-2">
                  <Lock className="w-8 h-8" />
                </div>
                <h2 className="text-2xl font-bold font-display text-white">Welcome Back!</h2>
                <p className="text-xs text-[#c7c4d7]">
                  You are currently signed in as <span className="text-[#c0c1ff] font-bold">{userProfile?.name || 'Luxe Member'}</span>
                </p>

                {isAdmin && (
                  <div className="flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-[#c0c1ff]/10 border border-[#c0c1ff]/30 text-[#c0c1ff] text-xs font-bold">
                    <LayoutDashboard className="w-4 h-4" /> Admin Account — full product management access
                  </div>
                )}

                <div className="p-4 rounded-2xl bg-[#101415] border border-[#c0c1ff]/30 text-left space-y-2">
                  <div className="flex justify-between items-center">
                    <p className="text-xs text-[#c7c4d7]">Email</p>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#c0c1ff]/20 text-[#c0c1ff]">
                      VERIFIED
                    </span>
                  </div>
                  <p className="text-xs text-[#c0c1ff] font-mono">{userProfile?.email || 'member@luxemobile.com'}</p>
                </div>

                <div className="flex flex-col gap-3">
                  {isAdmin && (
                    <button
                      onClick={() => setCurrentScreen('admin')}
                      className="w-full bg-[#c0c1ff] text-[#1000a9] py-3 rounded-xl text-xs font-bold hover:bg-[#8083ff] hover:text-white transition-all shadow-md flex items-center justify-center gap-2"
                    >
                      <LayoutDashboard className="w-4 h-4" /> Open Admin Dashboard
                    </button>
                  )}
                  <div className="flex gap-3">
                    <button
                      onClick={() => setCurrentScreen('profile')}
                      className="flex-1 bg-[#c0c1ff] text-[#1000a9] py-3 rounded-xl text-xs font-bold hover:bg-[#8083ff] hover:text-white transition-all shadow-md"
                    >
                      View Profile & Orders
                    </button>
                    <button
                      onClick={handleSignOut}
                      className="py-3 px-4 rounded-xl bg-red-500/10 text-red-400 text-xs font-bold border border-red-500/20 hover:bg-red-500/20 transition-colors"
                    >
                      Sign Out
                    </button>
                  </div>
                </div>
              </div>
            ) : authScreen === 'signup' ? (
              <SignUpPage onSuccess={handleAuthSuccess} onGoSignIn={() => setAuthScreen('signin')} />
            ) : (
              <SignInPage onSuccess={handleAuthSuccess} onGoSignUp={() => setAuthScreen('signup')} />
            )}
          </div>
        )}

        {/* ========================================== */}
        {/* 6. WISHLIST SCREEN VIEW */}
        {/* ========================================== */}
        {currentScreen === 'wishlist' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <h2 className="text-2xl font-bold font-display text-white">Your Saved Wishlist</h2>
            {wishlist.length === 0 ? (
              <div className="text-center py-16 bg-[#1d2022]/40 rounded-3xl border border-[#464554]/30">
                <Heart className="w-12 h-12 text-[#c7c4d7]/40 mx-auto mb-3" />
                <p className="text-lg font-bold text-[#c7c4d7]">Your wishlist is empty</p>
                <button
                  onClick={() => setCurrentScreen('shop')}
                  className="mt-4 bg-[#c0c1ff] text-[#1000a9] px-6 py-2.5 rounded-full text-xs font-bold"
                >
                  Explore Collection
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                {allProductsList.filter(p => wishlist.includes(p.id)).map(product => (
                  <div
                    key={product.id}
                    className="bg-[#1d2022]/80 border border-[#464554]/30 rounded-2xl p-4 flex flex-col justify-between"
                  >
                    <div className="flex items-center gap-4">
                      <img src={product.image} alt={product.name} className="w-20 h-20 object-contain" />
                      <div>
                        <h4 className="font-bold text-white text-sm">{product.name}</h4>
                        <span className="text-xs font-bold text-[#c0c1ff]">${product.price}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 mt-4 pt-3 border-t border-[#464554]/30">
                      <button
                        onClick={() => toggleWishlist(product.id)}
                        className="flex-1 p-2 rounded-xl bg-red-500/10 text-red-400 text-xs font-bold hover:bg-red-500/20"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ========================================== */}
        {/* 7. PROFILE SCREEN VIEW */}
        {/* ========================================== */}
        {currentScreen === 'profile' && (
          <ProfilePage
            userProfile={userProfile}
            isLoggedIn={isLoggedIn}
            onSignOut={handleSignOut}
            onGoSignIn={() => setCurrentScreen('login')}
            onProfileUpdate={handleProfileUpdate}
          />
        )}
      </main>

      {/* ========================================== */}
      {/* CHAT WITH OWNER DRAWER (messages <-> admin inbox) */}
      {/* ========================================== */}
      {isChatOpen && chatForProduct && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex justify-end">
          <div className="w-full max-w-md bg-[#191c1e] border-l border-[#464554]/40 h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-300">
            <div className="flex items-center justify-between p-4 border-b border-[#464554]/30">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-10 h-10 rounded-full bg-[#c0c1ff]/20 text-[#c0c1ff] font-bold flex items-center justify-center text-sm shrink-0">
                  {chatForProduct.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() || 'LM'}
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-white text-sm">Chat with Owner</h3>
                  <p className="text-[11px] text-[#c7c4d7] truncate">{chatForProduct.name}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsChatOpen(false)}
                className="p-2 rounded-lg text-[#c7c4d7] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {chatLoading && chatMessages.length === 0 ? (
                <div className="flex items-center justify-center h-full text-[#c7c4d7]">
                  <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading...
                </div>
              ) : chatMessages.length === 0 ? (
                <div className="text-center py-12">
                  <MessageCircle className="w-10 h-10 text-[#c7c4d7]/40 mx-auto mb-2" />
                  <p className="text-sm font-bold text-[#c7c4d7]">No messages yet</p>
                  <p className="text-xs text-[#c7c4d7]/60 mt-1">
                    Send a message — it goes to the owner, and their reply appears here automatically.
                  </p>
                </div>
              ) : (
                [...chatMessages].reverse().map(m => {
                  const mine = m.from?.role === userProfile?.role;
                  return (
                    <div key={m._id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[80%] px-3.5 py-2.5 rounded-2xl text-sm ${
                          mine
                            ? 'bg-[#c0c1ff] text-[#1000a9]'
                            : 'bg-[#101415] border border-[#464554]/40 text-[#e0e3e5]'
                        }`}
                      >
                        <p className={`font-bold text-[9px] uppercase tracking-wider ${mine ? 'text-[#1000a9]/70' : 'text-[#c0c1ff]/70'}`}>
                          {mine ? (userProfile?.role === 'admin' ? 'Admin' : 'User') : (userProfile?.role === 'admin' ? 'User' : 'Admin')}
                        </p>
                        <p className="whitespace-pre-wrap">{m.message}</p>
                        <p className="text-[9px] opacity-60 mt-1">
                          {m.createdAt ? new Date(m.createdAt).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : ''}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="p-4 border-t border-[#464554]/30">
              {chatError && <p className="text-xs text-red-400 mb-2">{chatError}</p>}
              <div className="flex gap-2">
                <textarea
                  value={chatText}
                  onChange={e => setChatText(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      sendChat();
                    }
                  }}
                  rows={2}
                  placeholder="Type your message..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#101415] border border-[#464554]/40 text-sm text-white placeholder-[#c7c4d7]/50 focus:border-[#c0c1ff] outline-none resize-none"
                />
                <button
                  type="button"
                  onClick={sendChat}
                  disabled={chatSending || !chatText.trim()}
                  className="self-end p-3 rounded-xl bg-[#c0c1ff] text-[#1000a9] hover:bg-[#8083ff] hover:text-white transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center"
                  title="Send message"
                >
                  {chatSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Global Inbox Drawer (navbar Inbox button — user & admin) */}
      <InboxDrawer
        open={isInboxOpen}
        onClose={() => setIsInboxOpen(false)}
        isAdmin={isAdmin}
        userProfile={userProfile}
        onUnreadChange={setInboxUnread}
      />

      {/* ========================================== */}
      {/* SEARCH OVERLAY MODAL (live backend search) */}
      {/* ========================================== */}
      {isSearchOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md p-6 flex flex-col items-center">
          <div className="w-full max-w-2xl bg-[#1d2022] border border-[#464554]/50 rounded-3xl p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-white">Search Listings</h3>
              <button onClick={() => setIsSearchOpen(false)} className="text-[#c7c4d7] hover:text-white">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="relative">
              <Search className="w-5 h-5 absolute left-4 top-3.5 text-[#c0c1ff]" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search by product name, brand, category or keywords..."
                className="w-full pl-12 pr-4 py-3 rounded-2xl bg-[#101415] border border-[#464554]/40 text-white focus:border-[#c0c1ff] outline-none"
              />
            </div>
            <div className="max-h-64 overflow-y-auto space-y-2">
              {searching ? (
                <div className="flex items-center justify-center py-8 text-[#c7c4d7]">
                  <Loader2 className="w-5 h-5 animate-spin mr-2" /> Searching...
                </div>
              ) : searchQuery.trim() === '' ? (
                <p className="text-center py-8 text-[#c7c4d7]/60 text-sm">Type to search products listed on the website.</p>
              ) : searchResults.length === 0 ? (
                <p className="text-center py-8 text-[#c7c4d7] font-semibold">No products found.</p>
              ) : (
                searchResults.map(product => (
                  <div
                    key={product.id}
                    onClick={() => {
                      handleSelectProduct(product);
                      setIsSearchOpen(false);
                    }}
                    className="p-3 rounded-xl bg-[#101415]/50 hover:bg-[#c0c1ff]/10 cursor-pointer flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <img src={product.image} alt={product.name} className="w-10 h-10 object-contain rounded" />
                      <div>
                        <span className="text-sm font-bold text-white block">{product.name}</span>
                        <span className="text-[10px] text-[#c7c4d7]/70 uppercase">{product.brand} • {product.category}</span>
                      </div>
                    </div>
                    <span className="text-xs text-[#c0c1ff] font-bold">${product.price}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Bottom Sticky Tab Navigation */}
      <BottomNav
        currentScreen={currentScreen}
        onSelectScreen={setCurrentScreen}
        wishlistCount={wishlist.length}
      />
    </div>
  );
}
