'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import useSWR from 'swr';
import {
  Mail,
  Eye,
  Archive,
  Trash2,
  Reply,
  CheckCircle,
  Clock,
  AlertCircle,
  Search,
  MessageSquare,
  User,
  Loader2
} from 'lucide-react';
import { toast } from 'sonner';
import { DeleteDialog } from '@/components/admin/DeleteDialog';
import type { ContactMessage } from '@/lib/types/admin';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

interface CommunicationStats {
  total: number;
  unread: number;
  read: number;
  replied: number;
  archived: number;
}

const fetcher = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch data');
  const json = await res.json();
  if (!json.success) throw new Error('Failed to load data');
  return json.data;
};

export default function CommunicationPage() {
  const [filter, setFilter] = useState<'all' | 'unread' | 'read' | 'replied' | 'archived'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  
  const queryParams = new URLSearchParams();
  if (filter !== 'all') {
    if (filter === 'archived') {
      queryParams.append('isArchived', 'true');
    } else {
      queryParams.append('status', filter);
    }
  }

  const { data: messages = [], mutate: mutateMessages, isLoading: messagesLoading } = useSWR<ContactMessage[]>(`/api/admin/communication/messages?${queryParams.toString()}`, fetcher);
  const { data: stats = { total: 0, unread: 0, read: 0, replied: 0, archived: 0 }, mutate: mutateStats } = useSWR<CommunicationStats>('/api/admin/communication/stats', fetcher);

  const [selectedMessage, setSelectedMessage] = useState<ContactMessage | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ContactMessage | null>(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [isReplying, setIsReplying] = useState(false);
  const [replyingId, setReplyingId] = useState<string | null>(null);

  const refreshData = async () => {
    await Promise.all([mutateMessages(), mutateStats()]);
  };

  const handleMarkAsRead = async (message: ContactMessage) => {
    if (!message.id) return;
    try {
      const response = await fetch(`/api/admin/communication/messages/${message.id}/read`, { method: 'PUT' });
      if (response.ok) {
        await refreshData();
        toast.success('Marked as read');
      }
    } catch (error) {
      console.error('Failed to mark as read:', error);
      toast.error('Failed to mark as read');
    }
  };

  const handleReply = async (message: ContactMessage) => {
    if (!replyMessage.trim() || !message.id) return;
    setReplyingId(message.id);
    try {
      const response = await fetch(`/api/admin/communication/messages/${message.id}/reply`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reply: replyMessage }),
      });
      if (response.ok) {
        setReplyMessage('');
        setIsReplying(false);
        setSelectedMessage(null);
        await refreshData();
        toast.success('Reply sent');
      } else {
        toast.error('Failed to send reply');
      }
    } catch (error) {
      console.error('Failed to send reply:', error);
      toast.error('Failed to send reply');
    } finally {
      setReplyingId(null);
    }
  };

  const handleArchive = async (message: ContactMessage) => {
    if (!message.id) return;
    try {
      const response = await fetch(`/api/admin/communication/messages/${message.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isArchived: !message.isArchived }),
      });
      if (response.ok) {
        await refreshData();
        toast.success(message.isArchived ? 'Message unarchived' : 'Message archived');
      }
    } catch (error) {
      console.error('Failed to archive message:', error);
      toast.error('Failed to update archive status');
    }
  };

  const handleDelete = async (message: ContactMessage) => {
    if (!message.id) return;
    try {
      const response = await fetch(`/api/admin/communication/messages/${message.id}`, { method: 'DELETE' });
      if (response.ok) {
        setDeleteTarget(null);
        await refreshData();
        toast.success('Message deleted');
      } else {
        toast.error('Failed to delete message');
      }
    } catch (error) {
      console.error('Failed to delete message:', error);
      toast.error('Failed to delete message');
    }
  };

  const filteredMessages = messages.filter(message => {
    const matchesSearch =
      message.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      message.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      message.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
      message.message.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'unread': return <AlertCircle className="w-4 h-4 text-amber-600" strokeWidth={1.5} />;
      case 'read': return <Eye className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />;
      case 'replied': return <CheckCircle className="w-4 h-4 text-emerald-600" strokeWidth={1.5} />;
      default: return <Clock className="w-4 h-4 text-slate-500" strokeWidth={1.5} />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'unread': return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'read': return 'bg-cyan-50 text-[#0e7490] border-cyan-200';
      case 'replied': return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      default: return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  if (messagesLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#0891b2]" />
        <p className="text-sm text-slate-500">Loading messages</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center">
            <Mail className="w-5 h-5 text-[#0891b2]" strokeWidth={1.5} />
          </div>
          <div>
            <h1 className="text-2xl font-medium tracking-tight text-slate-900">Communication panel</h1>
            <p className="text-sm text-slate-500">Manage contact messages and communications</p>
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-medium tabular-nums text-[#0891b2]">{stats.total}</div>
          <div className="text-xs text-slate-500">Total messages</div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { icon: Mail, label: 'Total', value: stats.total, color: 'text-[#0891b2]' },
          { icon: AlertCircle, label: 'Unread', value: stats.unread, color: 'text-amber-600' },
          { icon: Eye, label: 'Read', value: stats.read, color: 'text-[#0891b2]' },
          { icon: CheckCircle, label: 'Replied', value: stats.replied, color: 'text-emerald-600' },
          { icon: Archive, label: 'Archived', value: stats.archived, color: 'text-slate-600' },
        ].map((stat, i) => (
          <Card key={i} className="bg-white border border-slate-200 shadow-none text-slate-900">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <stat.icon className={`w-4 h-4 ${stat.color}`} strokeWidth={1.5} />
                <p className="text-slate-500 text-xs">{stat.label}</p>
              </div>
              <p className="text-2xl font-medium tabular-nums text-slate-900">{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex items-center gap-3 w-full">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" strokeWidth={1.5} />
            <Input
              type="text"
              placeholder="Search messages"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 border-slate-200 w-full"
            />
          </div>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as typeof filter)}
            className="h-10 px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#0891b2]"
          >
            <option value="all">All messages</option>
            <option value="unread">Unread</option>
            <option value="read">Read</option>
            <option value="replied">Replied</option>
            <option value="archived">Archived</option>
          </select>
        </div>
      </div>

      <div className="space-y-4">
        {filteredMessages.length === 0 ? (
          <div className="text-center py-12 bg-white border border-slate-200 text-slate-900 rounded-xl">
            <MessageSquare className="w-10 h-10 text-slate-300 mx-auto mb-3" strokeWidth={1.5} />
            <h3 className="text-base font-medium text-slate-900 mb-1">No messages found</h3>
            <p className="text-sm text-slate-500">Messages will appear here when visitors contact you.</p>
          </div>
        ) : (
          filteredMessages.map((message) => (
            <div
              key={message.id}
              className={`bg-white rounded-xl border transition-colors cursor-pointer ${
                selectedMessage?.id === message.id
                  ? 'border-[#0891b2]'
                  : 'border-slate-200 hover:border-slate-300'
              } ${message.status === 'unread' ? 'ring-1 ring-amber-300' : ''}`}
              onClick={() => setSelectedMessage(selectedMessage?.id === message.id ? null : message)}
            >
              <div className="p-5">
                <div className="flex flex-col sm:flex-row items-start justify-between mb-3 gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                      <User className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />
                    </div>
                    <div>
                      <h3 className="text-base font-medium text-slate-900">{message.name}</h3>
                      <p className="text-xs text-slate-500">{message.email}</p>
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        {getStatusIcon(message.status)}
                        <span className={`px-2 py-0.5 rounded-md text-xs border font-mono ${getStatusColor(message.status)}`}>
                          {message.status.charAt(0).toUpperCase() + message.status.slice(1)}
                        </span>
                        {message.isArchived && (
                          <span className="px-2 py-0.5 rounded-md text-xs border bg-slate-100 text-slate-700 border-slate-200 font-mono">
                            Archived
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="text-left sm:text-right w-full sm:w-auto">
                    <div className="text-xs font-mono tabular-nums text-slate-500">
                      {new Date(message.createdAt).toLocaleDateString()}
                    </div>
                    <div className="flex items-center gap-1 mt-2 justify-start sm:justify-end">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => { e.stopPropagation(); handleMarkAsRead(message); }}
                        className="h-8 w-8 text-slate-500 hover:text-[#0891b2] hover:bg-slate-100"
                        title="Mark as read"
                        aria-label="Mark as read"
                      >
                        <Eye className="w-4 h-4" strokeWidth={1.5} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => { e.stopPropagation(); handleArchive(message); }}
                        className="h-8 w-8 text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                        title={message.isArchived ? 'Unarchive' : 'Archive'}
                        aria-label={message.isArchived ? 'Unarchive' : 'Archive'}
                      >
                        <Archive className="w-4 h-4" strokeWidth={1.5} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => { e.stopPropagation(); setDeleteTarget(message); }}
                        className="h-8 w-8 text-slate-500 hover:text-red-600 hover:bg-red-50"
                        title="Delete"
                        aria-label="Delete"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="mb-1">
                  <h4 className="text-slate-900 text-sm font-medium mb-1">{message.subject}</h4>
                  <p className="text-slate-600 line-clamp-2 text-sm">{message.message}</p>
                </div>

                <AnimatePresence>
                  {selectedMessage?.id === message.id && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15 }}
                      className="border-t border-slate-200 pt-4 mt-4"
                    >
                      <div className="space-y-4">
                        <div>
                          <h5 className="text-xs font-mono text-slate-500 mb-2">Full message</h5>
                          <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                            <p className="text-slate-800 whitespace-pre-wrap text-sm leading-relaxed">{message.message}</p>
                          </div>
                        </div>

                        {message.reply ? (
                          <div>
                            <h5 className="text-xs font-mono text-slate-500 mb-2">Your reply</h5>
                            <div className="bg-emerald-50 rounded-lg p-4 border border-emerald-200">
                              <p className="text-emerald-900 whitespace-pre-wrap text-sm leading-relaxed">{message.reply}</p>
                              {message.repliedAt && (
                                <div className="text-xs text-emerald-700 font-mono tabular-nums mt-2">
                                  Replied on {new Date(message.repliedAt).toLocaleString()}
                                </div>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="flex gap-2">
                            <Button
                              onClick={(e) => { e.stopPropagation(); setIsReplying(!isReplying); }}
                              className="bg-[#0891b2] hover:bg-[#0e7490] text-white font-medium"
                            >
                              <Reply className="w-4 h-4 mr-2" strokeWidth={1.5} />
                              {isReplying ? 'Cancel reply' : 'Reply'}
                            </Button>
                          </div>
                        )}

                        <AnimatePresence>
                          {isReplying && !message.reply && (
                            <motion.div
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              className="space-y-3"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Textarea
                                value={replyMessage}
                                onChange={(e) => setReplyMessage(e.target.value)}
                                placeholder="Type your reply"
                                className="w-full h-32 border-slate-200 text-slate-900"
                              />
                              <div className="flex gap-2">
                                <Button
                                  onClick={() => handleReply(message)}
                                  disabled={!replyMessage.trim() || replyingId === message.id}
                                  className="bg-[#0891b2] hover:bg-[#0e7490] text-white font-medium"
                                >
                                  {replyingId === message.id ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle className="w-4 h-4 mr-2" strokeWidth={1.5} />}
                                  Send reply
                                </Button>
                                <Button
                                  variant="ghost"
                                  onClick={() => { setIsReplying(false); setReplyMessage(''); }}
                                >
                                  Cancel
                                </Button>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          ))
        )}
      </div>

      <DeleteDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && handleDelete(deleteTarget)}
        title="Delete Message"
        description={`Are you sure you want to delete the message from ${deleteTarget?.name}? This action cannot be undone.`}
      />
    </div>
  );
}