import React from 'react';
import { Heart } from 'lucide-react';
import { Product } from '../types';

interface ProductCardProps {
  product: Product;
  inWishlist: boolean;
  onSelect: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  inWishlist,
  onSelect,
  onToggleWishlist
}) => {
  const isSold = product.status === 'sold';
  const subtitle = [product.condition || '', product.location || ''].filter(Boolean).join(' • ') || product.category;

  return (
    <div className="group relative rounded-2xl bg-[#1d2022]/70 border border-[#464554]/30 p-4 hover:border-[#c0c1ff]/40 transition-all flex flex-col justify-between shadow-lg overflow-hidden">
      {/* Sold overlay */}
      {isSold && (
        <div className="absolute inset-0 z-10 bg-black/55 backdrop-blur-[1px] flex items-center justify-center">
          <span className="px-4 py-1.5 rounded-full bg-[#ffb783] text-[#452000] text-xs font-bold uppercase tracking-wider shadow-lg">
            Sold
          </span>
        </div>
      )}

      <div>
        <div className="flex justify-between items-center mb-2">
          <span className="text-[10px] uppercase font-bold text-[#c0c1ff] bg-[#c0c1ff]/10 px-2 py-0.5 rounded-full">
            {product.brand}
          </span>
          <button
            onClick={() => onToggleWishlist(product.id)}
            className={`p-1.5 rounded-full transition-colors ${
              inWishlist ? 'text-[#ffb783]' : 'text-[#c7c4d7] hover:text-white'
            }`}
            title="Save to wishlist"
          >
            <Heart className={`w-4 h-4 ${inWishlist ? 'fill-current' : ''}`} />
          </button>
        </div>

        <div
          onClick={() => onSelect(product)}
          className="cursor-pointer h-44 flex items-center justify-center p-2 mb-3 bg-[#101415] rounded-xl overflow-hidden"
        >
          <img
            src={product.image}
            alt={product.name}
            className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-500"
          />
        </div>

        <h3
          onClick={() => onSelect(product)}
          className="cursor-pointer text-base font-bold text-white hover:text-[#c0c1ff] transition-colors"
        >
          {product.name}
        </h3>
        <p className="text-xs text-[#c7c4d7]/70 line-clamp-1 mb-3">{subtitle}</p>
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-[#464554]/30">
        <span className="text-lg font-bold text-white">${product.price}</span>
        {isSold && <span className="text-xs font-bold uppercase text-[#ffb783]">Sold</span>}
      </div>
    </div>
  );
};
