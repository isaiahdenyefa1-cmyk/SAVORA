import React, { useState } from 'react';
import { AlertCircle, Check, Clock, Flame, Minus, Plus, ShoppingBag, Star, X } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { formatCurrency } from '../../lib/utils';
import { CartItemOption, MenuItem } from '../../types';

interface DishDetailModalProps {
  item: MenuItem | null;
  onClose: () => void;
}

export const DishDetailModal: React.FC<DishDetailModalProps> = ({ item, onClose }) => {
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [selectedOptions, setSelectedOptions] = useState<CartItemOption[]>([]);
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [addedAnimation, setAddedAnimation] = useState(false);

  if (!item) return null;

  const toggleOption = (opt: { id: string; name: string; price: number }) => {
    setSelectedOptions((prev) => {
      const exists = prev.some((o) => o.id === opt.id);
      if (exists) {
        return prev.filter((o) => o.id !== opt.id);
      } else {
        return [...prev, opt];
      }
    });
  };

  const optionsTotal = selectedOptions.reduce((sum, opt) => sum + opt.price, 0);
  const unitPrice = item.price + optionsTotal;
  const totalPrice = unitPrice * quantity;

  const handleAddToCart = () => {
    addItem(item, quantity, selectedOptions, specialInstructions);
    setAddedAnimation(true);
    setTimeout(() => {
      setAddedAnimation(false);
      onClose();
    }, 450);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#141414] border border-white/10 rounded-3xl shadow-2xl text-white">
        {/* Close Button */}
        <button
          id="close-dish-modal-btn"
          onClick={onClose}
          className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/10 flex items-center justify-center text-white transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Hero Image */}
        <div className="relative h-64 sm:h-72 w-full overflow-hidden rounded-t-3xl">
          <img
            src={item.image_url}
            alt={item.name}
            className="w-full h-full object-cover transform hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-transparent to-black/30" />

          {/* Badges */}
          <div className="absolute bottom-4 left-4 flex flex-wrap items-center gap-2">
            {item.category_name && (
              <span className="px-3 py-1 rounded-full bg-amber-500 text-black text-xs font-bold uppercase tracking-wider">
                {item.category_name}
              </span>
            )}
            {item.is_popular && (
              <span className="px-3 py-1 rounded-full bg-rose-500/80 backdrop-blur-md text-white text-xs font-bold flex items-center gap-1">
                <Flame className="w-3.5 h-3.5" /> Popular
              </span>
            )}
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6">
          {/* Header & Price */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-white leading-tight">{item.name}</h2>
              <div className="flex items-center gap-4 mt-2 text-xs text-zinc-400">
                <span className="flex items-center gap-1 text-amber-400 font-semibold">
                  <Star className="w-3.5 h-3.5 fill-amber-400" />
                  {item.rating.toFixed(1)} ({item.reviews_count || 15}+ reviews)
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-zinc-500" />
                  {item.preparation_time} mins prep
                </span>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <span className="text-2xl font-black text-amber-400">{formatCurrency(item.price)}</span>
              <p className="text-[11px] text-zinc-500">Base price</p>
            </div>
          </div>

          {/* Description */}
          <p className="text-sm text-zinc-300 leading-relaxed">{item.description}</p>

          {/* Ingredients */}
          {item.ingredients && item.ingredients.length > 0 && (
            <div>
              <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-wider mb-2.5">
                Key Fresh Ingredients
              </h3>
              <div className="flex flex-wrap gap-2">
                {item.ingredients.map((ing, i) => (
                  <span
                    key={i}
                    className="text-xs px-3 py-1 rounded-xl bg-white/5 border border-white/10 text-zinc-300"
                  >
                    {ing}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Allergens Warning */}
          {item.allergens && item.allergens.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-amber-500/5 border border-amber-500/20 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-amber-300">Allergen Notice</p>
                <p className="text-xs text-zinc-400">Contains: {item.allergens.join(', ')}</p>
              </div>
            </div>
          )}

          {/* Customization Options & Extras */}
          {item.options && item.options.length > 0 && (
            <div className="space-y-3 pt-2">
              <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
                Select Extras & Customizations
              </h3>
              <div className="space-y-2">
                {item.options.map((opt) => {
                  const isSelected = selectedOptions.some((o) => o.id === opt.id);
                  return (
                    <button
                      key={opt.id}
                      onClick={() => toggleOption(opt)}
                      className={`w-full flex items-center justify-between p-3.5 rounded-2xl border transition-all text-left cursor-pointer ${
                        isSelected
                          ? 'bg-amber-500/10 border-amber-500 text-white'
                          : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-5 h-5 rounded-lg flex items-center justify-center border transition-colors ${
                            isSelected
                              ? 'bg-amber-500 border-amber-500 text-black'
                              : 'border-zinc-600 bg-black/40'
                          }`}
                        >
                          {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                        <span className="text-sm font-medium">{opt.name}</span>
                      </div>
                      <span className="text-xs font-bold text-amber-400">+{formatCurrency(opt.price)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Special Instructions */}
          <div className="space-y-2 pt-2">
            <label className="text-xs font-bold text-zinc-400 uppercase tracking-wider block">
              Special Kitchen Instructions (Optional)
            </label>
            <input
              type="text"
              value={specialInstructions}
              onChange={(e) => setSpecialInstructions(e.target.value)}
              placeholder="e.g. Extra spicy, sauce on the side, no onions"
              className="w-full px-4 py-3 rounded-2xl bg-white/5 border border-white/10 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Footer Quantity & Add to Cart */}
          <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
            {/* Quantity Selector */}
            <div className="flex items-center gap-3 bg-white/5 border border-white/10 p-1.5 rounded-2xl">
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-white transition-colors cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="text-base font-bold text-white px-3 min-w-[2rem] text-center">
                {quantity}
              </span>
              <button
                onClick={() => setQuantity(quantity + 1)}
                className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-white transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Submit Action */}
            <button
              id="add-to-cart-submit-btn"
              disabled={!item.is_available}
              onClick={handleAddToCart}
              className={`w-full sm:w-auto flex-1 py-4 px-6 rounded-2xl font-bold text-sm flex items-center justify-center gap-3 transition-all shadow-lg cursor-pointer ${
                item.is_available
                  ? 'bg-amber-500 hover:bg-amber-400 text-black shadow-amber-500/20 active:scale-[0.98]'
                  : 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
              }`}
            >
              {addedAnimation ? (
                <>
                  <Check className="w-5 h-5 text-black animate-bounce" /> Added to Cart!
                </>
              ) : item.is_available ? (
                <>
                  <ShoppingBag className="w-5 h-5" /> Add to Order • {formatCurrency(totalPrice)}
                </>
              ) : (
                'Currently Sold Out'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
