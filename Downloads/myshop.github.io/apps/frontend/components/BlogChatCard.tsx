'use client';

import { Clock, ArrowRight } from 'lucide-react';
import { BlogPost } from '@/lib/types';

interface BlogChatCardProps {
  post: BlogPost;
  compact?: boolean;
}

export function BlogChatCard({ post, compact = false }: BlogChatCardProps) {
  if (compact) {
    return (
      <div className="flex items-center gap-3 p-2 rounded-xl bg-white/10 dark:bg-white/5 border border-white/20 dark:border-white/10 max-w-[250px]">
        <img
          src={post.image}
          alt={post.title}
          className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
        />
        <div className="flex-1 min-w-0">
          <h4 className="text-xs font-semibold truncate">{post.title}</h4>
          <div className="flex items-center gap-1 text-[10px] opacity-50">
            <Clock className="w-3 h-3" />
            <span>{post.readTime}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col rounded-xl bg-white/10 dark:bg-white/5 border border-white/20 dark:border-white/10 overflow-hidden max-w-[280px] shadow-lg">
      <div className="relative h-32">
        <img
          src={post.image}
          alt={post.title}
          className="w-full h-full object-cover"
        />
        <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-semibold gradient-bg text-white">
          {post.category}
        </div>
      </div>
      <div className="p-3">
        <h4 className="text-sm font-bold mb-1">{post.title}</h4>
        <p className="text-xs opacity-70 line-clamp-2 mb-2">{post.description}</p>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 text-xs opacity-50">
            <Clock className="w-3 h-3" />
            <span>{post.readTime}</span>
          </div>
          <div className="flex items-center gap-1 px-3 py-1.5 rounded-lg gradient-bg text-white text-xs font-semibold">
            Read More
            <ArrowRight className="w-3 h-3" />
          </div>
        </div>
      </div>
    </div>
  );
}
