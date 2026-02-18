'use client';

import { ShoppingBag, ExternalLink } from 'lucide-react';
import { ShopProduct } from '@/lib/types';

interface ProductChatCardProps {
  product: ShopProduct;
  compact?: boolean;
}

export function ProductChatCard({ product, compact = false }: ProductChatCardProps) {
  if (compact) {
    return (
      <div className="flex items-center gap-3 p-2 rounded-xl bg-white/10 dark:bg-white/5 border border-white/20 dark:border-white/10 max-w-[250px]">
        <img
          src={product.image}
          alt={product.title}
          className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
        />
        <div className="flex-1 min-w-0">
          <h4 className="text-xs font-semibold truncate">{product.title}</h4>
          <div className="flex items-center gap-1">
            <span className="text-sm font-bold text-accent-green">{product.price}</span>
            <span className="text-[10px] opacity-50 line-through">{product.originalPrice}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col rounded-xl bg-white/10 dark:bg-white/5 border border-white/20 dark:border-white/10 overflow-hidden max-w-[200px] shadow-lg aspect-[9/16]">
      <div className="relative flex-1">
        <img
          src={product.image}
          alt={product.title}
          className="w-full h-full object-cover"
        />
        <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-semibold gradient-bg text-white">
          {product.category}
        </div>
      </div>
      <div className="p-3">
        <h4 className="text-sm font-bold mb-1">{product.title}</h4>
        <p className="text-xs opacity-70 line-clamp-2 mb-2">{product.description}</p>
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-1">
            <span className="text-lg font-bold text-accent-green">{product.price}</span>
            <span className="text-xs opacity-50 line-through">{product.originalPrice}</span>
          </div>
          <a
            href={product.stripeLink}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-1 py-2 rounded-lg gradient-bg text-white text-xs font-semibold active:scale-95 transition-transform"
          >
            <ShoppingBag className="w-3 h-3" />
            Buy Now
          </a>
        </div>
      </div>
    </div>
  );
}
