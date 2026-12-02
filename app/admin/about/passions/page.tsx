'use client';

import { useState } from 'react';
import useSWR from 'swr';
import {
  Heart,
  Plus,
  Save,
  Loader2,
  Code,
  Code2,
  Plane,
  Mountain,
  GraduationCap,
  Briefcase,
  Trophy,
  Target,
  type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { DataTable, type Column } from '@/components/admin/DataTable';
import { DeleteDialog } from '@/components/admin/DeleteDialog';
import { AboutService } from '@/lib/services/about';
import { Passion } from '@/lib/types/admin';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

export default function PassionsPage() {
  const { data: passions = [], mutate, isLoading } = useSWR('passions', () => AboutService.getPassions());
  
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    icon: '',
    title: '',
    description: '',
    statsLabel: '',
    statsValue: '',
    order: 0,
  });

  const handleEdit = (passion: Passion) => {
    setFormData({
      icon: passion.icon,
      title: passion.title,
      description: passion.description,
      statsLabel: passion.statsLabel || passion.stats?.label || '',
      statsValue: passion.statsValue || passion.stats?.value || '',
      order: passion.order,
    });
    setEditingId(passion.id);
    setIsFormOpen(true);
  };

  const handleDelete = async () => {
    if (deleteId) {
      try {
        await AboutService.deletePassion(deleteId);
        mutate(passions.filter(p => p.id !== deleteId), false);
        toast.success('Passion deleted');
      } catch {
        toast.error('Failed to delete passion');
      } finally {
        setDeleteId(null);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      if (editingId) {
        const updateData = {
          icon: formData.icon,
          title: formData.title,
          description: formData.description,
          statsLabel: formData.statsLabel,
          statsValue: formData.statsValue,
          order: formData.order,
        };
        await AboutService.updatePassion(editingId, updateData);
      } else {
        const newPassion = {
          icon: formData.icon,
          title: formData.title,
          description: formData.description,
          statsLabel: formData.statsLabel,
          statsValue: formData.statsValue,
          order: formData.order,
        };
        await AboutService.createPassion(newPassion);
      }

      await mutate();
      resetForm();
      toast.success(editingId ? 'Passion updated' : 'Passion created');
    } catch {
      toast.error('Failed to save passion');
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setFormData({
      icon: '',
      title: '',
      description: '',
      statsLabel: '',
      statsValue: '',
      order: 0,
    });
    setEditingId(null);
    setIsFormOpen(false);
  };

  const getIcon = (iconName: string): LucideIcon => {
    const iconMap: Record<string, LucideIcon> = {
      Code, Code2, Plane, Mountain, GraduationCap, Briefcase, Trophy, Target, Heart,
    };
    return iconMap[iconName] || Code;
  };

  const columns: Column<Passion>[] = [
    {
      key: 'icon',
      label: 'Icon',
      render: (passion: Passion) => {
        const Icon = getIcon(passion.icon);
        return (
          <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-[#0891b2]">
            <Icon className="w-4 h-4" strokeWidth={1.5} />
          </div>
        );
      },
    },
    { key: 'title', label: 'Title' },
    {
      key: 'description',
      label: 'Description',
      render: (passion: Passion) => <span className="text-slate-600 text-sm line-clamp-2">{passion.description}</span>,
    },
    {
      key: 'stats',
      label: 'Stats',
      render: (passion: Passion) => (
        <div className="text-sm">
          <div className="text-slate-900 font-medium tabular-nums">{passion.statsValue || passion.stats?.value}</div>
          <div className="text-slate-500 text-xs">{passion.statsLabel || passion.stats?.label}</div>
        </div>
      ),
    },
  ];

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#0891b2]" />
        <p className="text-sm text-slate-500">Loading passions</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center">
            <Heart className="w-5 h-5 text-[#0891b2]" strokeWidth={1.5} />
          </div>
          <div>
            <h1 className="text-2xl font-medium tracking-tight text-slate-900">Passions</h1>
            <p className="text-sm text-slate-500">Manage your interests and hobbies</p>
          </div>
        </div>

        <Button onClick={() => setIsFormOpen(true)} className="bg-[#0891b2] hover:bg-[#0e7490] text-white font-medium">
          <Plus className="w-4 h-4 mr-2" strokeWidth={1.5} /> Add passion
        </Button>
      </div>

      {isFormOpen && (
        <Card className="bg-white border border-slate-200 shadow-none text-slate-900">
          <CardHeader className="border-b border-slate-200 pb-4">
            <CardTitle className="text-base font-medium">{editingId ? 'Edit passion' : 'Add new passion'}</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Icon (Lucide name)</Label>
                  <Input value={formData.icon} onChange={(e) => setFormData({ ...formData, icon: e.target.value })} required className="border-slate-200" placeholder="Code2, Plane, Mountain" />
                </div>
                <div className="space-y-2">
                  <Label>Title</Label>
                  <Input value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required className="border-slate-200" placeholder="Full stack development" />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} required rows={3} className="border-slate-200 resize-none" placeholder="Describe your passion" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Stats label</Label>
                  <Input value={formData.statsLabel} onChange={(e) => setFormData({ ...formData, statsLabel: e.target.value })} required className="border-slate-200" placeholder="Projects" />
                </div>
                <div className="space-y-2">
                  <Label>Stats value</Label>
                  <Input value={formData.statsValue} onChange={(e) => setFormData({ ...formData, statsValue: e.target.value })} required className="border-slate-200" placeholder="50+" />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="ghost" onClick={resetForm}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving} className="bg-[#0891b2] hover:bg-[#0e7490] text-white font-medium">
                  {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" strokeWidth={1.5} />}
                  {editingId ? 'Update' : 'Create'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <DataTable data={passions} columns={columns} onEdit={handleEdit} onDelete={(passion) => setDeleteId(passion.id)} />

      <DeleteDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Passion"
        description="Are you sure you want to delete this passion? This action cannot be undone."
        itemName={passions.find(p => p.id === deleteId)?.title || ''}
      />
    </div>
  );
}
