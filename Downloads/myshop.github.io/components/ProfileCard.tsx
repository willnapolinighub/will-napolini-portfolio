'use client';

import { ThemeToggle } from './ThemeToggle';
import { Send, Twitter, Instagram, Github } from 'lucide-react';

const socialLinks = [
  { href: 'https://t.me/willnapolini', icon: Send, label: 'Telegram' },
  { href: 'https://twitter.com/willnapolini', icon: Twitter, label: 'Twitter' },
  { href: 'https://instagram.com/willnapolini', icon: Instagram, label: 'Instagram' },
  { href: 'https://github.com/willnapolini', icon: Github, label: 'GitHub' },
];

export function ProfileCard() {
  return (
    <div className="glass-card rounded-2xl p-3 shadow-xl relative flex-shrink-0">
      <div className="flex justify-end items-center mb-2">
        <ThemeToggle />
      </div>
      
      <div className="flex justify-center mb-3">
        <img
          src="https://avatars.githubusercontent.com/u/192521042?v=4"
          alt="Will Napolini"
          width={96}
          height={96}
          className="w-24 h-24 rounded-full object-cover profile-img"
          loading="lazy"
        />
      </div>
      
      <h1 className="text-lg font-bold text-center mb-1">
        <span className="gradient-text">Will Napolini</span>
      </h1>
      
      <p className="text-center opacity-80 mb-3 text-xs">
        Mindset • Skillset • Toolset
      </p>
      
      <div className="grid grid-cols-4 gap-1.5 px-1">
        {socialLinks.map((link) => (
          <a
            key={link.label}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className="social-icon glass-card rounded-xl p-2.5 flex items-center justify-center transition-transform active:scale-95"
            aria-label={link.label}
          >
            <link.icon className="w-4 h-4 text-accent-green" />
          </a>
        ))}
      </div>
    </div>
  );
}
