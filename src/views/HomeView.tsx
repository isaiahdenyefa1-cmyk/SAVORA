import React from 'react';
import {
  ArrowRight,
  Clock,
  CreditCard,
  Flame,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Utensils,
} from 'lucide-react';
import { Food3DScene } from '../components/three/Food3DScene';
import { useCart } from '../context/CartContext';
import { useRestaurant } from '../context/RestaurantContext';
import { formatCurrency } from '../lib/utils';
import { Category, MenuItem } from '../types';

interface HomeViewProps {
  setCurrentView: (view: string) => void;
  onSelectCategory: (categorySlug: string) => void;
  onSelectDish: (dish: MenuItem) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  setCurrentView,
  onSelectCategory,
  onSelectDish,
}) => {
  const { menuItems, categories, reviews, settings } = useRestaurant();
  const { addItem, applyPromoCode, setIsCartOpen } = useCart();

  const popularDishes = menuItems.filter((i) => i.is_popular || i.is_featured).slice(0, 8);

  const handleClaimOffer = async () => {
    await applyPromoCode('SAVORA20');
    setIsCartOpen(true);
  };

  return (
    <div className="space-y-20 pb-20 overflow-hidden">
      {/* 1. 3D HERO SECTION */}
      <section className="relative min-h-[580px] lg:min-h-[640px] flex items-center pt-4 md:pt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Content */}
            <div className="lg:col-span-6 space-y-6 text-left z-10">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Fine Dining Delivered To Your Doorstep</span>
              </div>

              <div className="space-y-3">
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white uppercase leading-[1.08]">
                  GOOD FOOD. <br />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-amber-300 to-amber-500">
                    GOOD MOOD.
                  </span>
                </h1>
                <p className="text-zinc-400 text-base sm:text-lg max-w-lg leading-relaxed">
                  Freshly prepared artisanal meals crafted by master chefs and delivered steaming hot straight to your residence or office.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  id="hero-order-now-btn"
                  onClick={() => setCurrentView('menu')}
                  className="px-8 py-4 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-sm flex items-center gap-2.5 transition-all shadow-xl shadow-amber-500/25 active:scale-[0.98] cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Order Now
                </button>

                <button
                  id="hero-explore-menu-btn"
                  onClick={() => setCurrentView('menu')}
                  className="px-7 py-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-white font-bold text-sm flex items-center gap-2 transition-all cursor-pointer"
                >
                  Explore Menu
                  <ArrowRight className="w-4 h-4 text-zinc-400" />
                </button>
              </div>

              {/* Quick Metrics Bar */}
              <div className="pt-6 border-t border-white/10 grid grid-cols-3 gap-4 text-left">
                <div>
                  <p className="text-xl sm:text-2xl font-black text-white">4.9 ★</p>
                  <p className="text-[11px] text-zinc-400 font-medium">Customer Rating</p>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-black text-amber-400">25-35m</p>
                  <p className="text-[11px] text-zinc-400 font-medium">Average Delivery</p>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-black text-white">100%</p>
                  <p className="text-[11px] text-zinc-400 font-medium">Halal & Fresh</p>
                </div>
              </div>
            </div>

            {/* Right 3D Interactive Presentation */}
            <div className="lg:col-span-6 relative">
              <Food3DScene
                onExploreClick={() => setCurrentView('menu')}
                onOrderClick={() => setCurrentView('menu')}
              />
            </div>
          </div>
        </div>
      </section>

      {/* 2. CATEGORY EXPLORER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-amber-400 uppercase tracking-widest">
              Explore Cuisines
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-white mt-1">Our Culinary Categories</h2>
          </div>
          <button
            onClick={() => setCurrentView('menu')}
            className="text-xs font-bold text-zinc-400 hover:text-amber-400 flex items-center gap-1 transition-colors cursor-pointer"
          >
            View Full Menu <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-9 gap-3">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => {
                onSelectCategory(cat.slug);
                setCurrentView('menu');
              }}
              className="group p-4 rounded-2xl bg-[#141414] hover:bg-[#1c1c1c] border border-white/5 hover:border-amber-500/40 text-center transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-amber-500/10 cursor-pointer flex flex-col items-center justify-center space-y-2"
            >
              <span className="text-3xl group-hover:scale-110 transition-transform">{cat.icon || '🍽️'}</span>
              <span className="text-xs font-bold text-zinc-200 group-hover:text-amber-400 line-clamp-1">
                {cat.name.split(' ')[0]}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 3. POPULAR DISHES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-amber-400 uppercase tracking-widest">
              Chef Recommendations
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-white mt-1">Most Popular Dishes</h2>
          </div>
          <button
            onClick={() => setCurrentView('menu')}
            className="text-xs font-bold text-zinc-400 hover:text-amber-400 flex items-center gap-1 transition-colors cursor-pointer"
          >
            See all {menuItems.length} items <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {popularDishes.map((dish) => (
            <div
              key={dish.id}
              onClick={() => onSelectDish(dish)}
              className="group bg-[#141414] rounded-3xl border border-white/10 hover:border-amber-500/40 overflow-hidden shadow-lg transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-amber-500/10 cursor-pointer flex flex-col justify-between"
            >
              <div>
                {/* Food Image */}
                <div className="relative h-48 w-full overflow-hidden">
                  <img
                    src={dish.image_url}
                    alt={dish.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-transparent to-transparent" />

                  {dish.is_popular && (
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-rose-500/90 backdrop-blur-md text-white text-[11px] font-bold flex items-center gap-1">
                      <Flame className="w-3 h-3" /> Popular
                    </span>
                  )}

                  <span className="absolute bottom-3 right-3 px-2 py-0.5 rounded-lg bg-black/70 backdrop-blur-md text-amber-400 text-xs font-bold flex items-center gap-1">
                    <Star className="w-3 h-3 fill-amber-400" /> {dish.rating}
                  </span>
                </div>

                {/* Content */}
                <div className="p-5 space-y-2">
                  <p className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
                    {dish.category_name}
                  </p>
                  <h3 className="text-base font-bold text-white group-hover:text-amber-400 transition-colors line-clamp-1">
                    {dish.name}
                  </h3>
                  <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                    {dish.description}
                  </p>
                </div>
              </div>

              {/* Price & Add Action */}
              <div className="p-5 pt-0 flex items-center justify-between">
                <div>
                  <span className="text-lg font-black text-amber-400">{formatCurrency(dish.price)}</span>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    addItem(dish);
                  }}
                  className="w-10 h-10 rounded-xl bg-amber-500 hover:bg-amber-400 text-black flex items-center justify-center font-bold transition-transform active:scale-95 shadow-md shadow-amber-500/20 cursor-pointer"
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. PROMOTIONAL WEEKEND SPECIAL BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-amber-500 via-amber-600 to-yellow-600 p-8 sm:p-12 text-black shadow-2xl">
          <div className="relative z-10 max-w-xl space-y-4">
            <span className="px-3.5 py-1.5 rounded-full bg-black text-amber-400 text-xs font-black uppercase tracking-wider inline-block">
              WEEKEND SPECIAL
            </span>
            <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-tight leading-tight">
              Get 20% Off Your Entire Culinary Feast
            </h2>
            <p className="text-sm font-semibold text-black/80 max-w-md">
              Order any of our gourmet combo platters or signature firewood jollof with coupon code{' '}
              <strong className="underline font-black">SAVORA20</strong>.
            </p>
            <div className="pt-2">
              <button
                id="claim-special-offer-btn"
                onClick={handleClaimOffer}
                className="px-8 py-3.5 rounded-2xl bg-black hover:bg-zinc-900 text-white font-extrabold text-sm flex items-center gap-2 shadow-xl active:scale-95 transition-all cursor-pointer"
              >
                Claim Offer & Order <ArrowRight className="w-4 h-4 text-amber-400" />
              </button>
            </div>
          </div>

          <div className="hidden md:block absolute -right-12 -bottom-12 w-96 h-96 opacity-20 bg-black rounded-full" />
        </div>
      </section>

      {/* 5. WHY CHOOSE US */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center space-y-2 max-w-xl mx-auto">
          <span className="text-xs font-bold text-amber-400 uppercase tracking-widest">
            The SAVORA Standard
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-white">Why Dining With Us Is Special</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="p-6 rounded-3xl bg-[#141414] border border-white/5 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <Utensils className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-white">Artisanal Freshness</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Every dish is cooked fresh to order with organic locally sourced produce and prime imported cuts.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-[#141414] border border-white/5 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <Clock className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-white">Fast Thermal Delivery</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Dispatched in heated insulation bags so your meals arrive hot and crispy within 35 minutes.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-[#141414] border border-white/5 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <CreditCard className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-white">Seamless Paystack Payments</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Instant Nigerian Naira debit card, bank transfer, and USSD payments with immediate confirmation.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-[#141414] border border-white/5 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-white">Quality Guaranteed</h3>
            <p className="text-xs text-zinc-400 leading-relaxed">
              100% satisfaction promise. If your dining experience is anything less than supreme, we make it right.
            </p>
          </div>
        </div>
      </section>

      {/* 6. CUSTOMER REVIEWS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center space-y-2 max-w-xl mx-auto">
          <span className="text-xs font-bold text-amber-400 uppercase tracking-widest">
            Loved by Lagos Foodies
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-white">What Our Guests Say</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="p-6 rounded-3xl bg-[#141414] border border-white/5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center gap-1">
                  {[...Array(rev.rating)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-xs sm:text-sm text-zinc-300 italic leading-relaxed">"{rev.comment}"</p>
              </div>

              <div className="flex items-center gap-3 pt-3 border-t border-white/5">
                <img
                  src={rev.avatar_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'}
                  alt={rev.user_name}
                  className="w-10 h-10 rounded-full object-cover border border-amber-500/30"
                />
                <div>
                  <p className="text-xs font-bold text-white">{rev.user_name}</p>
                  <p className="text-[11px] text-zinc-500">{rev.menu_item_name || 'Verified Gourmet Eater'}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 7. CALL TO ACTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="p-10 sm:p-16 rounded-3xl bg-[#141414] border border-amber-500/30 text-center space-y-6 relative overflow-hidden">
          <div className="absolute inset-0 bg-amber-500/5 blur-3xl pointer-events-none" />
          <div className="relative z-10 max-w-lg mx-auto space-y-3">
            <h2 className="text-3xl sm:text-4xl font-black uppercase text-white tracking-tight">
              HUNGRY?
            </h2>
            <p className="text-sm text-zinc-400">
              Your next unforgettable meal is just a few taps away. Explore the menu and get instant live order tracking.
            </p>
            <div className="pt-4">
              <button
                id="cta-order-now-btn"
                onClick={() => setCurrentView('menu')}
                className="px-9 py-4 rounded-2xl bg-amber-500 hover:bg-amber-400 text-black font-black text-sm flex items-center justify-center gap-2 mx-auto shadow-xl shadow-amber-500/25 active:scale-95 transition-all cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                Order Delicious Food Now
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
