import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Tailwind class merger
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Re-export API functions
export {
  getBlogPosts,
  getBlogPostById,
  getBlogPostsByCategory,
  getShopProducts,
  getShopProductById,
  getShopProductsByCategory,
  subscribeToNewsletter,
  sendChatMessage,
} from './api';

// Legacy exports for backwards compatibility
export { getBlogPosts as getStaticBlogPosts, getShopProducts as getStaticShopProducts } from './data';
