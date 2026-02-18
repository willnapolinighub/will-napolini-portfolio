'use client';

import { ShopProduct } from '@/lib/types';
import { ShoppingBag } from 'lucide-react';

interface ShopCardProps {
  product: ShopProduct;
  onInfoClick: () => void;
  compact?: boolean;
}

export function ShopCard({ product, onInfoClick, compact = false }: ShopCardProps) {
  return (
    <div 
      className={`shop-card flex-shrink-0 snap-start rounded-2xl overflow-hidden cursor-pointer ${
        compact ? 'w-full aspect-[4/4]' : 'w-[65%] aspect-[9/16]'
      }`}
      onClick={onInfoClick}
    >
      <div className="w-full h-full relative">
        <img
          src={product.image}
          alt={product.title}
          className="w-full h-full object-cover transition-transform duration-500"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent">
          <div className="absolute bottom-0 left-0 right-0 p-3">
            <h3 className="text-sm font-bold text-white/90 line-clamp-1">{product.title}</h3>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-sm font-semibold text-accent-green">{product.price}</span>
              <span className="text-xs text-white/50 line-through">{product.originalPrice}</span>
            </div>
            <p className="text-xs text-white/70 line-clamp-2 mt-1.5">{product.description}</p>
            <div className="flex items-center gap-2 mt-2">
              <a
                href={product.stripeLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="flex-1 flex items-center justify-center gap-1 py-2 rounded-lg text-xs font-semibold gradient-bg text-white active:brightness-90 transition-all"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                Buy Now
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
