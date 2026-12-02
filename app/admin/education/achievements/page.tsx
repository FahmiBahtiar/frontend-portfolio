'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { Award, Plus, Save, Loader2, Upload, Link as LinkIcon, GripVertical, FileText, Plane, Mountain, Code, Edit, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { EducationService } from '@/lib/services/education';
import type { Achievement } from '@/lib/types/admin';
import { DeleteDialog } from '@/components/admin/DeleteDialog';
import { ImageUpload } from '@/components/admin/ImageUpload';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

interface SortableAchievementItemProps {
  achievement: Achievement;
  onEdit: (achievement: Achievement) => void;
  onDelete: (achievement: Achievement) => void;
}

const CATEGORY_BADGE_CLASSES: Record<string, string> = {
  developer: 'bg-cyan-50 border-cyan-200 text-[#0e7490]',
  aviation: 'bg-amber-50 border-amber-200 text-amber-800',
  mountaineering: 'bg-emerald-50 border-emerald-200 text-emerald-800',
  other: 'bg-slate-100 border-slate-200 text-slate-700',
};

function SortableAchievementItem({ achievement, onEdit, onDelete }: SortableAchievementItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: achievement.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const badgeClass = CATEGORY_BADGE_CLASSES[achievement.category] || CATEGORY_BADGE_CLASSES.other;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`bg-white border border-slate-200 rounded-xl p-4 hover:bg-slate-50 transition-colors ${
        isDragging ? 'opacity-50 shadow-md' : ''
      }`}
    >
      <div className="flex items-center gap-4">
        <div
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing p-1 hover:bg-slate-100 rounded"
        >
          <GripVertical className="w-4 h-4 text-slate-400" strokeWidth={1.5} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <h3 className="font-medium text-slate-900">{achievement.title}</h3>
            <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-xs font-medium capitalize ${badgeClass}`}>
              {achievement.category}
            </span>
          </div>
          <p className="text-slate-600 text-sm">{achievement.issuer}</p>
          <p className="text-slate-500 text-xs font-mono tabular-nums">{achievement.date}</p>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit(achievement)}
            aria-label="Edit achievement"
            className="p-2 rounded-lg text-slate-500 hover:text-[#0891b2] hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <Edit className="w-4 h-4" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => onDelete(achievement)}
            aria-label="Delete achievement"
            className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AchievementsPage() {
  const { data: achievements = [], mutate, isLoading } = useSWR('achievements', () => EducationService.getAchievements());
  const [saving, setSaving] = useState(false);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAchievement, setEditingAchievement] = useState<Achievement | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Achievement | null>(null);
  const [activeTab, setActiveTab] = useState<string>('developer');
  const [certificateUploadMode, setCertificateUploadMode] = useState<'url' | 'upload'>('url');
  const [isUploading, setIsUploading] = useState(false);
  
  const [formData, setFormData] = useState<Partial<Achievement>>({
    category: 'developer',
    title: '',
    issuer: '',
    date: '',
    icon: 'Award',
    description: '',
    certificateUrl: '',
    credentialUrl: '',
    order: 0,
  });

  const categories = [
    { value: 'all', label: 'All Categories' },
    { value: 'developer', label: 'Developer' },
    { value: 'aviation', label: 'Aviation' },
    { value: 'mountaineering', label: 'Mountaineering' },
    { value: 'other', label: 'Other' },
  ];

  const icons = [
    { value: 'Award', label: 'Award' },
    { value: 'Code2', label: 'Code' },
    { value: 'Plane', label: 'Plane' },
    { value: 'Mountain', label: 'Mountain' },
    { value: 'Trophy', label: 'Trophy' },
    { value: 'Star', label: 'Star' },
    { value: 'Medal', label: 'Medal' },
    { value: 'Certificate', label: 'Certificate' },
    { value: 'Shield', label: 'Shield' },
    { value: 'Target', label: 'Target' },
  ];

  const handleCreate = () => {
    setEditingAchievement(null);
    setCertificateUploadMode('url');
    setIsUploading(false);
    setFormData({
      category: 'developer',
      title: '',
      issuer: '',
      date: '',
      icon: 'Award',
      description: '',
      certificateUrl: '',
      credentialUrl: '',
      order: 0,
    });
    setIsFormOpen(true);
  };

  const handleEdit = (achievement: Achievement) => {
    setEditingAchievement(achievement);
    const cleanAchievement = Object.fromEntries(
      Object.entries(achievement).filter(
        ([key]) => !['_id', '__v', 'createdAt', 'updatedAt'].includes(key)
      )
    ) as Partial<Achievement>;
    setFormData({
      ...cleanAchievement,
      certificateUrl: achievement.certificateUrl || '',
    });
    setCertificateUploadMode(achievement.certificateUrl ? 'upload' : 'url');
    setIsUploading(false);
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const dataToSend = Object.fromEntries(
        Object.entries(formData).filter(
          ([key]) => !['id', 'createdAt', 'updatedAt'].includes(key)
        )
      ) as Partial<Achievement>;
      if (!dataToSend.certificateUrl || dataToSend.certificateUrl.trim() === '') {
        delete dataToSend.certificateUrl;
      }
      if (!dataToSend.credentialUrl || dataToSend.credentialUrl.trim() === '') {
        delete dataToSend.credentialUrl;
      }
      if (dataToSend.order !== undefined) {
        dataToSend.order = Number(dataToSend.order);
      }

      if (editingAchievement) {
        await EducationService.updateAchievement(editingAchievement.id, dataToSend);
      } else {
        await EducationService.createAchievement({
          ...dataToSend,
          order: achievements.length + 1,
        } as Omit<Achievement, 'id' | 'createdAt' | 'updatedAt'>);
      }

      await mutate();
      localStorage.setItem('achievements_updated', Date.now().toString());
      window.dispatchEvent(new StorageEvent('storage', {
        key: 'achievements_updated',
        newValue: Date.now().toString()
      }));

      setIsFormOpen(false);
      setEditingAchievement(null);
      toast.success(editingAchievement ? 'Achievement updated' : 'Achievement created');
    } catch (error) {
      console.error('Failed to save achievement:', error);
      const message = error instanceof Error ? error.message : 'Failed to save achievement';
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (achievement: Achievement) => {
    setDeleteTarget(achievement);
  };

  const confirmDelete = async () => {
    if (deleteTarget) {
      try {
        await EducationService.deleteAchievement(deleteTarget.id);
        mutate(achievements.filter((achievement) => achievement.id !== deleteTarget.id), false);
        toast.success('Achievement deleted');
      } catch {
        toast.error('Failed to delete achievement');
      } finally {
        setDeleteTarget(null);
      }
    }
  };

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over || active.id === over.id) return;

    const categoryAchievements = achievements
      .filter(a => a.category === activeTab)
      .sort((a, b) => (a.order || 0) - (b.order || 0));

    const oldIndex = categoryAchievements.findIndex((item) => item.id === active.id);
    const newIndex = categoryAchievements.findIndex((item) => item.id === over.id);

    if (oldIndex === -1 || newIndex === -1) return;

    const newItems = arrayMove(categoryAchievements, oldIndex, newIndex);
    
    const updatedItems = newItems.map((item, index) => ({
      ...item,
      order: index + 1,
    }));

    const newAchievements = achievements.map(achievement => {
      if (achievement.category === activeTab) {
        return updatedItems.find(item => item.id === achievement.id) || achievement;
      }
      return achievement;
    });

    mutate(newAchievements, false);

    try {
      await Promise.all(
        updatedItems.map((item) =>
          EducationService.updateAchievement(item.id, { order: item.order })
        )
      );

      localStorage.setItem('achievements_updated', Date.now().toString());
      window.dispatchEvent(new StorageEvent('storage', {
        key: 'achievements_updated',
        newValue: Date.now().toString()
      }));
    } catch (error) {
      console.error('Failed to update order:', error);
      mutate();
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#0891b2]" />
        <p className="text-sm text-slate-500">Loading achievements</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center">
            <Award className="w-5 h-5 text-[#0891b2]" strokeWidth={1.5} />
          </div>
          <div>
            <h1 className="text-2xl font-medium tracking-tight text-slate-900">Achievements</h1>
            <p className="text-sm text-slate-500">Manage your certifications and awards</p>
          </div>
        </div>

        <Button onClick={handleCreate} className="bg-[#0891b2] hover:bg-[#0e7490] text-white font-medium">
          <Plus className="w-4 h-4 mr-2" strokeWidth={1.5} /> Add achievement
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: 'Developer', count: achievements.filter(a => a.category === 'developer').length },
          { label: 'Aviation', count: achievements.filter(a => a.category === 'aviation').length },
          { label: 'Mountaineering', count: achievements.filter(a => a.category === 'mountaineering').length },
        ].map((stat) => (
          <div key={stat.label} className="bg-white border border-slate-200 text-slate-900 rounded-xl p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-slate-500 text-xs">{stat.label}</p>
                <p className="text-2xl font-medium tabular-nums text-slate-900 mt-1">{stat.count}</p>
              </div>
              <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center">
                <Award className="w-5 h-5 text-[#0891b2]" strokeWidth={1.5} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {isFormOpen && (
        <Card className="bg-white border border-slate-200 shadow-none text-slate-900">
          <CardHeader className="border-b border-slate-200 pb-4">
            <CardTitle className="text-base font-medium">{editingAchievement ? 'Edit achievement' : 'Add new achievement'}</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Category</Label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as Achievement['category'] })}
                    className="w-full h-10 px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#0891b2]"
                    required
                  >
                    {categories.filter(c => c.value !== 'all').map((cat) => (
                      <option key={cat.value} value={cat.value}>{cat.label}</option>
                    ))}
                  </select>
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
                      <option key={icon.value} value={icon.value}>{icon.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Title</Label>
                <Input value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required className="border-slate-200" placeholder="Full stack development certification" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Issuer</Label>
                  <Input value={formData.issuer} onChange={(e) => setFormData({ ...formData, issuer: e.target.value })} required className="border-slate-200" placeholder="Tech Academy" />
                </div>

                <div className="space-y-2">
                  <Label>Date</Label>
                  <Input value={formData.date} onChange={(e) => setFormData({ ...formData, date: e.target.value })} required className="border-slate-200" placeholder="2023" />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Description (optional)</Label>
                <Textarea value={formData.description || ''} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={3} className="border-slate-200 resize-none" placeholder="Additional details" />
              </div>

              <div className="space-y-2">
                <Label>Certificate (image or PDF, optional)</Label>
                <div className="flex gap-2 mb-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setCertificateUploadMode('url')} className={certificateUploadMode === 'url' ? 'bg-slate-900 text-white border-slate-900' : 'border-slate-200 text-slate-600'}>
                    <LinkIcon className="w-4 h-4 mr-1.5" strokeWidth={1.5} /> URL
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => setCertificateUploadMode('upload')} className={certificateUploadMode === 'upload' ? 'bg-slate-900 text-white border-slate-900' : 'border-slate-200 text-slate-600'}>
                    <Upload className="w-4 h-4 mr-1.5" strokeWidth={1.5} /> Upload
                  </Button>
                </div>

                {certificateUploadMode === 'url' && (
                  <Input type="url" value={formData.certificateUrl || ''} onChange={(e) => setFormData({ ...formData, certificateUrl: e.target.value })} className="border-slate-200" placeholder="https://... (.png, .jpg, .pdf)" />
                )}

                {certificateUploadMode === 'upload' && (
                  <ImageUpload key={`upload-${certificateUploadMode}`} value={formData.certificateUrl || ''} onChange={(url) => setFormData({ ...formData, certificateUrl: url })} onUploadStateChange={setIsUploading} label="" description="Upload certificate (image or PDF)" aspectRatio="16/9" allowPdf={true} />
                )}
              </div>

              <div className="space-y-2">
                <Label>Credential URL (optional)</Label>
                <Input type="url" value={formData.credentialUrl || ''} onChange={(e) => setFormData({ ...formData, credentialUrl: e.target.value })} className="border-slate-200" placeholder="https://..." />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="ghost" onClick={() => setIsFormOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving || isUploading} className="bg-[#0891b2] hover:bg-[#0e7490] text-white font-medium">
                  {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : isUploading ? <Upload className="w-4 h-4 mr-2" /> : <Save className="w-4 h-4 mr-2" strokeWidth={1.5} />}
                  {editingAchievement ? 'Update' : 'Create'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div>
        <div className="flex flex-wrap gap-2 mb-6 p-1.5 bg-white border border-slate-200 rounded-xl">
          {[
            { id: 'developer', label: 'Developer', icon: Code },
            { id: 'aviation', label: 'Aviation', icon: Plane },
            { id: 'mountaineering', label: 'Mountaineering', icon: Mountain },
            { id: 'other', label: 'Other', icon: FileText },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const count = achievements.filter(a => a.category === tab.id).length;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex items-center justify-center gap-2 px-4 h-9 text-sm rounded-lg font-medium transition-colors cursor-pointer ${
                  isActive ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4" strokeWidth={1.5} />
                <span className="hidden sm:inline">{tab.label}</span>
                <span className={`text-xs px-2 py-0.5 rounded-md font-mono tabular-nums ${isActive ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-600'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          {(() => {
            const categoryAchievements = achievements
              .filter(a => a.category === activeTab)
              .sort((a, b) => (a.order || 0) - (b.order || 0));

            const badgeClass = CATEGORY_BADGE_CLASSES[activeTab] || CATEGORY_BADGE_CLASSES.other;

            return (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <h3 className="text-sm font-medium text-slate-900 capitalize">{activeTab} achievements</h3>
                    <span className={`inline-flex items-center px-2 py-0.5 text-xs rounded-md border font-mono tabular-nums ${badgeClass}`}>
                      {categoryAchievements.length} items
                    </span>
                  </div>
                  <p className="text-slate-500 text-xs">Drag to reorder</p>
                </div>

                {categoryAchievements.length === 0 ? (
                  <div className="text-center py-12 px-6 rounded-xl border border-dashed border-slate-300 bg-white">
                    <Award className="w-8 h-8 text-slate-400 mx-auto mb-3" strokeWidth={1.5} />
                    <p className="text-slate-600 text-sm mb-1">No achievements in this category</p>
                    <p className="text-xs text-slate-500">Add an achievement to get started</p>
                  </div>
                ) : (
                  <SortableContext items={categoryAchievements.map(a => a.id)} strategy={verticalListSortingStrategy}>
                    <div className="space-y-2">
                      {categoryAchievements.map((achievement) => (
                        <SortableAchievementItem key={achievement.id} achievement={achievement} onEdit={handleEdit} onDelete={handleDelete} />
                      ))}
                    </div>
                  </SortableContext>
                )}
              </div>
            );
          })()}
        </DndContext>
      </div>

      <DeleteDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete Achievement"
        description="Are you sure you want to delete this achievement?"
        itemName={deleteTarget?.title}
      />
    </div>
  );
}
