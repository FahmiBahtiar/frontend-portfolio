'use client';

import React, { useEffect, useRef } from 'react';
import { User, Bot, Loader2 } from 'lucide-react';
import type { ChatMessage } from '@/lib/hooks/useChatbot';
import { MarkdownRenderer } from './MarkdownRenderer';

interface ChatMessageListProps {
  messages: ChatMessage[];
  isLoading: boolean;
}

export function ChatMessageList({ messages, isLoading }: ChatMessageListProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isLoading]);

  const activeMessages = messages.filter((msg) => msg.content.trim().length > 0);
  const lastMessage = messages[messages.length - 1];
  const isWaitingForFirstChunk =
    isLoading && (!lastMessage || lastMessage.role === 'user' || !lastMessage.content);

  return (
    <div
      ref={scrollContainerRef}
      className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#F7FBFB] overscroll-contain"
    >
      {activeMessages.length === 0 && !isWaitingForFirstChunk ? (
        <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
          <div className="w-11 h-11 rounded-xl bg-[#E2F4F3] border border-[#0c282d]/10 flex items-center justify-center text-[#0891b2]">
            <Bot className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <div>
            <h4 className="font-medium text-[#0c282d] text-sm">
              Mochi
            </h4>
            <p className="text-xs text-[#2d5f68] mt-1.5 max-w-[240px] leading-relaxed">
              Halo, saya Mochi, asisten portofolio Fahmi. Tanyakan seputar profil, proyek, atau keahlian.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 justify-center mt-2 max-w-[280px]">
            {[
              'Siapa itu Fahmi?',
              'Apa proyek terbarunya?',
              'Tech stack apa yang dikuasai?',
            ].map((suggestion, idx) => (
              <span
                key={idx}
                className="text-xs bg-white text-[#0c282d] border border-[#0c282d]/10 px-2.5 py-1 rounded-md select-none"
              >
                {suggestion}
              </span>
            ))}
          </div>
        </div>
      ) : (
        activeMessages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                  isUser
                    ? 'bg-[#0c282d] text-white'
                    : 'bg-[#E2F4F3] text-[#0891b2] border border-[#0c282d]/10'
                }`}
              >
                {isUser ? (
                  <User className="w-3.5 h-3.5" strokeWidth={1.5} />
                ) : (
                  <Bot className="w-3.5 h-3.5" strokeWidth={1.5} />
                )}
              </div>

              <div
                className={`max-w-[85%] px-3.5 py-2.5 rounded-xl text-xs leading-relaxed ${
                  isUser
                    ? 'bg-[#0c282d] text-white rounded-tr-xs'
                    : 'bg-white text-[#0c282d] border border-[#0c282d]/10 rounded-tl-xs'
                }`}
              >
                {isUser ? (
                  <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                ) : (
                  <MarkdownRenderer content={msg.content} />
                )}
              </div>
            </div>
          );
        })
      )}

      {isWaitingForFirstChunk && (
        <div className="flex items-start gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#E2F4F3] text-[#0891b2] border border-[#0c282d]/10 flex items-center justify-center shrink-0 mt-0.5">
            <Bot className="w-3.5 h-3.5" strokeWidth={1.5} />
          </div>
          <div className="bg-white border border-[#0c282d]/10 px-3.5 py-2.5 rounded-xl rounded-tl-xs flex items-center gap-2 text-xs text-[#476f77]">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0891b2]" />
            <span>Mengetik</span>
          </div>
        </div>
      )}
    </div>
  );
}
