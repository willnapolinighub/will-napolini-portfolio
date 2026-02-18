'use client';

import { Category } from '@/lib/types';

interface CategoryFilterProps {
  categories: Category[];
  activeFilter: Category;
  onFilterChange: (category: Category) => void;
}

export function CategoryFilter({
  categories,
  activeFilter,
  onFilterChange,
}: CategoryFilterProps) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
      {categories.map((category) => (
        <button
          key={category}
          onClick={() => onFilterChange(category)}
          className={`category-filter ${activeFilter === category ? 'active' : ''}`}
        >
          {category}
        </button>
      ))}
    </div>
  );
}