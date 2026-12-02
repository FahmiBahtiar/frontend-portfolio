'use client';

import { useState } from 'react';
import useSWR from 'swr';
import {
  Star,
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
  Heart,
  type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { DataTable, type Column } from '@/components/admin/DataTable';
import { DeleteDialog } from '@/components/admin/DeleteDialog';
import { AboutService } from '@/lib/services/about';
import { Highlight } from '@/lib/types/admin';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

export default function HighlightsPage() {
  const { data: highlights = [], mutate, isLoading } = useSWR('highlights', () => AboutService.getHighlights());

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    icon: '',
    label: '',
    value: '',
    order: 0,
  });

  const handleEdit = (highlight: Highlight) => {
    setFormData({
      icon: highlight.icon,
      label: highlight.label,
      value: highlight.value,
      order: highlight.order,
    });
    setEditingId(highlight.id);
    setIsFormOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    try {
      await AboutService.deleteHighlight(deleteId);
      mutate(highlights.filter(h => h.id !== deleteId), false);
      setDeleteId(null);
      toast.success('Highlight deleted');
    } catch {
      toast.error('Failed to delete highlight');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const payload = {
        icon: formData.icon,
        label: formData.label,
        value: formData.value,
        order: formData.order,
      };

      if (editingId) {
        await AboutService.updateHighlight(editingId, payload);
      } else {
        await AboutService.createHighlight(payload);
      }

      await mutate();
      resetForm();
      toast.success(editingId ? 'Highlight updated' : 'Highlight created');
    } catch {
      toast.error('Failed to save highlight');
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setFormData({
      icon: '',
      label: '',
      value: '',
      order: 0,
    });
    setEditingId(null);
    setIsFormOpen(false);
  };

  const getIcon = (iconName: string): LucideIcon => {
    const iconMap: Record<string, LucideIcon> = {
      Code, Code2, Plane, Mountain, GraduationCap, Briefcase, Trophy, Target, Heart, Star,
    };
    return iconMap[iconName] || Star;
  };

  const columns: Column<Highlight>[] = [
    {
      key: 'icon',
      label: 'Icon',
      render: (highlight: Highlight) => {
        const Icon = getIcon(highlight.icon);
        return (
          <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-[#0891b2]">
            <Icon className="w-4 h-4" strokeWidth={1.5} />
          </div>
        );
      },
    },
    { key: 'label', label: 'Label' },
    {
      key: 'value',
      label: 'Value',
      render: (highlight: Highlight) => <span className="text-slate-900 font-medium tabular-nums">{highlight.value}</span>,
    },
  ];

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#0891b2]" />
        <p className="text-sm text-slate-500">Loading highlights</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center">
            <Star className="w-5 h-5 text-[#0891b2]" strokeWidth={1.5} />
          </div>
          <div>
            <h1 className="text-2xl font-medium tracking-tight text-slate-900">Highlights</h1>
            <p className="text-sm text-slate-500">Showcase your key achievements and statistics</p>
          </div>
        </div>

        <Button onClick={() => setIsFormOpen(true)} className="bg-[#0891b2] hover:bg-[#0e7490] text-white font-medium">
          <Plus className="w-4 h-4 mr-2" strokeWidth={1.5} /> Add highlight
        </Button>
      </div>

      {isFormOpen && (
        <Card className="bg-white border border-slate-200 shadow-none text-slate-900">
          <CardHeader className="border-b border-slate-200 pb-4">
            <CardTitle className="text-base font-medium">{editingId ? 'Edit highlight' : 'Add new highlight'}</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Icon (Lucide name)</Label>
                  <Input value={formData.icon} onChange={(e) => setFormData({ ...formData, icon: e.target.value })} required className="border-slate-200" placeholder="GraduationCap, Briefcase" />
                </div>
                <div className="space-y-2">
                  <Label>Label</Label>
                  <Input value={formData.label} onChange={(e) => setFormData({ ...formData, label: e.target.value })} required className="border-slate-200" placeholder="Education" />
                </div>
                <div className="space-y-2">
                  <Label>Value</Label>
                  <Input value={formData.value} onChange={(e) => setFormData({ ...formData, value: e.target.value })} required className="border-slate-200" placeholder="Bachelor's" />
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

      <DataTable data={highlights} columns={columns} onEdit={handleEdit} onDelete={(highlight) => setDeleteId(highlight.id)} />

      <DeleteDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Highlight"
        description="Are you sure you want to delete this highlight? This action cannot be undone."
        itemName={highlights.find(h => h.id === deleteId)?.label || ''}
      />
    </div>
  );
}
