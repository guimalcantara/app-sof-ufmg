/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { cn } from '@/lib/utils';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export default function Logo({ className, size = 'md' }: LogoProps) {
  const sizes = {
    sm: 'h-12',
    md: 'h-20',
    lg: 'h-32',
  };

  return (
    <div className={cn("flex flex-col items-center justify-center select-none", className)}>
      <img 
        src="/logo-sof-ufmg.png" 
        alt="SOF UFMG Logo" 
        className={cn("object-contain transition-all duration-300", sizes[size])}
        referrerPolicy="no-referrer"
        onError={(e) => {
          // Fallback if image not found: Show a clean text-based logo
          const target = e.currentTarget;
          target.style.display = 'none';
          const parent = target.parentElement;
          if (parent) {
            parent.innerHTML = `
              <div class="flex flex-col items-center">
                <span class="text-4xl font-black text-[#0059a4] tracking-tighter">SOF</span>
                <span class="text-xl font-bold text-[#1a1a1a] tracking-tight -mt-1">UFMG</span>
              </div>
            `;
          }
        }}
      />
    </div>
  );
}
