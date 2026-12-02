'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { Plane, Plus, X, Save, Star, GitFork, GripVertical, Loader2, Github, Mountain } from 'lucide-react';
import { toast } from 'sonner';
import { DeleteDialog } from '@/components/admin/DeleteDialog';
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
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { HangarItem } from '@/lib/types/admin';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

const fetcher = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch projects');
  const json = await res.json();
  if (!json.success) throw new Error('Failed to load projects');
  return json.data.sort((a: HangarItem, b: HangarItem) => (a.order || 0) - (b.order || 0));
};

export default function AircraftHangarPage() {
  const { data: hangarItems = [], mutate, isLoading, error } = useSWR<HangarItem[]>('/api/admin/experience/projects', fetcher);
  const [saving, setSaving] = useState(false);

  const getIconForCategory = (category: string) => {
    switch (category) {
      case 'github': return '🐙';
      case 'flight': return '✈️';
      case 'mountain': return '🏔️';
      default: return '✈️';
    }
  };

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<HangarItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<HangarItem | null>(null);
  const [formData, setFormData] = useState({
    category: 'github',
    name: '',
    model: '',
    classification: '',
    description: '',
    icon: getIconForCategory('github'),
    color: 'cyan',
    systems: [] as string[],
    specifications: {
      language: '',
      engine: '',
      maxSpeed: '',
      range: '',
      location: '',
      date: '',
      elevation: '',
    },
    stats: {},
    url: '',
    achievements: [] as string[],
    order: 0,
  });

  const categories = [
    { value: 'github', label: 'GitHub Project' },
    { value: 'flight', label: 'Flight Achievement' },
    { value: 'mountain', label: 'Mountain Achievement' },
  ];

  const colors = [
    { value: 'cyan', label: 'Cyan' },
    { value: 'green', label: 'Green' },
    { value: 'purple', label: 'Purple' },
    { value: 'orange', label: 'Orange' },
    { value: 'blue', label: 'Blue' },
  ];

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = hangarItems.findIndex((item) => item.id === active.id);
      const newIndex = hangarItems.findIndex((item) => item.id === over.id);

      const newItems = arrayMove(hangarItems, oldIndex, newIndex);
      
      const updatedItems = newItems.map((item, index) => ({
        ...item,
        order: index,
      }));

      mutate(updatedItems, false);

      try {
        await Promise.all(
          updatedItems.map((item) =>
            fetch(`/api/admin/experience/projects/${item.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ order: item.order }),
            })
          )
        );
      } catch (err) {
        console.error('Error updating project order:', err);
        toast.error('Failed to update project order');
        mutate();
      }
    }
  };

  const handleCreate = () => {
    setEditingItem(null);
    setFormData({
      category: 'github',
      name: '',
      model: '',
      classification: '',
      description: '',
      icon: '✈️',
      color: 'cyan',
      systems: [],
      specifications: {
        language: '', engine: '', maxSpeed: '', range: '',
        location: '', date: '', elevation: '',
      },
      stats: {},
      url: '',
      achievements: [],
      order: 0,
    });
    setIsFormOpen(true);
  };

  const handleEdit = (item: HangarItem) => {
    setEditingItem(item);
    setFormData({
      category: item.category,
      name: item.name,
      model: item.model,
      classification: item.classification,
      description: item.description,
      icon: item.icon,
      color: item.color,
      systems: item.systems || [],
      specifications: {
        language: item.specifications?.language || '',
        engine: item.specifications?.engine || '',
        maxSpeed: item.specifications?.maxSpeed || '',
        range: item.specifications?.range || '',
        location: item.specifications?.location || '',
        date: item.specifications?.date || '',
        elevation: item.specifications?.elevation || '',
      },
      stats: item.stats || {},
      url: item.url || '',
      achievements: item.achievements || [],
      order: item.order || 0,
    });
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Auto-commit technology system input if still has text
    const currentSystems = [...(formData.systems || [])];
    const systemInput = document.getElementById('system-input') as HTMLInputElement | null;
    if (systemInput && systemInput.value.trim()) {
      const typed = systemInput.value.trim();
      if (!currentSystems.includes(typed)) {
        currentSystems.push(typed);
      }
      systemInput.value = '';
    }

    if (!formData.name?.trim() || !formData.model?.trim() || !formData.classification?.trim() || !formData.description?.trim()) {
      toast.error('Please complete required fields: Project name, Model, Classification, and Description');
      return;
    }

    setSaving(true);
    try {
      const projectData = {
        ...formData,
        systems: currentSystems,
        order: formData.order || hangarItems.length + 1,
      };

      if (editingItem) {
        const response = await fetch(`/api/admin/experience/projects/${editingItem.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(projectData),
        });
        if (!response.ok) throw new Error('Failed to update project');
      } else {
        const response = await fetch('/api/admin/experience/projects', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(projectData),
        });
        if (!response.ok) throw new Error('Failed to create project');
      }

      await mutate();
      setIsFormOpen(false);
      setEditingItem(null);
      toast.success(editingItem ? 'Project updated' : 'Project created');
    } catch (err) {
      console.error('Error saving project:', err);
      toast.error('Failed to save project');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (item: HangarItem) => {
    setDeleteTarget(item);
  };

  const confirmDelete = async () => {
    if (deleteTarget) {
      try {
        const response = await fetch(`/api/admin/experience/projects/${deleteTarget.id}`, { method: 'DELETE' });
        if (response.ok) {
          mutate(hangarItems.filter((item) => item.id !== deleteTarget.id), false);
          toast.success('Project deleted');
        } else {
          toast.error('Failed to delete project');
        }
      } catch (err) {
        console.error('Error deleting project:', err);
        toast.error('Failed to delete project');
      }
      setDeleteTarget(null);
    }
  };

  const addSystem = (system: string) => {
    if (system.trim() && formData.systems) {
      setFormData({ ...formData, systems: [...formData.systems, system.trim()] });
    }
  };

  const removeSystem = (index: number) => {
    if (formData.systems) {
      setFormData({ ...formData, systems: formData.systems.filter((_, i) => i !== index) });
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#0891b2]" />
        <p className="text-sm text-slate-500">Loading aircraft hangar</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-red-700 text-sm">Failed to load projects</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center">
            <Plane className="w-5 h-5 text-[#0891b2]" strokeWidth={1.5} />
          </div>
          <div>
            <h1 className="text-2xl font-medium tracking-tight text-slate-900">Aircraft hangar</h1>
            <p className="text-sm text-slate-500">Manage your projects and achievements</p>
          </div>
        </div>

        <Button onClick={handleCreate} className="bg-[#0891b2] hover:bg-[#0e7490] text-white font-medium">
          <Plus className="w-4 h-4 mr-2" strokeWidth={1.5} /> Add project
        </Button>
      </div>

      {isFormOpen && (
        <Card className="bg-white border border-slate-200 shadow-none text-slate-900">
          <CardHeader className="border-b border-slate-200 pb-4">
            <CardTitle className="text-base font-medium">{editingItem ? 'Edit project' : 'Add new project'}</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Category</Label>
                  <select
                    value={formData.category}
                    onChange={(e) => {
                      const newCategory = e.target.value;
                      setFormData({ ...formData, category: newCategory, icon: getIconForCategory(newCategory) });
                    }}
                    className="w-full h-10 px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#0891b2]"
                    required
                  >
                    {categories.map((cat) => (
                      <option key={cat.value} value={cat.value}>{cat.label}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Color</Label>
                  <select
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    className="w-full h-10 px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#0891b2]"
                    required
                  >
                    {colors.map((color) => (
                      <option key={color.value} value={color.value}>{color.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Project name</Label>
                <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required className="border-slate-200" placeholder="react-dashboard-pro" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Model / aircraft</Label>
                  <Input value={formData.model} onChange={(e) => setFormData({ ...formData, model: e.target.value })} required className="border-slate-200" placeholder="Boeing 787" />
                </div>
                <div className="space-y-2">
                  <Label>Classification</Label>
                  <Input value={formData.classification} onChange={(e) => setFormData({ ...formData, classification: e.target.value })} required className="border-slate-200" placeholder="Heavy Jet" />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={3} className="border-slate-200 resize-none" placeholder="Project description" required />
              </div>

              {formData.category === 'github' && (
                <div className="space-y-2">
                  <Label>GitHub URL</Label>
                  <Input type="url" value={formData.url || ''} onChange={(e) => setFormData({ ...formData, url: e.target.value })} className="border-slate-200" placeholder="https://github.com/..." />
                </div>
              )}

              <div className="space-y-2">
                <Label>Technologies / systems</Label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {formData.systems?.map((system, index) => (
                    <span key={index} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 text-slate-800 text-xs font-mono">
                      {system}
                      <button type="button" onClick={() => removeSystem(index)} className="text-red-600 hover:text-red-700 ml-1 cursor-pointer" aria-label="Remove system"><X className="w-3 h-3" /></button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    id="system-input"
                    className="border-slate-200"
                    placeholder="Add technology"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const input = e.target as HTMLInputElement;
                        addSystem(input.value);
                        input.value = '';
                      }
                    }}
                  />
                  <Button type="button" variant="outline" onClick={() => {
                    const input = document.getElementById('system-input') as HTMLInputElement;
                    addSystem(input.value);
                    input.value = '';
                  }} className="border-slate-200">
                    <Plus className="w-4 h-4" strokeWidth={1.5} />
                  </Button>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="ghost" onClick={() => setIsFormOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving} className="bg-[#0891b2] hover:bg-[#0e7490] text-white font-medium">
                  {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" strokeWidth={1.5} />}
                  {editingItem ? 'Update' : 'Create'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="bg-white border border-slate-200 text-slate-900 rounded-xl p-6">
        <div className="mb-4">
          <p className="text-slate-500 text-xs">Drag and drop to reorder projects</p>
        </div>

        {hangarItems.length === 0 ? (
          <div className="text-center py-12 text-slate-500 text-sm">
            No projects found
          </div>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={hangarItems.map((item) => item.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-3">
                {hangarItems.map((item) => (
                  <SortableHangarItem key={item.id} item={item} onEdit={handleEdit} onDelete={handleDelete} />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>

      <DeleteDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete project"
        description="Are you sure you want to delete this project?"
        itemName={deleteTarget?.name}
      />
    </div>
  );
}

interface SortableHangarItemProps {
  item: HangarItem;
  onEdit: (item: HangarItem) => void;
  onDelete: (item: HangarItem) => void;
}

function SortableHangarItem({ item, onEdit, onDelete }: SortableHangarItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const renderCategoryIcon = (category: string) => {
    switch (category) {
      case 'github':
        return <Github className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />;
      case 'flight':
        return <Plane className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />;
      case 'mountain':
        return <Mountain className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />;
      default:
        return <Plane className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />;
    }
  };

  const getCategoryBadge = (category: string) => {
    switch (category) {
      case 'github':
        return 'bg-cyan-50 text-[#0e7490] border border-cyan-200';
      case 'flight':
        return 'bg-slate-100 text-slate-700 border border-slate-200';
      case 'mountain':
        return 'bg-amber-50 text-amber-800 border border-amber-200';
      default:
        return 'bg-emerald-50 text-emerald-800 border border-emerald-200';
    }
  };

  return (
    <div ref={setNodeRef} style={style} className={`bg-white border border-slate-200 rounded-xl p-4 hover:bg-slate-50 transition-colors ${isDragging ? 'opacity-50' : ''}`}>
      <div className="flex items-center gap-4">
        <button type="button" {...attributes} {...listeners} className="text-slate-400 hover:text-slate-700 transition-colors p-1 cursor-grab active:cursor-grabbing" aria-label="Reorder project">
          <GripVertical className="w-4 h-4" strokeWidth={1.5} />
        </button>

        <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
          {renderCategoryIcon(item.category)}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-medium text-slate-900 truncate">{item.name}</h3>
            <span className={`px-2 py-0.5 rounded-md text-xs font-mono ${getCategoryBadge(item.category)}`}>
              {item.category}
            </span>
          </div>
          <p className="text-sm text-slate-600 truncate">{item.description}</p>
          <div className="flex items-center gap-4 mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
            <span className="text-slate-700">{item.model}</span>
            {item.stats?.stars !== undefined && (
              <span className="flex items-center gap-1"><Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />{item.stats.stars}</span>
            )}
            {item.stats?.forks !== undefined && (
              <span className="flex items-center gap-1"><GitFork className="w-3.5 h-3.5 text-[#0891b2]" />{item.stats.forks}</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={() => onEdit(item)} className="text-[#0891b2] hover:bg-slate-100 hover:text-slate-900">
            Edit
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onDelete(item)} className="text-red-600 hover:bg-red-50 hover:text-red-700">
            Delete
          </Button>
        </div>
      </div>
    </div>
  );
}
