import { ProfileCard } from '@/components/ProfileCard';
import { PortfolioSection } from '@/components/PortfolioSection';
import { ContactSection } from '@/components/ContactSection';
import { getBlogPosts, getShopProducts } from '@/lib/api';

export default async function HomePage() {
  const posts = await getBlogPosts();
  const products = await getShopProducts();

  return (
    <main className="flex flex-col h-full gap-2">
      <ProfileCard />
      <PortfolioSection initialPosts={posts} initialProducts={products} />
      <ContactSection />
    </main>
  );
}
