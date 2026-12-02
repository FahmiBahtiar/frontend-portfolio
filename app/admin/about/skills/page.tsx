'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import useSWR from 'swr';
import { Code2, Plus, Save, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable, type Column } from '@/components/admin/DataTable';
import { DeleteDialog } from '@/components/admin/DeleteDialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

interface Skill {
  id: string;
  name: string;
  category: 'Frontend' | 'Backend' | 'Database' | 'DevOps' | 'Tools' | 'Other';
  proficiency: number;
  icon?: string;
  color: string;
  order: number;
  // MongoDB documents may use `_id` instead of `id`.
  _id?: string;
}

const fetcher = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch data');
  const json = await res.json();
  return json.data;
};

export default function SkillsPage() {
  const { data: rawSkills = [], mutate, isLoading, error } = useSWR('/api/admin/about/skills', fetcher);
  // Ensure skills is always an array
  const skills: Skill[] = Array.isArray(rawSkills) ? rawSkills : [];

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState<Omit<Skill, 'id'>>({
    name: '',
    category: 'Frontend',
    proficiency: 50,
    icon: '',
    color: '#06b6d4',
    order: 0,
  });

  const categories = ['All', 'Frontend', 'Backend', 'Database', 'DevOps', 'Tools', 'Other'];

  const filteredSkills = filterCategory === 'All' 
    ? skills 
    : skills.filter(s => s.category === filterCategory);

  const handleEdit = (skill: Skill) => {
    setEditingId(skill.id || skill._id || null);
    setFormData({
      name: skill.name,
      category: skill.category,
      proficiency: skill.proficiency,
      icon: skill.icon || '',
      color: skill.color,
      order: skill.order || 0,
    });
    setIsFormOpen(true);
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      const response = await fetch(`/api/admin/about/skills/${deleteId}`, { method: 'DELETE' });
      if (response.ok) {
        await mutate(skills.filter(s => (s.id || s._id) !== deleteId), false);
        toast.success('Skill deleted');
      } else {
        toast.error('Failed to delete skill');
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to delete skill');
    } finally {
      setDeleteId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    
    try {
      const payload = {
        ...formData,
        order: formData.order || skills.length + 1
      };

      if (editingId) {
        const response = await fetch(`/api/admin/about/skills/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (!response.ok) throw new Error('Failed to update skill');
      } else {
        const response = await fetch('/api/admin/about/skills', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (!response.ok) throw new Error('Failed to create skill');
      }

      await mutate();
      resetForm();
      toast.success(editingId ? 'Skill updated' : 'Skill created');
    } catch (err) {
      console.error(err);
      toast.error('Failed to save skill');
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      category: 'Frontend',
      proficiency: 50,
      icon: '',
      color: '#0891b2',
      order: 0,
    });
    setEditingId(null);
    setIsFormOpen(false);
  };

  const columns: Column<Skill>[] = [
    {
      key: 'icon',
      label: 'Icon',
      render: () => (
        <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-[#0891b2]">
          <Code2 className="w-4 h-4" strokeWidth={1.5} />
        </div>
      ),
    },
    {
      key: 'name',
      label: 'Name',
      render: (skill: Skill) => <span className="text-slate-900 font-medium">{skill.name}</span>,
    },
    {
      key: 'category',
      label: 'Category',
      render: (skill: Skill) => (
        <span className="px-2.5 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-700 text-xs font-medium">
          {skill.category}
        </span>
      ),
    },
    {
      key: 'proficiency',
      label: 'Proficiency',
      render: (skill: Skill) => (
        <div className="flex items-center gap-3 w-full max-w-[200px]">
          <div className="flex-1 h-2 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-[width]"
              style={{
                width: `${skill.proficiency}%`,
                backgroundColor: skill.color || '#0891b2',
              }}
            />
          </div>
          <span className="text-slate-700 text-xs font-mono tabular-nums w-10 text-right">
            {skill.proficiency}%
          </span>
        </div>
      ),
    },
  ];

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#0891b2]" />
        <p className="text-sm text-slate-500">Loading skills</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-red-700 text-sm">Failed to load skills</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center">
            <Code2 className="w-5 h-5 text-[#0891b2]" strokeWidth={1.5} />
          </div>
          <div>
            <h1 className="text-2xl font-medium tracking-tight text-slate-900">Skills</h1>
            <p className="text-sm text-slate-500">Manage your technical skills and proficiencies</p>
          </div>
        </div>

        <Button onClick={() => setIsFormOpen(true)} className="bg-[#0891b2] hover:bg-[#0e7490] text-white font-medium">
          <Plus className="w-4 h-4 mr-2" strokeWidth={1.5} /> Add skill
        </Button>
      </div>

      <div className="flex gap-2 flex-wrap">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilterCategory(cat)}
            className={`px-3.5 h-9 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
              filterCategory === cat
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <AnimatePresence>
        {isFormOpen && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>
            <Card className="bg-white border border-slate-200 shadow-none text-slate-900">
              <CardHeader className="border-b border-slate-200 pb-4">
                <CardTitle className="text-base font-medium">{editingId ? 'Edit skill' : 'Add new skill'}</CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Skill name</Label>
                      <Input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="border-slate-200"
                        placeholder="React"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Category</Label>
                      <select
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value as Skill['category'] })}
                        className="w-full h-10 px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#0891b2]"
                        required
                      >
                        <option value="Frontend">Frontend</option>
                        <option value="Backend">Backend</option>
                        <option value="Database">Database</option>
                        <option value="DevOps">DevOps</option>
                        <option value="Tools">Tools</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label>Icon (Lucide name)</Label>
                      <Input
                        type="text"
                        value={formData.icon}
                        onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                        className="border-slate-200"
                        placeholder="Code2"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Color</Label>
                      <div className="flex items-center gap-3 h-10">
                        <Input
                          type="color"
                          value={formData.color}
                          onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                          className="w-12 h-10 px-1 py-1 border-slate-200 cursor-pointer"
                          required
                        />
                        <Input
                          type="text"
                          value={formData.color}
                          onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                          className="flex-1 border-slate-200 uppercase font-mono"
                          placeholder="#0891b2"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label className="tabular-nums">Proficiency: {formData.proficiency}%</Label>
                      <div className="pt-2">
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={formData.proficiency}
                          onChange={(e) => setFormData({ ...formData, proficiency: Number(e.target.value) })}
                          className="w-full accent-[#0891b2]"
                          required
                        />
                      </div>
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
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {categories.filter(c => c !== 'All').map((cat) => {
          const count = skills.filter(s => s.category === cat).length;
          return (
            <Card key={cat} className="bg-white border border-slate-200 shadow-none text-slate-900">
              <CardContent className="p-4 flex flex-col items-center justify-center text-center h-full">
                <p className="text-slate-500 text-xs mb-1">{cat}</p>
                <p className="text-2xl font-medium tabular-nums text-slate-900">{count}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <DataTable
        data={filteredSkills}
        columns={columns}
        onEdit={handleEdit}
        onDelete={(skill) => setDeleteId(skill.id || skill._id || null)}
        emptyMessage="No skills found"
      />

      <DeleteDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Skill"
        description="Are you sure you want to delete this skill? This action cannot be undone."
        itemName={skills.find(s => (s.id || s._id) === deleteId)?.name || ''}
      />
    </div>
  );
}
