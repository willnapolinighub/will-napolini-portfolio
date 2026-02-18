import { BlogPost, ShopProduct } from './types';

// Blog posts data
const blogPosts: BlogPost[] = [
  {
    id: 'post1',
    title: '5 Ways to Build a Growth Mindset',
    description: 'Discover practical strategies to cultivate a mindset that embraces challenges and growth.',
    image: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?q=80&w=2670',
    category: 'Mindset',
    date: 'June 15, 2025',
    readTime: '5 min read',
    content: '<p>Developing a growth mindset is essential for personal and professional success. Here are 5 practical ways to cultivate this powerful way of thinking...</p>',
    aiPrompt: `The user is interested in the blog post "5 Ways to Build a Growth Mindset". 

Key insights from this article:
1. Practice Gratitude - Start each day listing 3 things you're grateful for
2. Embrace Failure - See setbacks as learning opportunities  
3. Read Daily - Feed your mind with positive content
4. Surround Yourself - Build a supportive network
5. Set Clear Goals - Define what success means to you

This article teaches readers how to shift from a fixed mindset to a growth mindset. Engage in meaningful discussion about mindset development. If the user wants to go deeper, suggest our Mindset Mastery Course as a next step.`
  },
  {
    id: 'post2',
    title: 'Mastering Communication Skills',
    description: 'Learn the art of effective communication and how it can transform your relationships.',
    image: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?q=80&w=2670',
    category: 'Skillset',
    date: 'July 22, 2025',
    readTime: '7 min read',
    content: '<p>Communication is the foundation of all relationships. Master these skills to become a more effective communicator...</p>',
    aiPrompt: `The user is interested in the blog post "Mastering Communication Skills".

Key insights from this article:
- Active listening is more important than speaking
- Non-verbal cues make up 70% of communication
- Clarity and brevity are powerful tools
- Empathy builds stronger connections

This article helps readers improve their communication abilities. Discuss practical tips and share examples. If the user wants structured skill development, suggest our Skill Development Kit.`
  },
  {
    id: 'post3',
    title: 'Top Productivity Tools for 2025',
    description: 'Discover the best tools to supercharge your productivity and get more done.',
    image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=2615',
    category: 'Toolset',
    date: 'August 10, 2025',
    readTime: '6 min read',
    content: '<p>The right tools can make all the difference in your productivity. Here are our top picks for 2025...</p>',
    aiPrompt: `The user is interested in the blog post "Top Productivity Tools for 2025".

Key insights from this article:
- Notion for all-in-one workspace
- Todoist for task management
- Calendar blocking for time management
- Focus@Will for concentration
- Zapier for automation

This article showcases the best productivity tools available. Help the user understand which tools fit their needs. If they want a comprehensive productivity system, suggest our Productivity Toolkit.`
  }
];

// Shop products data
const shopProducts: ShopProduct[] = [
  {
    id: 'product1',
    title: 'Mindset Mastery Course',
    description: 'Transform your thinking with this comprehensive mindset training program.',
    image: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?q=80&w=2672',
    category: 'Mindset',
    price: '$97',
    originalPrice: '$197',
    stripeLink: 'https://buy.stripe.com/test',
    aiPrompt: `PRODUCT: Mindset Mastery Course
PRICE: $97 (50% off from $197)
CATEGORY: Mindset Development

WHAT'S INCLUDED:
- 12 comprehensive video modules
- Downloadable workbooks and exercises
- Private community access
- Lifetime updates
- 30-day money-back guarantee

KEY BENEFITS:
- Reprogram limiting beliefs
- Build unshakeable confidence
- Develop resilience strategies
- Create lasting positive habits

YOUR GOAL: Help the user understand how this course can transform their mindset. Address any objections about price (remind them it's 50% off). If they're ready to buy, provide the link: https://buy.stripe.com/test`
  },
  {
    id: 'product2',
    title: 'Skill Development Kit',
    description: 'Everything you need to accelerate your learning and master new skills.',
    image: 'https://images.unsplash.com/photo-1553877522-43269d4ea984?q=80&w=2670',
    category: 'Skillset',
    price: '$49',
    originalPrice: '$99',
    stripeLink: 'https://buy.stripe.com/test',
    aiPrompt: `PRODUCT: Skill Development Kit
PRICE: $49 (50% off from $99)
CATEGORY: Skill Development

WHAT'S INCLUDED:
- Rapid learning framework guide
- Skill tracking templates
- Practice routine builders
- Progress tracking system
- Access to skill-specific resources

KEY BENEFITS:
- Learn any skill 10x faster
- Structured practice methods
- Avoid common learning pitfalls
- Build expertise systematically

YOUR GOAL: Help the user understand how to accelerate their learning journey. Highlight the value of structured skill development. If ready to purchase: https://buy.stripe.com/test`
  },
  {
    id: 'product3',
    title: 'Productivity Toolkit',
    description: 'Premium tools and resources to boost your productivity by 200%.',
    image: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=2615',
    category: 'Toolset',
    price: '$79',
    originalPrice: '$149',
    stripeLink: 'https://buy.stripe.com/test',
    aiPrompt: `PRODUCT: Productivity Toolkit
PRICE: $79 (47% off from $149)
CATEGORY: Productivity Tools

WHAT'S INCLUDED:
- Notion productivity templates
- Time blocking calendar system
- Goal tracking dashboard
- Weekly review templates
- Focus session guides
- Automation scripts

KEY BENEFITS:
- Save 10+ hours per week
- Eliminate decision fatigue
- Build sustainable systems
- Track and measure progress

YOUR GOAL: Help the user understand how proper systems transform productivity. Emphasize time savings and ROI. If ready to purchase: https://buy.stripe.com/test`
  }
];

export function getBlogPosts(): BlogPost[] {
  return blogPosts;
}

export function getShopProducts(): ShopProduct[] {
  return shopProducts;
}

export function getBlogPostById(id: string): BlogPost | undefined {
  return blogPosts.find(post => post.id === id);
}

export function getShopProductById(id: string): ShopProduct | undefined {
  return shopProducts.find(product => product.id === id);
}