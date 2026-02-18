'use client';

import { useState } from 'react';
import { BlogPost, ShopProduct, Category } from '@/lib/types';
import { BlogCard } from './BlogCard';
import { ShopCard } from './ShopCard';
import { CategoryFilter } from './CategoryFilter';
import { ContextChat } from './ContextChat';

const categories: Category[] = ['All', 'Mindset', 'Skillset', 'Toolset'];

interface PortfolioSectionProps {
  initialPosts: BlogPost[];
  initialProducts: ShopProduct[];
}

export function PortfolioSection({ initialPosts, initialProducts }: PortfolioSectionProps) {
  const [isShopMode, setIsShopMode] = useState(false);
  const [activeFilter, setActiveFilter] = useState<Category>('All');
  const [selectedPost, setSelectedPost] = useState<BlogPost | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<ShopProduct | null>(null);

  // Use server-provided data directly — no client-side re-fetch
  // (env vars ADMIN_API_URL/ADMIN_API_KEY are server-only and unavailable in browser)
  const posts = initialPosts;
  const products = initialProducts;

  const filteredPosts = activeFilter === 'All'
    ? posts
    : posts.filter(post => post.category === activeFilter);

  const filteredProducts = activeFilter === 'All'
    ? products
    : products.filter(product => product.category === activeFilter);

  const handleProductClick = (product: ShopProduct) => {
    setSelectedProduct(product);
  };

  const handlePostClick = (post: BlogPost) => {
    setSelectedPost(post);
  };

  const closeChat = () => {
    setSelectedProduct(null);
    setSelectedPost(null);
  };

  return (
    <>
      <div className="glass-card rounded-2xl p-3 mb-2 shadow-xl relative flex-1 min-h-0 flex flex-col">
        {/* Toggle Switch */}
        <div className="absolute top-3 right-3 z-10">
          <button
            onClick={() => setIsShopMode(!isShopMode)}
            className="glass-card flex items-center w-[60px] h-6 px-1 rounded-full cursor-pointer overflow-hidden gradient-bg"
            role="switch"
            aria-checked={isShopMode}
          >
            <span
              className={`absolute top-[2px] w-5 h-5 rounded-full bg-white/90 transition-transform duration-300 ${
                isShopMode ? 'translate-x-[32px]' : 'translate-x-[2px]'
              }`}
            />
          </button>
        </div>

        {/* Section Title */}
        <h3 className="font-semibold text-lg mb-3">
          <span className="gradient-text">{isShopMode ? 'Shop' : 'Blog'}</span>
        </h3>

        {/* Category Filters */}
        <div className="mb-3">
          <CategoryFilter
            categories={categories}
            activeFilter={activeFilter}
            onFilterChange={setActiveFilter}
          />
        </div>

        {/* Content */}
        {isShopMode ? (
          <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory scrollbar-thin py-1 pr-2">
            {filteredProducts.map((product) => (
              <ShopCard
                key={product.id}
                product={product}
                onInfoClick={() => handleProductClick(product)}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-2 flex-1 overflow-y-auto scrollbar-thin">
            {filteredPosts.map((post) => (
              <BlogCard
                key={post.id}
                post={post}
                onClick={() => handlePostClick(post)}
              />
            ))}
          </div>
        )}
      </div>

      {/* AI Chat for Products */}
      <ContextChat
        isOpen={!!selectedProduct}
        onClose={closeChat}
        product={selectedProduct || undefined}
      />

      {/* AI Chat for Blog Posts */}
      <ContextChat
        isOpen={!!selectedPost}
        onClose={closeChat}
        blog={selectedPost || undefined}
      />
    </>
  );
}
