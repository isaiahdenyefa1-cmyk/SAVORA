import React from 'react';
import { Clock, Flame, Plus, Star } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { formatCurrency } from '../../lib/utils';
import { MenuItem } from '../../types';

interface DishCardProps {
  dish: MenuItem;
  onSelect: (dish: MenuItem) => void;
}

export const DishCard: React.FC<DishCardProps> = ({ dish, onSelect }) => {
  const { addItem } = useCart();

  return (
    <div
      id={`dish-card-${dish.id}`}
      onClick={() => onSelect(dish)}
      className={`group bg-[#141414] rounded-3xl border border-white/10 hover:border-amber-500/40 overflow-hidden shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-amber-500/10 cursor-pointer flex flex-col justify-between ${
        !dish.is_available ? 'opacity-60' : ''
      }`}
    >
      <div>
        {/* Food Image */}
        <div className="relative h-48 w-full overflow-hidden bg-zinc-900">
          <img
            src={dish.image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80'}
            alt={dish.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-transparent to-transparent" />

          {dish.is_popular && (
            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-rose-500/90 backdrop-blur-md text-white text-[11px] font-bold flex items-center gap-1">
              <Flame className="w-3 h-3" /> Popular
            </span>
          )}

          {!dish.is_available && (
            <div className="absolute inset-0 bg-black/70 backdrop-blur-[2px] flex items-center justify-center">
              <span className="px-3 py-1.5 rounded-xl bg-red-500/90 text-white text-xs font-bold tracking-wider uppercase">
                Currently Unavailable
              </span>
            </div>
          )}

          <span className="absolute bottom-3 right-3 px-2 py-0.5 rounded-lg bg-black/70 backdrop-blur-md text-amber-400 text-xs font-bold flex items-center gap-1">
            <Star className="w-3 h-3 fill-amber-400" /> {dish.rating || 4.9}
          </span>
        </div>

        {/* Content */}
        <div className="p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-bold text-amber-400 uppercase tracking-wider">
              {dish.category_name || 'Artisanal'}
            </p>
            <span className="text-[11px] text-zinc-500 flex items-center gap-1">
              <Clock className="w-3 h-3" /> {dish.preparation_time || 20}m
            </span>
          </div>

          <h3 className="text-base font-bold text-white group-hover:text-amber-400 transition-colors line-clamp-1">
            {dish.name}
          </h3>

          <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">
            {dish.description}
          </p>
        </div>
      </div>

      {/* Price & Add Action */}
      <div className="p-5 pt-0 flex items-center justify-between border-t border-white/5 mt-2">
        <div>
          <span className="text-lg font-black text-white">{formatCurrency(dish.price)}</span>
        </div>

        {dish.is_available ? (
          <button
            id={`add-dish-btn-${dish.id}`}
            onClick={(e) => {
              e.stopPropagation();
              addItem(dish);
            }}
            className="w-10 h-10 rounded-xl bg-amber-500 hover:bg-amber-400 text-black flex items-center justify-center font-bold transition-transform active:scale-95 shadow-md shadow-amber-500/20 cursor-pointer"
          >
            <Plus className="w-5 h-5" />
          </button>
        ) : (
          <span className="text-xs text-zinc-500 font-semibold">Sold Out</span>
        )}
      </div>
    </div>
  );
};
