'use client';

import { useState } from 'react';
import { Mail, Send, CheckCircle, AlertCircle } from 'lucide-react';
import { Modal } from './Modal';
import { ChatBot } from './ChatBot';
import { subscribeToNewsletter } from '@/lib/api';

export function ContactSection() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);
    
    const result = await subscribeToNewsletter(email);
    
    setIsSubmitting(false);
    
    if (result.success) {
      setIsSubscribed(true);
      // Reset after showing success
      setTimeout(() => {
        setIsModalOpen(false);
        setEmail('');
        setIsSubscribed(false);
      }, 2000);
    } else {
      setError(result.message);
    }
  };

  return (
    <>
      <div className="flex gap-2 flex-shrink-0">
        <button
          onClick={() => setIsModalOpen(true)}
          className="action-btn glass-card rounded-xl p-2.5 flex items-center space-x-2 min-h-[50px] shadow-xl flex-1 text-left active:scale-[0.98] transition-transform"
        >
          <div className="w-8 h-8 rounded-lg flex items-center justify-center gradient-bg">
            <Mail className="w-4 h-4 text-white" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-sm gradient-text">Newsletter</h3>
            <p className="text-[10px] opacity-70">Subscribe for updates</p>
          </div>
        </button>

        <ChatBot />
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title=""
      >
        {isSubscribed ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <CheckCircle className="w-16 h-16 text-cyan-400 mb-4" />
            <h3 className="text-xl font-bold mb-2">You&apos;re Subscribed!</h3>
            <p className="text-sm opacity-70">Check your inbox for your free guide.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Lead Magnet Container */}
            <div className="flex flex-col sm:flex-row gap-4 items-center p-4 rounded-xl bg-gradient-to-br from-cyan-400/10 to-accent-blue/10 border border-white/20">
              {/* Book/Image Placeholder */}
              <div className="relative w-28 h-36 flex-shrink-0 rounded-lg overflow-hidden shadow-xl gradient-bg">
                <div className="absolute inset-0 flex flex-col items-center justify-center p-3 text-white">
                  <div className="w-8 h-10 border-2 border-white/80 rounded-sm mb-2 flex items-center justify-center">
                    <span className="text-xs font-bold">PDF</span>
                  </div>
                  <span className="text-[10px] font-semibold text-center leading-tight">FREE GUIDE</span>
                </div>
                {/* Book spine effect */}
                <div className="absolute left-0 top-0 bottom-0 w-2 bg-black/20"></div>
              </div>
              
              {/* Lead Magnet Text */}
              <div className="flex-1 text-center sm:text-left">
                <h3 className="text-lg font-bold gradient-text mb-1">
                  📚 The Ultimate Guide to Mindset Mastery
                </h3>
                <p className="text-xs opacity-70 mb-2">
                  A 25-page practical guide to transforming your thinking and achieving your goals.
                </p>
                <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/20">✓ Proven Strategies</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/20">✓ Action Steps</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/20">✓ Free Forever</span>
                </div>
              </div>
            </div>

            <div className="text-center">
              <p className="text-sm font-medium">Subscribe to get your free guide:</p>
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium mb-1">
                Email Address
              </label>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="your@email.com"
                className="w-full px-3 py-2 rounded-lg bg-white/80 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20 transition-all"
              />
            </div>

            <div className="flex justify-center pt-4 border-t border-gray-200 dark:border-gray-700">
              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-primary flex items-center gap-2 disabled:opacity-50"
              >
                {isSubmitting ? (
                  'Subscribing...'
                ) : (
                  <>
                    Subscribe
                    <Send className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>

            {error && (
              <div className="flex items-center gap-2 text-red-500 text-sm justify-center">
                <AlertCircle className="w-4 h-4" />
                {error}
              </div>
            )}
            
            <p className="text-xs text-center opacity-50 mt-2">
              We respect your privacy. Unsubscribe at any time.
            </p>
          </form>
        )}
      </Modal>
    </>
  );
}