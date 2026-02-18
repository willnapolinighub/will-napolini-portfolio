'use client';

import { BlogPost } from '@/lib/types';
import { Clock } from 'lucide-react';

interface BlogCardProps {
  post: BlogPost;
  onClick: () => void;
}

export function BlogCard({ post, onClick }: BlogCardProps) {
  return (
    <div
      className="blog-card"
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onClick()}
    >
      <div className="w-full h-[120px] rounded-xl overflow-hidden relative">
        <img
          src={post.image}
          alt={post.title}
          className="w-full h-full object-cover transition-transform duration-300"
          loading="lazy"
        />
        <div className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full text-[9px] font-semibold uppercase text-white gradient-bg">
          {post.category}
        </div>
      </div>
      
      <div className="flex flex-col gap-1.5 mt-2">
        <h3 className="text-sm font-bold leading-tight gradient-text">
          {post.title}
        </h3>
        <p className="text-xs opacity-70 line-clamp-2">
          {post.description}
        </p>
        
        <div className="flex items-center justify-between mt-1">
          <div className="flex items-center gap-1.5">
            <div className="w-6 h-6 rounded-full gradient-bg p-0.5 flex-shrink-0">
              <img
                src="https://avatars.githubusercontent.com/u/192521042?v=4"
                alt="Will Napolini"
                className="w-full h-full rounded-full object-cover"
                loading="lazy"
              />
            </div>
            <span className="text-xs font-medium gradient-text">Will Napolini</span>
          </div>
          <span className="text-[10px] opacity-50 flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {post.readTime}
          </span>
        </div>
      </div>
    </div>
  );
}
