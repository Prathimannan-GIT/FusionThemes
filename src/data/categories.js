import { templates } from './templates.js';

const baseCategories = [
  {
    id: 'business',
    slug: 'business',
    name: 'Business',
    icon: 'Briefcase',
    color: 'text-purple-600 bg-purple-50 dark:bg-purple-950/40 dark:text-purple-400',
    borderColor: 'border-purple-200 dark:border-purple-800/40',
    description: 'Corporate, consulting, financial services, and agency templates.'
  },
  {
    id: 'portfolio',
    slug: 'portfolio',
    name: 'Portfolio',
    icon: 'User',
    color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/40 dark:text-blue-400',
    borderColor: 'border-blue-200 dark:border-blue-800/40',
    description: 'Showcase your personal work, resume, and creative projects.'
  },
  {
    id: 'ecommerce',
    slug: 'ecommerce',
    name: 'eCommerce',
    icon: 'ShoppingBag',
    color: 'text-pink-600 bg-pink-50 dark:bg-pink-950/40 dark:text-pink-400',
    borderColor: 'border-pink-200 dark:border-pink-800/40',
    description: 'Online store fronts, fashion, electronics, and digital products.'
  },
  {
    id: 'blog',
    slug: 'blog',
    name: 'Blog',
    icon: 'FileText',
    color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-400',
    borderColor: 'border-amber-200 dark:border-amber-800/40',
    description: 'Magazines, news publications, personal blogs, and editorial themes.'
  },
  {
    id: 'technology',
    slug: 'technology',
    name: 'Technology',
    icon: 'Cpu',
    color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 dark:text-indigo-400',
    borderColor: 'border-indigo-200 dark:border-indigo-800/40',
    description: 'Software development, IT services, AI tools, and tech startup designs.'
  },
  {
    id: 'education',
    slug: 'education',
    name: 'Education',
    icon: 'GraduationCap',
    color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-400',
    borderColor: 'border-emerald-200 dark:border-emerald-800/40',
    description: 'Universities, online courses, LMS systems, and academy layouts.'
  },
  {
    id: 'medical',
    slug: 'medical',
    name: 'Medical & Health',
    icon: 'HeartPulse',
    color: 'text-cyan-600 bg-cyan-50 dark:bg-cyan-950/40 dark:text-cyan-400',
    borderColor: 'border-cyan-200 dark:border-cyan-800/40',
    description: 'Hospitals, clinics, fitness centers, and wellness platforms.'
  },
  {
    id: 'creative',
    slug: 'creative',
    name: 'Creative Agency',
    icon: 'Palette',
    color: 'text-violet-600 bg-violet-50 dark:bg-violet-950/40 dark:text-violet-400',
    borderColor: 'border-violet-200 dark:border-violet-800/40',
    description: 'Design studios, branding agencies, photography, and video.'
  },
  {
    id: 'real-estate',
    slug: 'real-estate',
    name: 'Real Estate',
    icon: 'Building2',
    color: 'text-orange-600 bg-orange-50 dark:bg-orange-950/40 dark:text-orange-400',
    borderColor: 'border-orange-200 dark:border-orange-800/40',
    description: 'Property listings, realtors, architecture, and booking sites.'
  },
  {
    id: 'entertainment',
    slug: 'entertainment',
    name: 'Entertainment',
    icon: 'Film',
    color: 'text-red-600 bg-red-50 dark:bg-red-950/40 dark:text-red-400',
    borderColor: 'border-red-200 dark:border-red-800/40',
    description: 'Music artists, podcast shows, gaming, and event streaming.'
  },
  {
    id: 'landing-page',
    slug: 'landing-page',
    name: 'Landing Page',
    icon: 'Rocket',
    color: 'text-rose-600 bg-rose-50 dark:bg-rose-950/40 dark:text-rose-400',
    borderColor: 'border-rose-200 dark:border-rose-800/40',
    description: 'High-converting lead generation and marketing landing pages.'
  },
  {
    id: 'saas',
    slug: 'saas',
    name: 'SaaS & App',
    icon: 'Cloud',
    color: 'text-teal-600 bg-teal-50 dark:bg-teal-950/40 dark:text-teal-400',
    borderColor: 'border-teal-200 dark:border-teal-800/40',
    description: 'Software-as-a-service web apps, mobile app landing pages, and APIs.'
  },
  {
    id: 'construction',
    slug: 'construction',
    name: 'Construction',
    icon: 'HardHat',
    color: 'text-yellow-600 bg-yellow-50 dark:bg-yellow-950/40 dark:text-yellow-400',
    borderColor: 'border-yellow-200 dark:border-yellow-800/40',
    description: 'Building, architecture, engineering, and renovation templates.'
  },
  {
    id: 'automotive',
    slug: 'automotive',
    name: 'Automotive',
    icon: 'Car',
    color: 'text-sky-600 bg-sky-50 dark:bg-sky-950/40 dark:text-sky-400',
    borderColor: 'border-sky-200 dark:border-sky-800/40',
    description: 'Car dealerships, auto repair, rental agencies, and parts stores.'
  },
  {
    id: 'ai-tools',
    slug: 'ai-tools',
    name: 'AI & Machine Learning',
    icon: 'Sparkles',
    color: 'text-violet-600 bg-violet-50 dark:bg-violet-950/40 dark:text-violet-400',
    borderColor: 'border-violet-200 dark:border-violet-800/40',
    description: 'AI SaaS platforms, neural tools, generative copilot wrappers, and LLM interfaces.'
  },
  {
    id: 'crypto-web3',
    slug: 'crypto-web3',
    name: 'Crypto & Web3',
    icon: 'Coins',
    color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-400',
    borderColor: 'border-amber-200 dark:border-amber-800/40',
    description: 'DeFi exchanges, Web3 wallet dashboards, NFT marketplaces, and staking apps.'
  },
  {
    id: 'restaurant-food',
    slug: 'restaurant-food',
    name: 'Restaurant & Food',
    icon: 'Utensils',
    color: 'text-orange-600 bg-orange-50 dark:bg-orange-950/40 dark:text-orange-400',
    borderColor: 'border-orange-200 dark:border-orange-800/40',
    description: 'Fine dining bistros, cafes, cloud kitchens, online food ordering, and culinary sites.'
  },
  {
    id: 'fitness-gym',
    slug: 'fitness-gym',
    name: 'Fitness & Gym',
    icon: 'Dumbbell',
    color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-400',
    borderColor: 'border-emerald-200 dark:border-emerald-800/40',
    description: 'Gym clubs, personal fitness coaches, workout tracking portals, and yoga studios.'
  },
  {
    id: 'agriculture',
    slug: 'agriculture',
    name: 'Agriculture',
    icon: 'Sprout',
    color: 'text-lime-700 bg-lime-50 dark:bg-lime-950/40 dark:text-lime-400',
    borderColor: 'border-lime-200 dark:border-lime-800/40',
    description: 'Smart farming, agritech platforms, organic farms, crop analytics, and agribusiness.'
  }
];

// Dynamically compute exact template count for every category based on actual templates array
export const categories = baseCategories.map(cat => ({
  ...cat,
  count: templates.filter(t => t.category === cat.slug || t.category === cat.id).length
}));
