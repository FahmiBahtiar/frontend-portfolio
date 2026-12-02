'use client';

import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, X, RotateCcw, Bot, ExternalLink } from 'lucide-react';
import { useChatbot } from '@/lib/hooks/useChatbot';
import { ChatMessageList } from './ChatMessageList';
import { ChatInput } from './ChatInput';

const EASE = [0.22, 1, 0.36, 1] as const;

export function ChatWidget({ initialOpen = false }: { initialOpen?: boolean }) {
  const {
    isOpen,
    setIsOpen,
    messages,
    isLoading,
    error,
    sendMessage,
    clearChat,
    isLimitReached,
  } = useChatbot(initialOpen);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, setIsOpen]);

  return (
    <div lang="id" className="fixed bottom-4 right-4 z-50 flex flex-col items-end">
      {/* Expandable Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            role="dialog"
            aria-label="Mochi asisten portofolio"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.2, ease: EASE }}
            className="w-[90vw] sm:w-96 h-[512px] max-h-[80vh] flex flex-col rounded-2xl bg-white border border-[#0c282d]/15 shadow-xl overflow-hidden mb-3"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-[#F7FBFB] border-b border-[#0c282d]/10">
              <div className="flex items-center gap-2.5">
                <div className="relative w-8 h-8 rounded-lg bg-[#0c282d] flex items-center justify-center text-white">
                  <Bot className="w-4 h-4" strokeWidth={1.5} />
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-600 border-2 border-white" />
                </div>
                <div>
                  <h3 className="font-medium text-sm text-[#0c282d] leading-tight">
                    Mochi
                  </h3>
                  <p className="text-xs text-[#476f77] leading-tight">
                    Asisten portofolio Fahmi · Online
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={clearChat}
                    title="Bersihkan percakapan"
                    aria-label="Bersihkan percakapan"
                    className="p-1.5 rounded-lg text-[#476f77] hover:text-[#0c282d] hover:bg-[#E2F4F3] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  title="Tutup chat"
                  aria-label="Tutup chat"
                  className="p-1.5 rounded-lg text-[#476f77] hover:text-[#0c282d] hover:bg-[#E2F4F3] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            {/* Error Notification */}
            {error && (
              <div className="bg-red-50 text-red-700 text-xs px-4 py-2 border-b border-red-200">
                {error}
              </div>
            )}

            {/* Message List */}
            <ChatMessageList messages={messages} isLoading={isLoading} />

            {/* Session Limit Banner */}
            {isLimitReached && (
              <div className="px-4 py-2 bg-amber-50 border-t border-amber-200 text-amber-800 text-xs flex items-center justify-between">
                <span>Batas 20 pesan tercapai</span>
                <a
                  href="#contact"
                  onClick={() => setIsOpen(false)}
                  className="inline-flex items-center gap-1 font-medium underline hover:text-amber-900 ml-2"
                >
                  Kontak <ExternalLink className="w-3 h-3" strokeWidth={1.5} />
                </a>
              </div>
            )}

            {/* Input Bar */}
            <ChatInput
              onSend={sendMessage}
              isLoading={isLoading}
              disabled={isLimitReached}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Compact Toggle Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-2 h-11 px-4 rounded-xl bg-[#0c282d] hover:bg-[#163e46] text-white text-xs font-medium shadow-sm border border-[#0c282d]/15 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891b2] focus-visible:ring-offset-2"
        aria-label={isOpen ? 'Tutup chatbot' : 'Buka chatbot Mochi'}
      >
        {isOpen ? (
          <>
            <X className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
            <span>Tutup</span>
          </>
        ) : (
          <>
            <MessageSquare className="w-4 h-4 text-[#6FD4E1]" strokeWidth={1.5} aria-hidden="true" />
            <span>Tanya Mochi</span>
          </>
        )}
      </button>
    </div>
  );
}
