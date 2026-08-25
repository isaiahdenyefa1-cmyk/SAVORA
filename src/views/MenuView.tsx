import React, { useMemo, useState } from 'react';
import {
  Clock,
  Filter,
  Flame,
  Plus,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import { DishCard } from '../components/food/DishCard';
import { useCart } from '../context/CartContext';
import { useRestaurant } from '../context/RestaurantContext';
import { MenuItem } from '../types';

interface MenuViewProps {
  selectedCategorySlug: string;
  setSelectedCategorySlug: (slug: string) => void;
  onSelectDish: (dish: MenuItem) => void;
}

export const MenuView: React.FC<MenuViewProps> = ({
  selectedCategorySlug,
  setSelectedCategorySlug,
  onSelectDish,
}) => {
  const { menuItems, categories, isLoading } = useRestaurant();
  const { addItem } = useCart();

  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'popularity' | 'price-asc' | 'price-desc' | 'rating'>('popularity');
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  // Simple, robust filter & sort logic directly from Supabase items
  const filteredAndSortedItems = useMemo(() => {
    return (menuItems || [])
      .filter((item) => {
        // Category filter: if "all" or not set, match all
        if (selectedCategorySlug && selectedCategorySlug !== 'all') {
          const selectedCat = categories.find(
            (c) =>
              c.slug?.toLowerCase() === selectedCategorySlug.toLowerCase() ||
              c.id === selectedCategorySlug ||
              c.name?.toLowerCase() === selectedCategorySlug.toLowerCase()
          );

          const catIdMatch =
            (item.category_id && selectedCat && item.category_id === selectedCat.id) ||
            item.category_id === selectedCategorySlug;

          const catSlugMatch =
            (item as any).category?.slug?.toLowerCase() === selectedCategorySlug.toLowerCase() ||
            (item as any).category?.id === selectedCategorySlug;

          const catNameMatch =
            selectedCat &&
            item.category_name &&
            item.category_name.toLowerCase().includes(selectedCat.name.toLowerCase());

          if (!catIdMatch && !catSlugMatch && !catNameMatch) {
            return false;
          }
        }

        // Available filter
        if (onlyAvailable && !item.is_available) return false;

        // Search filter
        if (searchTerm.trim()) {
          const term = searchTerm.toLowerCase();
          const matchesName = item.name?.toLowerCase().includes(term);
          const matchesDesc = item.description?.toLowerCase().includes(term);
          const matchesIng = item.ingredients?.some((i) => i.toLowerCase().includes(term));
          if (!matchesName && !matchesDesc && !matchesIng) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'popularity') {
          if (a.is_popular && !b.is_popular) return -1;
          if (!a.is_popular && b.is_popular) return 1;
          return (b.rating || 0) - (a.rating || 0);
        }
        if (sortBy === 'price-asc') return a.price - b.price;
        if (sortBy === 'price-desc') return b.price - a.price;
        if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
        return 0;
      });
  }, [menuItems, categories, selectedCategorySlug, searchTerm, sortBy, onlyAvailable]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Banner */}
      <div className="text-center space-y-3 max-w-2xl mx-auto">
        <span className="text-xs font-bold text-amber-400 uppercase tracking-widest">
          Artisanal Selection
        </span>
        <h1 className="text-3xl sm:text-4xl font-black text-white uppercase">SAVORA Culinary Menu</h1>
        <p className="text-xs sm:text-sm text-zinc-400">
          Handcrafted dishes cooked fresh to order with prime organic ingredients and wood-fired mastery.
        </p>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
        <button
          id="cat-pill-all"
          onClick={() => setSelectedCategorySlug('all')}
          className={`px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
            selectedCategorySlug === 'all' || !selectedCategorySlug
              ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20'
              : 'bg-[#141414] text-zinc-400 hover:text-white border border-white/5'
          }`}
        >
          All Dishes ({menuItems.length})
        </button>

        {categories.map((cat) => (
          <button
            id={`cat-pill-${cat.id}`}
            key={cat.id}
            onClick={() => setSelectedCategorySlug(cat.slug)}
            className={`px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
              selectedCategorySlug === cat.slug
                ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20'
                : 'bg-[#141414] text-zinc-400 hover:text-white border border-white/5'
            }`}
          >
            <span>{cat.icon}</span>
            <span>{cat.name}</span>
          </button>
        ))}
      </div>

      {/* Search & Sort Controls Bar */}
      <div className="p-4 rounded-3xl bg-[#141414] border border-white/5 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
          <input
            id="menu-search-input"
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search dish, ingredients, toppings..."
            className="w-full pl-10 pr-8 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500"
          />
          {searchTerm && (
            <button
              id="clear-search-btn"
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-2.5 text-zinc-500 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Sort & Availability Controls */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-between md:justify-end">
          {/* Availability Toggle */}
          <label className="flex items-center gap-2 text-xs text-zinc-400 cursor-pointer select-none">
            <input
              id="available-only-toggle"
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="w-4 h-4 rounded border-zinc-700 bg-black/40 text-amber-500 focus:ring-0"
            />
            <span>In Stock Only</span>
          </label>

          {/* Sort Selector */}
          <div className="flex items-center gap-2 bg-black/40 border border-white/10 px-3 py-1.5 rounded-xl">
            <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400" />
            <select
              id="menu-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-transparent text-xs text-white font-medium focus:outline-none cursor-pointer"
            >
              <option value="popularity" className="bg-[#141414]">Sort: Most Popular</option>
              <option value="rating" className="bg-[#141414]">Sort: Top Rated</option>
              <option value="price-asc" className="bg-[#141414]">Price: Low to High</option>
              <option value="price-desc" className="bg-[#141414]">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Food Items Grid */}
      {filteredAndSortedItems.length === 0 ? (
        <div className="py-20 text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-zinc-600">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-white">No dishes match your filters</h3>
            <p className="text-xs text-zinc-400">Try changing your search term or selecting a different category.</p>
          </div>
          <button
            id="reset-menu-filters-btn"
            onClick={() => {
              setSearchTerm('');
              setSelectedCategorySlug('all');
              setOnlyAvailable(false);
            }}
            className="px-5 py-2.5 rounded-xl bg-amber-500 text-black font-bold text-xs shadow-md cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredAndSortedItems.map((dish) => (
            <DishCard key={dish.id} dish={dish} onSelect={onSelectDish} />
          ))}
        </div>
      )}
    </div>
  );
};

