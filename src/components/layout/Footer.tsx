import React from 'react';
import { ChefHat, Clock, CreditCard, Heart, Mail, MapPin, Phone, ShieldCheck, Sparkles } from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';

interface FooterProps {
  setCurrentView: (view: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ setCurrentView }) => {
  const { settings } = useRestaurant();

  return (
    <footer className="bg-[#070707] border-t border-white/10 text-zinc-400 text-sm">
      {/* Upper Features Bar */}
      <div className="border-b border-white/5 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <p className="text-white font-semibold text-xs sm:text-sm">Artisanal Freshness</p>
              <p className="text-zinc-500 text-[11px] sm:text-xs">Farm sourced daily</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-white font-semibold text-xs sm:text-sm">Express Delivery</p>
              <p className="text-zinc-500 text-[11px] sm:text-xs">Thermal sealed insulated bags</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <p className="text-white font-semibold text-xs sm:text-sm">Paystack Verified</p>
              <p className="text-zinc-500 text-[11px] sm:text-xs">256-bit secure checkout</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-white font-semibold text-xs sm:text-sm">Quality Guarantee</p>
              <p className="text-zinc-500 text-[11px] sm:text-xs">100% satisfaction promised</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-10">
        {/* Brand Col */}
        <div className="space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500 flex items-center justify-center shadow-lg shadow-amber-500/20">
              <ChefHat className="w-5 h-5 text-black" />
            </div>
            <span className="text-xl font-black tracking-widest text-white">SAVORA</span>
          </div>
          <p className="text-zinc-400 text-xs leading-relaxed">
            {settings?.tagline || 'Artisanal culinary dining & wood-fired delicacies delivered fresh to your door across Lagos.'}
          </p>
          <div className="flex items-center gap-3 pt-2">
            <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-semibold flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              Kitchen Live & Open
            </span>
          </div>
        </div>

        {/* Quick Links */}
        <div>
          <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4">Quick Navigation</h4>
          <ul className="space-y-2.5 text-xs">
            <li>
              <button onClick={() => setCurrentView('home')} className="hover:text-amber-400 transition-colors cursor-pointer">
                Home Presentation
              </button>
            </li>
            <li>
              <button onClick={() => setCurrentView('menu')} className="hover:text-amber-400 transition-colors cursor-pointer">
                Full Dining Menu
              </button>
            </li>
            <li>
              <button onClick={() => setCurrentView('about')} className="hover:text-amber-400 transition-colors cursor-pointer">
                Our Culinary Story & Chefs
              </button>
            </li>
            <li>
              <button onClick={() => setCurrentView('contact')} className="hover:text-amber-400 transition-colors cursor-pointer">
                Location & Reservations
              </button>
            </li>
            <li>
              <button onClick={() => setCurrentView('account')} className="hover:text-amber-400 transition-colors cursor-pointer">
                Customer Account & Track Orders
              </button>
            </li>
          </ul>
        </div>

        {/* Categories */}
        <div>
          <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4">Popular Cuisines</h4>
          <ul className="space-y-2.5 text-xs">
            <li>🍔 Gourmet Angus Burgers</li>
            <li>🍕 Wood-Fired Sourdough Pizza</li>
            <li>🍗 Flame-Grilled Peri-Peri Chicken</li>
            <li>🍚 Royal Smoky Firewood Jollof</li>
            <li>🍤 Atlantic Jumbo Seafood</li>
            <li>🍰 Belgian Chocolate Lava Cakes</li>
          </ul>
        </div>

        {/* Contact & Hours */}
        <div className="space-y-3 text-xs">
          <h4 className="font-bold text-white uppercase tracking-wider mb-4">Contact & Lounge</h4>
          <div className="flex items-start gap-2.5 text-zinc-400">
            <MapPin className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>{settings?.address || '14 Ahmadu Bello Way, Victoria Island, Lagos'}</span>
          </div>
          <div className="flex items-center gap-2.5 text-zinc-400">
            <Phone className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{settings?.phone || '+234 812 345 6789'}</span>
          </div>
          <div className="flex items-center gap-2.5 text-zinc-400">
            <Mail className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{settings?.email || 'orders@savora-dining.com'}</span>
          </div>
          <div className="flex items-center gap-2.5 text-zinc-400">
            <Clock className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{settings?.opening_hours || 'Mon - Sun: 10:00 AM - 11:30 PM'}</span>
          </div>
        </div>
      </div>

      {/* Copyright */}
      <div className="border-t border-white/5 py-6 text-center text-xs text-zinc-500">
        <p>© {new Date().getFullYear()} SAVORA Restaurant & Lounge. All rights reserved. Powered by Supabase & Paystack.</p>
      </div>
    </footer>
  );
};
