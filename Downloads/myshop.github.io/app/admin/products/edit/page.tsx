'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Save, Trash2, AlertCircle, Sparkles, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { getAdminProductById, updateProduct, deleteProduct } from '@/backend/lib/admin-api';
import { ImagePicker } from '@/components/ImagePicker';

interface AIConfig {
  provider: string;
  apiKey: string;
  endpoint: string;
  model: string;
  temperature: number;
  maxTokens: number;
}

const defaultAIConfig: AIConfig = {
  provider: 'ollama',
  apiKey: '',
  endpoint: 'http://localhost:11434/api/chat',
  model: 'llama3.2',
  temperature: 0.7,
  maxTokens: 2000,
};

export default function EditProductPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const productId = searchParams.get('id');
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    image: '',
    category: 'Mindset' as 'Mindset' | 'Skillset' | 'Toolset',
    price: '',
    originalPrice: '',
    stripeLink: '',
    aiPrompt: '',
  });
  
  const [aiConfig, setAIConfig] = useState<AIConfig>(defaultAIConfig);
  const [generatingField, setGeneratingField] = useState<string | null>(null);

  useEffect(() => {
    const savedConfig = localStorage.getItem('ai_config');
    if (savedConfig) {
      setAIConfig({ ...defaultAIConfig, ...JSON.parse(savedConfig) });
    }
  }, []);

  useEffect(() => {
    if (productId) {
      loadProduct();
    } else {
      setError('No product ID provided');
      setIsLoading(false);
    }
  }, [productId]);

  async function loadProduct() {
    const product = await getAdminProductById(productId!);
    if (!product) {
      setError('Product not found');
      setIsLoading(false);
      return;
    }
    setFormData({
      title: product.title,
      description: product.description,
      image: product.image,
      category: product.category,
      price: product.price,
      originalPrice: product.originalPrice,
      stripeLink: product.stripeLink,
      aiPrompt: product.aiPrompt,
    });
    setIsLoading(false);
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // AI Generation Functions
  const callAI = async (prompt: string): Promise<string> => {
    const endpoint = aiConfig.provider === 'ollama' 
      ? aiConfig.endpoint || 'http://localhost:11434/api/chat'
      : aiConfig.provider === 'openai' || aiConfig.provider === 'anthropic'
        ? aiConfig.endpoint || 'https://api.openai.com/v1/chat/completions'
        : aiConfig.endpoint;

    const messages = [{ role: 'user', content: prompt }];

    if (aiConfig.provider === 'ollama') {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: aiConfig.model,
          messages,
          stream: false,
          options: { temperature: aiConfig.temperature, num_predict: aiConfig.maxTokens }
        })
      });
      if (!response.ok) throw new Error('AI request failed');
      const data = await response.json();
      return data.message?.content || '';
    } else {
      if (!aiConfig.apiKey) throw new Error('API key required');
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${aiConfig.apiKey}`
        },
        body: JSON.stringify({
          model: aiConfig.model,
          messages,
          temperature: aiConfig.temperature,
          max_tokens: aiConfig.maxTokens
        })
      });
      if (!response.ok) throw new Error('AI request failed');
      const data = await response.json();
      return data.choices?.[0]?.message?.content || '';
    }
  };

  const generateTitle = async () => {
    if (!formData.title && !formData.description) {
      alert('Please enter a topic or description first');
      return;
    }
    setGeneratingField('title');
    try {
      const context = formData.title || formData.description;
      const prompt = `Generate a catchy product title for: "${context}". 
Category: ${formData.category}
Return ONLY the title, nothing else. Keep it under 50 characters.`;
      const result = await callAI(prompt);
      setFormData(prev => ({ ...prev, title: result.trim().replace(/^["']|["']$/g, '') }));
    } catch (err) {
      setError('Failed to generate title');
    } finally {
      setGeneratingField(null);
    }
  };

  const generateDescription = async () => {
    if (!formData.title) {
      alert('Please enter a title first');
      return;
    }
    setGeneratingField('description');
    try {
      const prompt = `Write a compelling product description for: "${formData.title}"
Category: ${formData.category}
Price: ${formData.price || 'TBD'}

Make it persuasive and highlight benefits. Return ONLY the description, nothing else. Keep it under 200 characters.`;
      const result = await callAI(prompt);
      setFormData(prev => ({ ...prev, description: result.trim() }));
    } catch (err) {
      setError('Failed to generate description');
    } finally {
      setGeneratingField(null);
    }
  };

  const generateAIPrompt = async () => {
    if (!formData.title) {
      alert('Please enter a title first');
      return;
    }
    setGeneratingField('aiPrompt');
    try {
      const prompt = `Create a useful AI prompt that customers can use to learn more about: "${formData.title}"
Category: ${formData.category}

The prompt should help customers understand how this product can help them.
Return ONLY the prompt text, nothing else.`;
      const result = await callAI(prompt);
      setFormData(prev => ({ ...prev, aiPrompt: result.trim() }));
    } catch (err) {
      setError('Failed to generate AI prompt');
    } finally {
      setGeneratingField(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productId) return;
    
    setIsSaving(true);
    setError(null);

    const result = await updateProduct(productId, {
      title: formData.title,
      description: formData.description,
      image: formData.image,
      category: formData.category,
      price: formData.price,
      original_price: formData.originalPrice,
      stripe_link: formData.stripeLink,
      ai_prompt: formData.aiPrompt,
    });

    setIsSaving(false);

    if (result.success) {
      router.push('/admin/products');
    } else {
      setError(result.error || 'Failed to update product');
    }
  };

  const handleDelete = async () => {
    if (!productId) return;
    
    if (confirm('Are you sure you want to delete this product?')) {
      const result = await deleteProduct(productId);
      if (result.success) {
        router.push('/admin/products');
      } else {
        setError(result.error || 'Failed to delete product');
      }
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-4 border-accent-green/30 border-t-accent-green rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/products"
            className="p-2 rounded-lg glass-card hover:bg-white/10 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div className="flex-1">
            <h1 className="text-xl font-bold">Edit Product</h1>
            <p className="text-sm text-gray-500 truncate">{formData.title || 'Loading...'}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleDelete}
            className="flex-1 py-2.5 rounded-xl bg-red-500/10 text-red-400 text-sm font-medium hover:bg-red-500/20 transition-colors"
          >
            <Trash2 className="w-4 h-4 inline mr-1" />
            Delete
          </button>
          <button
            type="submit"
            form="product-form"
            disabled={isSaving}
            className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl gradient-bg text-white text-sm font-medium disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {isSaving ? 'Saving...' : 'Save'}
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-red-400 bg-red-500/10 p-3 rounded-xl text-sm">
          <AlertCircle className="w-4 h-4" />
          {error}
        </div>
      )}

      {/* Form */}
      <form id="product-form" onSubmit={handleSubmit} className="space-y-4">
        {/* Title */}
        <div className="glass-card rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs text-gray-400">Title *</label>
            <button
              type="button"
              onClick={generateTitle}
              disabled={generatingField !== null}
              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-accent-green/10 text-accent-green text-xs hover:bg-accent-green/20 transition-colors disabled:opacity-50"
            >
              {generatingField === 'title' ? (
                <><Loader2 className="w-3 h-3 animate-spin" /> Generating...</>
              ) : (
                <><Sparkles className="w-3 h-3" /> Generate</>
              )}
            </button>
          </div>
          <input
            type="text"
            name="title"
            value={formData.title}
            onChange={handleChange}
            required
            placeholder="Enter product title..."
            className="w-full px-3 py-2.5 rounded-lg bg-white/5 border-none focus:ring-2 focus:ring-accent-green/20 transition-all"
          />
        </div>

        {/* Description */}
        <div className="glass-card rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs text-gray-400">Description</label>
            <button
              type="button"
              onClick={generateDescription}
              disabled={generatingField !== null}
              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-accent-green/10 text-accent-green text-xs hover:bg-accent-green/20 transition-colors disabled:opacity-50"
            >
              {generatingField === 'description' ? (
                <><Loader2 className="w-3 h-3 animate-spin" /> Generating...</>
              ) : (
                <><Sparkles className="w-3 h-3" /> Generate</>
              )}
            </button>
          </div>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleChange}
            rows={3}
            placeholder="Product description..."
            className="w-full px-3 py-2.5 rounded-lg bg-white/5 border-none focus:ring-2 focus:ring-accent-green/20 transition-all resize-none"
          />
        </div>

        {/* Image */}
        <div className="glass-card rounded-xl p-4">
          <ImagePicker
            value={formData.image}
            onChange={(url: string) => setFormData(prev => ({ ...prev, image: url }))}
            label="Image"
            folder="will-napolini/products"
          />
        </div>

        {/* Pricing */}
        <div className="glass-card rounded-xl p-4 space-y-3">
          <h3 className="font-semibold text-sm">Pricing</h3>
          
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Price *</label>
              <input
                type="text"
                name="price"
                value={formData.price}
                onChange={handleChange}
                placeholder="$49"
                className="w-full px-3 py-2.5 rounded-lg bg-white/5 border-none focus:ring-2 focus:ring-accent-green/20 transition-all"
              />
            </div>
            <div>
              <label className="text-xs text-gray-400 mb-1 block">Original Price</label>
              <input
                type="text"
                name="originalPrice"
                value={formData.originalPrice}
                onChange={handleChange}
                placeholder="$99"
                className="w-full px-3 py-2.5 rounded-lg bg-white/5 border-none focus:ring-2 focus:ring-accent-green/20 transition-all"
              />
            </div>
          </div>
        </div>

        {/* Settings */}
        <div className="glass-card rounded-xl p-4 space-y-3">
          <h3 className="font-semibold text-sm">Settings</h3>
          
          <div>
            <label className="text-xs text-gray-400 mb-1 block">Category *</label>
            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              className="w-full px-3 py-2.5 rounded-lg bg-white/5 border-none focus:ring-2 focus:ring-accent-green/20 transition-all"
            >
              <option value="Mindset">Mindset</option>
              <option value="Skillset">Skillset</option>
              <option value="Toolset">Toolset</option>
            </select>
          </div>

          <div>
            <label className="text-xs text-gray-400 mb-1 block">Stripe Payment Link</label>
            <input
              type="url"
              name="stripeLink"
              value={formData.stripeLink}
              onChange={handleChange}
              placeholder="https://buy.stripe.com/..."
              className="w-full px-3 py-2.5 rounded-lg bg-white/5 border-none focus:ring-2 focus:ring-accent-green/20 transition-all"
            />
          </div>
        </div>

        {/* AI Prompt */}
        <div className="glass-card rounded-xl p-4">
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs text-gray-400">AI Prompt for Customers</label>
            <button
              type="button"
              onClick={generateAIPrompt}
              disabled={generatingField !== null}
              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-accent-green/10 text-accent-green text-xs hover:bg-accent-green/20 transition-colors disabled:opacity-50"
            >
              {generatingField === 'aiPrompt' ? (
                <><Loader2 className="w-3 h-3 animate-spin" /> Generating...</>
              ) : (
                <><Sparkles className="w-3 h-3" /> Generate</>
              )}
            </button>
          </div>
          <textarea
            name="aiPrompt"
            value={formData.aiPrompt}
            onChange={handleChange}
            rows={4}
            placeholder="A prompt customers can use with AI to learn about this product..."
            className="w-full px-3 py-2.5 rounded-lg bg-white/5 border-none focus:ring-2 focus:ring-accent-green/20 transition-all resize-none"
          />
        </div>
      </form>
    </div>
  );
}