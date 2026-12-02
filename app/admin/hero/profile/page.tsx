'use client';

import { useState, useEffect } from 'react';
import useSWR from 'swr';
import { Save, User, Eye, Plus, X, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { HeroService } from '@/lib/services/hero';
import { HeroProfile } from '@/lib/types/admin';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

export default function HeroProfilePage() {
  const { data, mutate, isLoading } = useSWR('hero-profile', () => HeroService.getHeroProfile());
  
  const [formData, setFormData] = useState<HeroProfile>({
    id: '',
    name: '',
    badge: '',
    titles: [],
    passions: '',
    techStack: [],
    status: '',
    location: '',
    description: '',
    createdAt: '',
    updatedAt: '',
  });

  const [newTitle, setNewTitle] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const [newTechStackItem, setNewTechStackItem] = useState({
    callsign: '',
    label: '',
    icon: ''
  });

  useEffect(() => {
    if (data) {
      setFormData(data);
    }
  }, [data]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const updateData = {
        name: formData.name,
        badge: formData.badge,
        titles: formData.titles,
        passions: formData.passions,
        techStack: formData.techStack,
        status: formData.status,
        location: formData.location,
        description: formData.description,
      };
      await HeroService.updateHeroProfile(updateData);
      await mutate();
      toast.success('Profile updated');
    } catch (error) {
      console.error('Failed to save profile:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to save profile');
    } finally {
      setIsSaving(false);
    }
  };

  const addTitle = () => {
    if (newTitle.trim()) {
      setFormData({ ...formData, titles: [...formData.titles, newTitle.trim()] });
      setNewTitle('');
    }
  };

  const removeTitle = (index: number) => {
    setFormData({ ...formData, titles: formData.titles.filter((_, i) => i !== index) });
  };

  const addTechStackItem = () => {
    if (newTechStackItem.callsign.trim() && newTechStackItem.label.trim() && newTechStackItem.icon.trim()) {
      setFormData({
        ...formData,
        techStack: [...formData.techStack, { ...newTechStackItem }],
      });
      setNewTechStackItem({ callsign: '', label: '', icon: '' });
    }
  };

  const removeTechStackItem = (index: number) => {
    setFormData({ ...formData, techStack: formData.techStack.filter((_, i) => i !== index) });
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#0891b2]" />
        <p className="text-sm text-slate-500">Loading hero profile</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center">
          <User className="w-5 h-5 text-[#0891b2]" strokeWidth={1.5} />
        </div>
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-slate-900">Hero profile</h1>
          <p className="text-sm text-slate-500">Manage your main introduction and roles</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card className="bg-white border border-slate-200 shadow-none">
            <CardHeader className="border-b border-slate-200 pb-4">
              <CardTitle className="text-base font-medium text-slate-900">Profile details</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label>Full name</Label>
                    <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required className="border-slate-200" />
                  </div>
                  <div className="space-y-2">
                    <Label>Badge / role</Label>
                    <Input value={formData.badge} onChange={(e) => setFormData({ ...formData, badge: e.target.value })} required className="border-slate-200" placeholder="Backend developer" />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Rotating titles</Label>
                  <p className="text-xs text-slate-500">Titles displayed in rotation on the hero section.</p>
                  <div className="space-y-2">
                    {formData.titles.map((title, index) => (
                      <div key={index} className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 border border-slate-200">
                        <span className="text-sm text-slate-900">{title}</span>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50" onClick={() => removeTitle(index)} type="button" aria-label="Remove title">
                          <X className="w-4 h-4" strokeWidth={1.5} />
                        </Button>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2 pt-2">
                    <Input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTitle())} className="border-slate-200" placeholder="Add new title" />
                    <Button type="button" variant="outline" onClick={addTitle} className="border-slate-200">
                      <Plus className="w-4 h-4 mr-1.5" strokeWidth={1.5} /> Add
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Passions</Label>
                  <Input value={formData.passions} onChange={(e) => setFormData({ ...formData, passions: e.target.value })} required className="border-slate-200" placeholder="Coding · Aviation · Mountaineering" />
                </div>

                <div className="space-y-2">
                  <Label>Hero description</Label>
                  <Textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} required rows={3} className="border-slate-200 resize-none" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label>Status</Label>
                    <Input value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })} required className="border-slate-200" />
                  </div>
                  <div className="space-y-2">
                    <Label>Location</Label>
                    <Input value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} required className="border-slate-200" />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Tech stack</Label>
                  <p className="text-xs text-slate-500">Manage your technology stack references.</p>
                  <div className="space-y-2">
                    {formData.techStack.map((item, index) => (
                      <div key={index} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200">
                        <div className="flex-1 grid grid-cols-3 gap-2">
                          <span className="text-sm font-mono text-[#0891b2]">{item.callsign}</span>
                          <span className="text-sm text-slate-900">{item.label}</span>
                          <span className="text-sm text-slate-500">{item.icon}</span>
                        </div>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-red-600 hover:bg-red-50" onClick={() => removeTechStackItem(index)} type="button" aria-label="Remove tech stack item">
                          <X className="w-4 h-4" strokeWidth={1.5} />
                        </Button>
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2">
                    <Input value={newTechStackItem.callsign} onChange={(e) => setNewTechStackItem({ ...newTechStackItem, callsign: e.target.value })} className="border-slate-200" placeholder="Callsign" />
                    <Input value={newTechStackItem.label} onChange={(e) => setNewTechStackItem({ ...newTechStackItem, label: e.target.value })} className="border-slate-200" placeholder="Label" />
                    <Input value={newTechStackItem.icon} onChange={(e) => setNewTechStackItem({ ...newTechStackItem, icon: e.target.value })} className="border-slate-200" placeholder="Icon" />
                    <Button type="button" variant="outline" onClick={addTechStackItem} className="border-slate-200">
                      <Plus className="w-4 h-4 mr-1.5" strokeWidth={1.5} /> Add
                    </Button>
                  </div>
                </div>

                <div className="pt-4">
                  <Button type="submit" disabled={isSaving} className="w-full bg-[#0891b2] hover:bg-[#0e7490] text-white font-medium">
                    {isSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" strokeWidth={1.5} />}
                    {isSaving ? 'Saving' : 'Save changes'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        <div>
          <Card className="bg-white border border-slate-200 shadow-none sticky top-6">
            <CardHeader className="border-b border-slate-200 pb-4 flex flex-row items-center gap-2 space-y-0">
              <Eye className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />
              <CardTitle className="text-base font-medium text-slate-900">Preview</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-4 p-5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="inline-flex items-center px-2.5 py-1 rounded-md bg-cyan-50 border border-cyan-200">
                  <span className="text-[#0e7490] text-xs font-mono">{formData.badge || 'Badge'}</span>
                </div>
                <h2 className="text-2xl font-medium text-slate-900 tracking-tight">{formData.name || 'Hero name'}</h2>
                <div className="space-y-1">
                  {formData.titles.length > 0 ? formData.titles.map((title, index) => (
                    <p key={index} className="text-[#0891b2] text-sm font-mono">{title}</p>
                  )) : (
                    <p className="text-slate-500 text-sm">Titles will appear here</p>
                  )}
                </div>
                <p className="text-sm text-slate-600 leading-relaxed">{formData.passions || 'Your passions will be listed here.'}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
