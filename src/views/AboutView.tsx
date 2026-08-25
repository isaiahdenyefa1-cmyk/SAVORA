import React from 'react';
import { Award, ChefHat, Clock, Flame, Heart, ShieldCheck, Sparkles, Utensils } from 'lucide-react';

export const AboutView: React.FC<{ onExploreMenu: () => void }> = ({ onExploreMenu }) => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16 animate-in fade-in">
      {/* Hero */}
      <div className="text-center space-y-4 max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Our Story & Culinary Heritage</span>
        </div>
        <h1 className="text-4xl sm:text-5xl font-black text-white uppercase tracking-tight">
          Crafting Unforgettable Flavors in Lagos
        </h1>
        <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
          Founded in Victoria Island, SAVORA blends world-class French culinary techniques with rich West African firewood heritage to deliver dining excellence.
        </p>
      </div>

      {/* Grid of Story Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
        <div className="space-y-4">
          <span className="text-xs font-bold text-amber-400 uppercase tracking-widest">
            Executive Philosophy
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-white">
            Where Prime Ingredients Meet Flame & Precision
          </h2>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
            Every dish begins long before it touches the flame. We partner directly with organic farmers across Oyo, Ogun, and Plateau state alongside prime Atlantic fishermen for morning-fresh catches.
          </p>
          <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
            Our Angus beef is dry-aged in-house for 28 days, our sourdough pizza crust undergoes a 48-hour slow fermentation, and our signature jollof is infused with aromatic hickory smoke.
          </p>

          <div className="pt-2">
            <button
              onClick={onExploreMenu}
              className="px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs flex items-center gap-2 shadow-lg shadow-amber-500/20 cursor-pointer"
            >
              <Utensils className="w-4 h-4" /> Taste Our Creations
            </button>
          </div>
        </div>

        <div className="relative rounded-3xl overflow-hidden border border-white/10 shadow-2xl">
          <img
            src="https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=800&q=80"
            alt="SAVORA Master Chef at Work"
            className="w-full h-96 object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-6">
            <div>
              <p className="text-white font-bold text-base">Chef Adewale Kingsley</p>
              <p className="text-amber-400 text-xs">Executive Culinary Director & Founder</p>
            </div>
          </div>
        </div>
      </div>

      {/* Values & Pillars */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="p-8 rounded-3xl bg-[#141414] border border-white/5 space-y-3 text-left">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Flame className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-white">Wood-Fired Mastery</h3>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Our custom-built refractory brick ovens reach 450°C, producing blistered Neapolitan crusts and smokiness that cannot be replicated.
          </p>
        </div>

        <div className="p-8 rounded-3xl bg-[#141414] border border-white/5 space-y-3 text-left">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Award className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-white">Culinary Awards</h3>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Recognized as Lagos Best Fine Dining Delivery 2024 & 2025 by West Africa Culinary Guild.
          </p>
        </div>

        <div className="p-8 rounded-3xl bg-[#141414] border border-white/5 space-y-3 text-left">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-white">100% Halal Certified</h3>
          <p className="text-xs text-zinc-400 leading-relaxed">
            All beef, poultry, and lamb are certified 100% Halal with rigorous hygiene and cold-chain compliance.
          </p>
        </div>
      </div>
    </div>
  );
};
