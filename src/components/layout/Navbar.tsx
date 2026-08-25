import React, { useEffect, useState } from 'react';
import {
  ChefHat,
  Clock,
  LogOut,
  Menu as MenuIcon,
  Phone,
  Search,
  ShoppingBag,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useRestaurant } from '../../context/RestaurantContext';
import { formatCurrency } from '../../lib/utils';

interface NavbarProps {
  currentView: string;
  setCurrentView: (view: string) => void;
  onOpenSearch: () => void;
  onOpenAuth: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  setCurrentView,
  onOpenSearch,
  onOpenAuth,
}) => {
  const { user, isAdmin, logout } = useAuth();
  const { itemCount, setIsCartOpen, total } = useCart();
  const { settings } = useRestaurant();

  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { id: 'home', label: 'Home' },
    { id: 'menu', label: 'Menu' },
    { id: 'about', label: 'About' },
    { id: 'contact', label: 'Contact' },
  ];

  return (
    <>
      {/* Top Announcement Bar */}
      {settings?.announcement && (
        <div className="bg-amber-500/10 border-b border-amber-500/20 py-1.5 px-4 text-center">
          <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 text-xs text-amber-300 font-medium">
            <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="truncate">{settings.announcement}</span>
          </div>
        </div>
      )}

      {/* Main Sticky Navbar */}
      <header
        className={`sticky top-0 z-40 transition-all duration-300 ${
          isScrolled
            ? 'bg-[#0b0b0b]/90 backdrop-blur-md border-b border-white/10 shadow-2xl py-3.5'
            : 'bg-[#0b0b0b] py-5 border-b border-white/5'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          {/* Brand Logo */}
          <button
            id="nav-logo-btn"
            onClick={() => setCurrentView('home')}
            className="flex items-center gap-2.5 group text-left cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/20 group-hover:scale-105 transition-transform">
              <ChefHat className="w-5 h-5 text-black" />
            </div>
            <div>
              <span className="text-xl font-black tracking-widest text-white block leading-none">
                SAVORA
              </span>
              <span className="text-[10px] tracking-wider text-amber-400 font-semibold uppercase block mt-1">
                Lagos • Fine Dining
              </span>
            </div>
          </button>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <button
                key={link.id}
                id={`nav-link-${link.id}`}
                onClick={() => setCurrentView(link.id)}
                className={`text-sm font-medium tracking-wide transition-colors cursor-pointer ${
                  currentView === link.id
                    ? 'text-amber-400 font-semibold'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                {link.label}
              </button>
            ))}

            {/* Admin Dashboard shortcut button if admin or switcher */}
            {isAdmin && (
              <button
                id="nav-link-admin"
                onClick={() => setCurrentView('admin')}
                className={`text-xs px-3 py-1.5 rounded-lg border font-semibold transition-all cursor-pointer ${
                  currentView === 'admin'
                    ? 'bg-amber-500 text-black border-amber-500 shadow-md shadow-amber-500/20'
                    : 'bg-amber-500/10 text-amber-400 border-amber-500/30 hover:bg-amber-500/20'
                }`}
              >
                ⚡ Admin Panel
              </button>
            )}
          </nav>

          {/* Right Action Icons */}
          <div className="flex items-center gap-3 sm:gap-4">
            {/* Search Icon */}
            <button
              id="nav-search-btn"
              onClick={onOpenSearch}
              aria-label="Search dishes"
              className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-zinc-300 hover:text-white transition-colors cursor-pointer"
            >
              <Search className="w-4 h-4" />
            </button>

            {/* Shopping Cart Button */}
            <button
              id="nav-cart-btn"
              onClick={() => setIsCartOpen(true)}
              aria-label="View shopping cart"
              className="relative h-10 px-3.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-400 hover:text-amber-300 flex items-center gap-2 transition-all cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              {itemCount > 0 && (
                <span className="hidden sm:inline text-xs font-bold text-white">
                  {formatCurrency(total)}
                </span>
              )}
              {itemCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-amber-500 text-black text-[11px] font-black flex items-center justify-center shadow-lg">
                  {itemCount}
                </span>
              )}
            </button>

            {/* User Account / Role Switcher Menu */}
            <div className="relative">
              <button
                id="nav-user-dropdown-btn"
                onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-zinc-300 hover:text-white transition-colors cursor-pointer"
              >
                {user ? (
                  <span className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-400 font-bold text-xs flex items-center justify-center">
                    {user.full_name?.charAt(0) || 'U'}
                  </span>
                ) : (
                  <User className="w-4 h-4" />
                )}
              </button>

              {/* User Dropdown Menu */}
              {userDropdownOpen && (
                <div
                  id="user-menu-dropdown"
                  className="absolute right-0 mt-2 w-64 rounded-2xl bg-[#151515] border border-white/10 shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2"
                >
                  {user ? (
                    <div className="p-3 border-b border-white/10 mb-2">
                      <p className="text-sm font-semibold text-white truncate">{user.full_name}</p>
                      <p className="text-xs text-zinc-400 truncate">{user.email}</p>
                      <div className="mt-2 flex items-center gap-1.5">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                            user.role === 'admin'
                              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                              : 'bg-zinc-800 text-zinc-300'
                          }`}
                        >
                          {user.role === 'admin' ? 'Executive Admin' : 'Valued Customer'}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 border-b border-white/10 mb-2">
                      <p className="text-sm font-medium text-zinc-300">Welcome to SAVORA</p>
                      <button
                        onClick={() => {
                          setUserDropdownOpen(false);
                          onOpenAuth();
                        }}
                        className="mt-2 w-full py-2 bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs rounded-xl transition-colors cursor-pointer"
                      >
                        Sign In / Register
                      </button>
                    </div>
                  )}

                  <div className="space-y-1">
                    {user && (
                      <button
                        onClick={() => {
                          setCurrentView('account');
                          setUserDropdownOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 text-xs text-zinc-300 hover:text-white hover:bg-white/5 rounded-xl flex items-center gap-2 cursor-pointer"
                      >
                        <User className="w-3.5 h-3.5 text-zinc-400" />
                        My Profile & Orders
                      </button>
                    )}

                    {isAdmin && (
                      <button
                        onClick={() => {
                          setCurrentView('admin');
                          setUserDropdownOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 text-xs text-amber-400 hover:bg-amber-500/10 rounded-xl flex items-center gap-2 cursor-pointer"
                      >
                        ⚡ Admin Dashboard
                      </button>
                    )}

                    {user && (
                      <button
                        onClick={() => {
                          logout();
                          setUserDropdownOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 text-xs text-rose-400 hover:bg-rose-500/10 rounded-xl flex items-center gap-2 cursor-pointer mt-1 border-t border-white/10"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Sign Out
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Mobile Hamburger Menu Button */}
            <button
              id="mobile-nav-toggle-btn"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <MenuIcon className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden px-4 pt-4 pb-6 bg-[#0e0e0e] border-b border-white/10 space-y-3 animate-in fade-in">
            {navLinks.map((link) => (
              <button
                key={link.id}
                onClick={() => {
                  setCurrentView(link.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full text-left px-4 py-3 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  currentView === link.id
                    ? 'bg-amber-500/15 text-amber-400 font-bold border border-amber-500/30'
                    : 'text-zinc-300 hover:bg-white/5'
                }`}
              >
                {link.label}
              </button>
            ))}

            {isAdmin && (
              <button
                onClick={() => {
                  setCurrentView('admin');
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left px-4 py-3 rounded-xl text-sm font-bold bg-amber-500 text-black shadow-lg cursor-pointer"
              >
                ⚡ Executive Admin Dashboard
              </button>
            )}

            <button
              onClick={() => {
                setCurrentView('account');
                setMobileMenuOpen(false);
              }}
              className="w-full text-left px-4 py-3 rounded-xl text-sm font-medium text-zinc-300 hover:bg-white/5 flex items-center gap-2 cursor-pointer"
            >
              <User className="w-4 h-4 text-amber-400" />
              Customer Account & Orders
            </button>
          </div>
        )}
      </header>
    </>
  );
};
