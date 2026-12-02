'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import useSWR from 'swr';
import { Radio, Plus, Save, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/admin/DataTable';
import { DeleteDialog } from '@/components/admin/DeleteDialog';
import type { ContactFrequency } from '@/lib/types/admin';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

const fetcher = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch contacts');
  const data = await res.json();
  return Array.isArray(data) ? data : data.data || [];
};

export default function ContactPage() {
  const { data: contacts = [], mutate, isLoading, error } = useSWR<ContactFrequency[]>('/api/admin/contact-info', fetcher);
  
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<ContactFrequency | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ContactFrequency | null>(null);
  const [submitting, setSubmitting] = useState(false);
  
  const [formData, setFormData] = useState<Partial<ContactFrequency>>({
    frequency: '',
    label: '',
    value: '',
    icon: 'Mail',
    type: 'primary',
    link: '',
  });

  const types = [
    { value: 'primary', label: 'Primary Contact' },
    { value: 'social', label: 'Social Media' },
  ];

  const icons = [
    { value: 'Mail', label: 'Mail' },
    { value: 'Phone', label: 'Phone' },
    { value: 'Linkedin', label: 'LinkedIn' },
    { value: 'Github', label: 'GitHub' },
    { value: 'Instagram', label: 'Instagram' },
    { value: 'Twitter', label: 'Twitter' },
  ];

  const handleCreate = () => {
    setEditingContact(null);
    setFormData({
      frequency: '',
      label: '',
      value: '',
      icon: 'Mail',
      type: 'primary',
      link: '',
    });
    setIsFormOpen(true);
  };

  const handleEdit = (contact: ContactFrequency) => {
    setEditingContact(contact);
    setFormData(contact);
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      if (editingContact) {
        const updateData = Object.fromEntries(
          Object.entries(formData).filter(
            ([key]) => !['id', 'createdAt', 'updatedAt', 'isActive', '__v'].includes(key)
          )
        );
        const response = await fetch(`/api/admin/contact-info/${editingContact.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updateData),
        });

        if (!response.ok) throw new Error('Failed to update contact');
      } else {
        const response = await fetch('/api/admin/contact-info', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });

        if (!response.ok) throw new Error('Failed to create contact');
      }
      
      await mutate();
      setIsFormOpen(false);
      setEditingContact(null);
      toast.success(editingContact ? 'Contact updated' : 'Contact created');
    } catch (err) {
      console.error(err);
      toast.error('Failed to save contact');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (contact: ContactFrequency) => {
    setDeleteTarget(contact);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;

    try {
      const response = await fetch(`/api/admin/contact-info/${deleteTarget.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) throw new Error('Failed to delete contact');

      await mutate(contacts.filter(c => c.id !== deleteTarget.id), false);
      setDeleteTarget(null);
      toast.success('Contact deleted');
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete contact');
    }
  };

  const columns = [
    {
      key: 'frequency',
      label: 'Frequency',
      sortable: true,
      render: (item: ContactFrequency) => (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 font-mono tabular-nums text-xs font-medium">
          {item.frequency}
        </span>
      ),
    },
    {
      key: 'label',
      label: 'Label',
      sortable: true,
      render: (item: ContactFrequency) => (
        <span className="font-medium text-slate-900">{item.label}</span>
      ),
    },
    {
      key: 'value',
      label: 'Value',
      sortable: true,
    },
    {
      key: 'type',
      label: 'Type',
      sortable: true,
      render: (item: ContactFrequency) => (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-medium capitalize border ${
          item.type === 'primary'
            ? 'bg-cyan-50 border-cyan-200 text-[#0e7490]'
            : 'bg-slate-100 border-slate-200 text-slate-700'
        }`}>
          {item.type}
        </span>
      ),
    },
  ];

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#0891b2]" />
        <p className="text-sm text-slate-500">Loading contacts</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-red-700 text-sm">Failed to load contacts</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center">
            <Radio className="w-5 h-5 text-[#0891b2]" strokeWidth={1.5} />
          </div>
          <div>
            <h1 className="text-2xl font-medium tracking-tight text-slate-900">Contact information</h1>
            <p className="text-sm text-slate-500">Manage contact frequencies and social links</p>
          </div>
        </div>

        <Button onClick={handleCreate} className="bg-[#0891b2] hover:bg-[#0e7490] text-white font-medium">
          <Plus className="w-4 h-4 mr-2" strokeWidth={1.5} /> Add contact
        </Button>
      </div>

      <AnimatePresence>
        {isFormOpen && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>
            <Card className="bg-white border border-slate-200 shadow-none text-slate-900">
              <CardHeader className="border-b border-slate-200 pb-4">
                <CardTitle className="text-base font-medium">{editingContact ? 'Edit contact' : 'Add contact'}</CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Frequency</Label>
                      <Input
                        type="text"
                        value={formData.frequency}
                        onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
                        className="border-slate-200"
                        placeholder="121.5"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Type</Label>
                      <select
                        value={formData.type}
                        onChange={(e) => setFormData({ ...formData, type: e.target.value as ContactFrequency['type'] })}
                        className="w-full h-10 px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#0891b2]"
                        required
                      >
                        {types.map((type) => (
                          <option key={type.value} value={type.value}>
                            {type.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <Label>Label</Label>
                      <Input
                        type="text"
                        value={formData.label}
                        onChange={(e) => setFormData({ ...formData, label: e.target.value.toUpperCase() })}
                        className="border-slate-200"
                        placeholder="EMAIL"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Value</Label>
                      <Input
                        type="text"
                        value={formData.value}
                        onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                        className="border-slate-200"
                        placeholder="email@example.com"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Icon</Label>
                      <select
                        value={formData.icon}
                        onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                        className="w-full h-10 px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#0891b2]"
                        required
                      >
                        {icons.map((icon) => (
                          <option key={icon.value} value={icon.value}>
                            {icon.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Link (optional)</Label>
                    <Input
                      type="url"
                      value={formData.link || ''}
                      onChange={(e) => setFormData({ ...formData, link: e.target.value })}
                      className="border-slate-200"
                      placeholder="https://..."
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-4">
                    <Button type="button" variant="ghost" onClick={() => setIsFormOpen(false)} disabled={submitting}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={submitting} className="bg-[#0891b2] hover:bg-[#0e7490] text-white font-medium">
                      {submitting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" strokeWidth={1.5} />}
                      {editingContact ? 'Update' : 'Create'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <DataTable
        data={contacts}
        columns={columns}
        onEdit={handleEdit}
        onDelete={handleDelete}
        searchPlaceholder="Search contacts"
        emptyMessage="No contacts found"
      />

      <DeleteDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete Contact"
        description="Are you sure you want to delete this contact method?"
        itemName={deleteTarget?.label}
      />
    </div>
  );
}
