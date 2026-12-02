'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { MessageSquare } from 'lucide-react';

const ChatWidget = dynamic(
  () => import('./ChatWidget').then((mod) => ({ default: mod.ChatWidget })),
  { ssr: false }
);

export function ChatWidgetWrapper() {
  const pathname = usePathname();
  const [activated, setActivated] = useState(false);

  // Hide widget completely on admin management and maintenance routes
  if (
    !pathname ||
    pathname.startsWith('/admin') ||
    pathname.startsWith('/maintenance')
  ) {
    return null;
  }

  if (activated) {
    return <ChatWidget initialOpen />;
  }

  const preloadChat = () => {
    void import('./ChatWidget');
  };

  return (
    <div lang="id" className="fixed bottom-4 right-4 z-50 flex flex-col items-end">
      <button
        type="button"
        onPointerEnter={preloadChat}
        onFocus={preloadChat}
        onClick={() => setActivated(true)}
        className="inline-flex items-center gap-2 h-11 px-4 rounded-xl bg-[#0c282d] hover:bg-[#163e46] text-white text-xs font-medium shadow-sm border border-[#0c282d]/15 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891b2] focus-visible:ring-offset-2"
        aria-label="Buka chatbot Mochi"
      >
        <MessageSquare className="w-4 h-4 text-[#6FD4E1]" strokeWidth={1.5} aria-hidden="true" />
        <span>Tanya Mochi</span>
      </button>
    </div>
  );
}
