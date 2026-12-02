'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Send, AlertCircle } from 'lucide-react';
import { MAX_MESSAGE_CHARS } from '@/lib/chat/chat-helpers';

interface ChatInputProps {
  onSend: (text: string) => void;
  isLoading: boolean;
  disabled?: boolean;
}

export function ChatInput({ onSend, isLoading, disabled }: ChatInputProps) {
  const [text, setText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!text.trim() || isLoading || disabled) return;
    onSend(text);
    setText('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const remainingChars = MAX_MESSAGE_CHARS - text.length;
  const isOverLimit = remainingChars < 0;

  return (
    <form onSubmit={handleSubmit} className="p-3 border-t border-[#0c282d]/10 bg-white">
      <div className="relative flex items-center bg-white border border-[#0c282d]/15 rounded-lg focus-within:border-[#0891b2] focus-within:ring-2 focus-within:ring-[#0891b2]/20 transition-[border-color,box-shadow] duration-150">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={disabled ? 'Batas sesi tercapai' : 'Tanya seputar portofolio Fahmi'}
          disabled={disabled || isLoading}
          rows={1}
          maxLength={MAX_MESSAGE_CHARS + 50}
          className="w-full resize-none py-2.5 pl-3 pr-10 text-xs text-[#0c282d] placeholder:text-[#476f77] focus:outline-none disabled:opacity-50 max-h-24"
        />

        <button
          type="submit"
          disabled={!text.trim() || isLoading || disabled || isOverLimit}
          className="absolute right-1.5 p-1.5 rounded-md bg-[#0c282d] text-white hover:bg-[#163e46] disabled:opacity-30 disabled:hover:bg-[#0c282d] transition-colors cursor-pointer disabled:cursor-not-allowed"
          aria-label="Kirim pesan"
        >
          <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
        </button>
      </div>

      <div className="flex items-center justify-between mt-1.5 px-1 text-xs text-[#476f77]">
        <span>Tekan Enter untuk mengirim</span>
        <span className={`font-mono tabular-nums ${isOverLimit ? 'text-red-600 font-medium' : ''}`}>
          {text.length}/{MAX_MESSAGE_CHARS}
        </span>
      </div>
    </form>
  );
}
