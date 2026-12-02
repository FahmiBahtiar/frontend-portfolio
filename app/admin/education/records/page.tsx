'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { GraduationCap, Plus, Save, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/admin/DataTable';
import { DeleteDialog } from '@/components/admin/DeleteDialog';
import { EducationService } from '@/lib/services/education';
import type { Education } from '@/lib/types/admin';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

export default function EducationRecordsPage() {
  const { data: educationRecords = [], mutate, isLoading } = useSWR('education-records', () => EducationService.getEducationRecords());
  const [saving, setSaving] = useState(false);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<Education | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Education | null>(null);
  
  const [formData, setFormData] = useState<Partial<Education>>({
    degree: '',
    institution: '',
    period: '',
    gpa: '',
    description: '',
    order: 0,
  });

  const handleCreate = () => {
    setEditingRecord(null);
    setFormData({
      degree: '',
      institution: '',
      period: '',
      gpa: '',
      description: '',
    });
    setIsFormOpen(true);
  };

  const handleEdit = (record: Education) => {
    setEditingRecord(record);
    setFormData(record);
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      if (editingRecord) {
        await EducationService.updateEducationRecord(editingRecord.id, formData);
      } else {
        await EducationService.createEducationRecord({
          ...formData,
          order: educationRecords.length + 1,
        } as Omit<Education, 'id' | 'createdAt' | 'updatedAt'>);
      }
      await mutate();
      setIsFormOpen(false);
      setEditingRecord(null);
      toast.success(editingRecord ? 'Education record updated' : 'Education record created');
    } catch {
      toast.error('Failed to save education record');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (record: Education) => {
    setDeleteTarget(record);
  };

  const confirmDelete = async () => {
    if (deleteTarget) {
      try {
        await EducationService.deleteEducationRecord(deleteTarget.id);
        mutate(educationRecords.filter((record) => record.id !== deleteTarget.id), false);
        toast.success('Education record deleted');
      } catch {
        toast.error('Failed to delete record');
      } finally {
        setDeleteTarget(null);
      }
    }
  };

  const columns = [
    {
      key: 'degree',
      label: 'Degree',
      sortable: true,
      render: (item: Education) => (
        <div>
          <div className="font-medium text-slate-900">{item.degree}</div>
          <div className="text-xs text-slate-500">{item.institution}</div>
        </div>
      ),
    },
    {
      key: 'period',
      label: 'Period',
      sortable: true,
    },
    {
      key: 'gpa',
      label: 'GPA / Grade',
      sortable: true,
      render: (item: Education) => (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 font-mono tabular-nums text-xs">
          {item.gpa}
        </span>
      ),
    },
  ];

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#0891b2]" />
        <p className="text-sm text-slate-500">Loading education records</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center">
            <GraduationCap className="w-5 h-5 text-[#0891b2]" strokeWidth={1.5} />
          </div>
          <div>
            <h1 className="text-2xl font-medium tracking-tight text-slate-900">Education records</h1>
            <p className="text-sm text-slate-500">Manage your educational background</p>
          </div>
        </div>

        <Button onClick={handleCreate} className="bg-[#0891b2] hover:bg-[#0e7490] text-white font-medium">
          <Plus className="w-4 h-4 mr-2" strokeWidth={1.5} /> Add education
        </Button>
      </div>

      {isFormOpen && (
        <Card className="bg-white border border-slate-200 shadow-none text-slate-900">
          <CardHeader className="border-b border-slate-200 pb-4">
            <CardTitle className="text-base font-medium">{editingRecord ? 'Edit education' : 'Add new education'}</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Degree / certification</Label>
                  <Input value={formData.degree} onChange={(e) => setFormData({ ...formData, degree: e.target.value })} required className="border-slate-200" placeholder="Bachelor of Computer Science" />
                </div>
                <div className="space-y-2">
                  <Label>Institution</Label>
                  <Input value={formData.institution} onChange={(e) => setFormData({ ...formData, institution: e.target.value })} required className="border-slate-200" placeholder="University of Technology" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Period</Label>
                  <Input value={formData.period} onChange={(e) => setFormData({ ...formData, period: e.target.value })} required className="border-slate-200" placeholder="2020 - 2024" />
                </div>
                <div className="space-y-2">
                  <Label>GPA / grade</Label>
                  <Input value={formData.gpa} onChange={(e) => setFormData({ ...formData, gpa: e.target.value })} required className="border-slate-200" placeholder="3.85" />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Description (optional)</Label>
                <Textarea value={formData.description || ''} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={3} className="border-slate-200 resize-none" placeholder="Additional details" />
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="ghost" onClick={() => setIsFormOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving} className="bg-[#0891b2] hover:bg-[#0e7490] text-white font-medium">
                  {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" strokeWidth={1.5} />}
                  {editingRecord ? 'Update' : 'Create'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <DataTable
        data={educationRecords}
        columns={columns}
        onEdit={handleEdit}
        onDelete={handleDelete}
        searchPlaceholder="Search education records"
        emptyMessage="No education records found"
      />

      <DeleteDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete Education Record"
        description="Are you sure you want to delete this education record?"
        itemName={deleteTarget?.degree}
      />
    </div>
  );
}
