'use client';

import { motion } from 'motion/react';
import {
  Mail,
  Phone,
  Linkedin,
  Github,
  Instagram,
  Twitter,
  Send,
  MapPin,
  Copy,
  Check,
  X,
  Loader2,
  type LucideIcon
} from 'lucide-react';
import { useState, useActionState } from 'react';
import { safeExternalUrl } from '@/lib/safe-url';
import useSWR from 'swr';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { API_BASE_URL } from '@/lib/config';
import { LiveStatusCards } from '@/components/features/LiveStatusCards';
import { motionTokens } from '@/lib/motion-tokens';

interface ContactFrequency {
  id: string;
  frequency: string;
  label: string;
  value: string;
  icon: string;
  type: 'primary' | 'social';
  color: string;
  link?: string;
  order: number;
}

interface Page5ContactProps {
  onNavigate?: (sectionIndex: number) => void;
}

const fetcher = (url: string) => fetch(url).then((res) => res.json());

async function submitMessage(prevState: { status: string }, formData: FormData) {
  try {
    // Public contact form -> backend's public, rate-limited /contact-messages endpoint.
    const API_BASE = API_BASE_URL;
    const response = await fetch(`${API_BASE}/contact-messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: formData.get('name'),
        email: formData.get('email'),
        subject: formData.get('subject'),
        message: formData.get('message'),
      }),
    });

    const result = await response.json();

    if (result.success) {
      return { status: 'success' };
    } else {
      return { status: 'error' };
    }
  } catch (error) {
    console.error('Error submitting form:', error);
    return { status: 'error' };
  }
}

function ContactForm() {
  const [state, formAction, isPending] = useActionState(submitMessage, { status: 'idle' });

  return (
    <div>
      <Card className="border border-[#0c282d]/10 bg-white shadow-xs">
        <CardContent className="p-6 md:p-8">
          <form action={formAction} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label htmlFor="name" className="block text-xs font-mono text-[#476f77] mb-2">
                  Name *
                </label>
                <Input
                  type="text"
                  id="name"
                  name="name"
                  required
                  placeholder="Full name"
                  disabled={isPending}
                />
              </div>
              <div>
                <label htmlFor="email" className="block text-xs font-mono text-[#476f77] mb-2">
                  Email *
                </label>
                <Input
                  type="email"
                  id="email"
                  name="email"
                  required
                  placeholder="name@example.com"
                  disabled={isPending}
                />
              </div>
            </div>

            <div>
              <label htmlFor="subject" className="block text-xs font-mono text-[#476f77] mb-2">
                Subject *
              </label>
              <Input
                type="text"
                id="subject"
                name="subject"
                required
                placeholder="Subject"
                disabled={isPending}
              />
            </div>

            <div>
              <label htmlFor="message" className="block text-xs font-mono text-[#476f77] mb-2">
                Message *
              </label>
              <textarea
                id="message"
                name="message"
                required
                rows={5}
                disabled={isPending}
                className="w-full px-3 py-2.5 bg-white border border-[#0c282d]/15 rounded-lg text-sm text-[#0c282d] placeholder:text-[#476f77] focus:outline-none focus:ring-2 focus:ring-[#0891b2]/25 focus:border-[#0891b2] resize-none transition-[border-color,box-shadow] duration-150 disabled:opacity-50"
                placeholder="Write your message"
              />
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-[#0c282d]/10">
              <div className="text-xs text-[#476f77] font-mono">
                * Required fields
              </div>
              <Button
                type="submit"
                disabled={isPending}
                className="bg-[#0c282d] text-white hover:bg-[#163e46] font-medium"
              >
                {isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    <span>Sending</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" strokeWidth={1.5} />
                    <span>Send message</span>
                  </>
                )}
              </Button>
            </div>
          </form>

          {state.status === 'success' && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-5 p-4 bg-emerald-50 border border-emerald-200 rounded-xl"
            >
              <div className="flex items-center gap-2 text-emerald-800">
                <Check className="w-4 h-4" strokeWidth={1.5} />
                <span className="text-sm font-medium">Message sent</span>
              </div>
              <p className="text-emerald-700 text-sm mt-1">
                Thank you for reaching out. I will get back to you soon.
              </p>
            </motion.div>
          )}

          {state.status === 'error' && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-5 p-4 bg-red-50 border border-red-200 rounded-xl"
            >
              <div className="flex items-center gap-2 text-red-800">
                <X className="w-4 h-4" strokeWidth={1.5} />
                <span className="text-sm font-medium">Failed to send message</span>
              </div>
              <p className="text-red-700 text-sm mt-1">
                Something went wrong. Please try again or contact me directly.
              </p>
            </motion.div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function Page5Contact({}: Page5ContactProps = {}) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // SWR for automated deduping, caching, and revalidation directly from API
  const { data: contactData, error, isLoading } = useSWR('/api/contact-info', fetcher, {
    revalidateOnFocus: false,
  });

  const frequencies: ContactFrequency[] = Array.isArray(contactData)
    ? contactData
    : Array.isArray(contactData?.data)
      ? contactData.data
      : [];

  const showLoading = isLoading && frequencies.length === 0;

  // Icon mapping function
  const getIconComponent = (iconName: string) => {
    const iconMap: Record<string, LucideIcon> = {
      Mail,
      Phone,
      Linkedin,
      Github,
      Instagram,
      Twitter,
    };
    return iconMap[iconName] || Mail;
  };

  const handleCopy = async (id: string, value: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
        return;
      }
    } catch {
      // Fall back to execCommand below
    }

    const textarea = document.createElement('textarea');
    textarea.value = value;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();

    try {
      document.execCommand('copy');
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }

    document.body.removeChild(textarea);
  };

  const handleContact = (freq: ContactFrequency) => {
    const safeLink = safeExternalUrl(freq.link);
    if (safeLink) {
      window.open(safeLink, '_blank', 'noopener,noreferrer');
      return;
    }
    const cleanValue = freq.value.replace(/[\r\n]/g, '').trim();
    if (!cleanValue) return;
    if (freq.id === 'email') {
      window.location.assign(`mailto:${cleanValue}`);
    } else if (freq.id === 'phone') {
      window.location.assign(`tel:${cleanValue}`);
    }
  };

  return (
    <div className="min-h-screen w-full px-6 sm:px-8 py-16 md:py-24">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={motionTokens.viewport}
          transition={{ duration: motionTokens.duration.normal, ease: motionTokens.easing.smooth }}
          className="mb-12 md:mb-16 flex flex-col md:flex-row md:items-end justify-between gap-6"
        >
          <div>
            <p className="text-xs font-mono text-[#0e7490] mb-2">Direct channels</p>
            <h2 className="text-3xl md:text-4xl font-medium text-[#0c282d] mb-3 tracking-tight">
              Communication panel
            </h2>
            <p className="text-[#2d5f68] max-w-2xl text-base">
              Establish a direct connection through your preferred channel
            </p>
          </div>

          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white border border-[#0c282d]/10 text-[#0e7490] font-mono text-xs tabular-nums w-fit">
            <MapPin className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} aria-hidden="true" />
            <span>7°00&apos;S 110°24&apos;E · Semarang</span>
          </div>
        </motion.div>

        {/* Primary Contacts */}
        <div className="mb-16">
          <div className="flex items-center gap-4 mb-6">
            <h3 className="text-sm font-medium text-[#0c282d]">Emergency frequencies</h3>
            <div className="flex-1 h-px bg-[#0c282d]/10" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {showLoading ? (
              <div className="col-span-full flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 text-[#0891b2] animate-spin" />
              </div>
            ) : error ? (
              <div className="col-span-full text-center py-12">
                <div className="text-red-700 text-sm">Failed to load communication protocols</div>
              </div>
            ) : frequencies.filter(f => f.type === 'primary').length === 0 ? (
              <div className="col-span-full text-center py-12 text-[#476f77] text-sm">
                No emergency frequencies configured
              </div>
            ) : (
              frequencies.filter(f => f.type === 'primary').map((freq, idx) => {
                const Icon = getIconComponent(freq.icon);
                return (
                  <motion.div
                    key={freq.id}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={motionTokens.viewport}
                    transition={{ duration: motionTokens.duration.normal, delay: idx * 0.06, ease: motionTokens.easing.smooth }}
                  >
                  <Card className="overflow-hidden border border-[#0c282d]/10 bg-white hover:border-[#0891b2]/40 hover:-translate-y-0.5 transition-[transform,border-color] duration-150 shadow-xs">
                    <CardContent className="p-6 flex flex-col sm:flex-row gap-5 items-start sm:items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-11 h-11 rounded-xl bg-[#E2F4F3] border border-[#0c282d]/10 flex items-center justify-center shrink-0 text-[#0891b2]">
                          <Icon className="w-5 h-5" strokeWidth={1.5} />
                        </div>
                        <div>
                          <div className="flex items-baseline gap-1.5 mb-0.5">
                            <span className="text-2xl text-[#0c282d] font-mono font-medium tabular-nums">{freq.frequency}</span>
                            <span className="text-[#476f77] text-xs font-mono">MHz</span>
                          </div>
                          <span className="text-xs text-[#476f77] font-mono">{freq.label}</span>
                        </div>
                      </div>
                      <div className="w-full sm:w-auto flex flex-col gap-2.5">
                        <div className="bg-[#F7FBFB] border border-[#0c282d]/10 px-3 py-1.5 rounded-lg truncate w-full sm:max-w-[220px] text-center sm:text-left">
                          <span className="text-[#0c282d] font-mono text-xs">{freq.value}</span>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleCopy(freq.id, freq.value)}
                            aria-label={`Copy ${freq.label}`}
                            className="flex-1"
                          >
                            {copiedId === freq.id ? <Check className="w-4 h-4 text-emerald-600" strokeWidth={1.5} /> : <Copy className="w-4 h-4 text-[#476f77]" strokeWidth={1.5} />}
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleContact(freq)}
                            aria-label={`Connect via ${freq.label}`}
                            className="flex-1"
                          >
                            Connect
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  </motion.div>
                );
              })
            )}
          </div>
        </div>

        {/* Live Status */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={motionTokens.viewport}
          transition={{ duration: motionTokens.duration.normal, ease: motionTokens.easing.smooth }}
          className="mb-16"
        >
          <div className="flex items-center gap-4 mb-6">
            <h3 className="text-sm font-medium text-[#0c282d]">Live status</h3>
            <div className="flex-1 h-px bg-[#0c282d]/10" />
          </div>

          <LiveStatusCards />
        </motion.div>

        {/* Social Media */}
        <div className="mb-16">
          <div className="flex items-center gap-4 mb-6">
            <h3 className="text-sm font-medium text-[#0c282d]">Navigation frequencies</h3>
            <div className="flex-1 h-px bg-[#0c282d]/10" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {showLoading ? (
              <div className="col-span-full flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-[#0891b2]" />
              </div>
            ) : frequencies.filter(f => f.type === 'social').map((freq, idx) => {
              const Icon = getIconComponent(freq.icon);
              const safeLink = safeExternalUrl(freq.link);
              const cardBody = (
                <Card className="border border-[#0c282d]/10 bg-white hover:border-[#0891b2]/40 hover:-translate-y-0.5 transition-[transform,border-color] duration-150 shadow-xs h-full">
                  <CardContent className="p-5">
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-10 h-10 rounded-lg bg-[#E2F4F3] border border-[#0c282d]/10 flex items-center justify-center text-[#0891b2]">
                        <Icon className="w-5 h-5" strokeWidth={1.5} aria-hidden="true" />
                      </div>
                      <div className="flex items-baseline gap-1">
                        <span className="text-xl text-[#0c282d] font-mono font-medium tabular-nums">{freq.frequency}</span>
                        <span className="text-xs text-[#476f77] font-mono">MHz</span>
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-[#476f77] font-mono mb-0.5">{freq.label}</div>
                      <div className="text-[#0c282d] font-mono text-sm truncate">{freq.value}</div>
                    </div>
                  </CardContent>
                </Card>
              );

              return (
                <motion.div
                  key={freq.id}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={motionTokens.viewport}
                  transition={{ duration: motionTokens.duration.normal, delay: idx * 0.05, ease: motionTokens.easing.smooth }}
                >
                  {safeLink ? (
                    <a
                      href={safeLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${freq.label}: ${freq.value}`}
                      className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891b2] focus-visible:ring-offset-2"
                    >
                      {cardBody}
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleContact(freq)}
                      aria-label={`${freq.label}: ${freq.value}`}
                      className="block w-full text-left cursor-pointer rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0891b2] focus-visible:ring-offset-2"
                    >
                      {cardBody}
                    </button>
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Contact Form */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={motionTokens.viewport}
          transition={{ duration: motionTokens.duration.normal, ease: motionTokens.easing.smooth }}
        >
          <div className="flex items-center gap-4 mb-6">
            <h3 className="text-sm font-medium text-[#0c282d]">Direct transmission</h3>
            <div className="flex-1 h-px bg-[#0c282d]/10" />
          </div>
          <ContactForm />
        </motion.div>
      </div>
    </div>
  );
}
