'use client';

import { useState } from 'react';
import useSWR from 'swr';
import {
  BookOpen,
  Plus,
  Save,
  Loader2,
  Trash2,
  ExternalLink,
  FileText,
  Star,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { EducationService } from '@/lib/services/education';
import type { Publication } from '@/lib/types/admin';
import { safeExternalUrl } from '@/lib/safe-url';
import { DeleteDialog } from '@/components/admin/DeleteDialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';

interface PublicationFormData {
  title: string;
  authors: string;
  journal: string;
  volumeIssue: string;
  pages: string;
  year: number;
  publishedDate: string;
  doi: string;
  url: string;
  pdfUrl: string;
  publisher: string;
  accreditation: string;
  abstract: string;
  accuracy: string;
  inferenceTime: string;
  datasetSamples: string;
  featuresAnalyzed: string;
  tags: string;
  isFeatured: boolean;
  order: number;
}

const INITIAL_FORM: PublicationFormData = {
  title: '',
  authors: '',
  journal: '',
  volumeIssue: '',
  pages: '',
  year: new Date().getFullYear(),
  publishedDate: '',
  doi: '',
  url: '',
  pdfUrl: '',
  publisher: '',
  accreditation: '',
  abstract: '',
  accuracy: '',
  inferenceTime: '',
  datasetSamples: '',
  featuresAnalyzed: '',
  tags: '',
  isFeatured: true,
  order: 0,
};

export default function PublicationsAdminPage() {
  const {
    data: publications = [],
    mutate,
    isLoading,
  } = useSWR<Publication[]>('adminPublications', () =>
    EducationService.getPublications()
  );

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<PublicationFormData>(INITIAL_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Publication | null>(null);

  const handleEdit = (pub: Publication) => {
    setEditingId(pub.id);
    setFormData({
      title: pub.title || '',
      authors: Array.isArray(pub.authors) ? pub.authors.join(', ') : '',
      journal: pub.journal || '',
      volumeIssue: pub.volumeIssue || '',
      pages: pub.pages || '',
      year: pub.year || new Date().getFullYear(),
      publishedDate: pub.publishedDate || '',
      doi: pub.doi || '',
      url: pub.url || '',
      pdfUrl: pub.pdfUrl || '',
      publisher: pub.publisher || '',
      accreditation: pub.accreditation || '',
      abstract: pub.abstract || '',
      accuracy: pub.metrics?.accuracy || '',
      inferenceTime: pub.metrics?.inference_time || pub.metrics?.inferenceTime || '',
      datasetSamples:
        pub.metrics?.dataset_samples || pub.metrics?.datasetSamples || '',
      featuresAnalyzed:
        pub.metrics?.features_analyzed || pub.metrics?.featuresAnalyzed || '',
      tags: Array.isArray(pub.tags) ? pub.tags.join(', ') : '',
      isFeatured: pub.isFeatured ?? true,
      order: pub.order ?? 0,
    });
    setIsFormOpen(true);
  };

  const handleReset = () => {
    setEditingId(null);
    setFormData(INITIAL_FORM);
    setIsFormOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.journal.trim()) {
      toast.error('Paper title and journal name are required');
      return;
    }

    setSaving(true);
    try {
      const authorList = formData.authors
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean);

      const tagList = formData.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

      const metrics: Record<string, string> = {};
      if (formData.accuracy.trim()) metrics.accuracy = formData.accuracy.trim();
      if (formData.inferenceTime.trim())
        metrics.inference_time = formData.inferenceTime.trim();
      if (formData.datasetSamples.trim())
        metrics.dataset_samples = formData.datasetSamples.trim();
      if (formData.featuresAnalyzed.trim())
        metrics.features_analyzed = formData.featuresAnalyzed.trim();

      const payload = {
        title: formData.title.trim(),
        authors:
          authorList.length > 0 ? authorList : ['Fahmi Bahtiar Adi Nugroho'],
        journal: formData.journal.trim(),
        volumeIssue: formData.volumeIssue.trim() || undefined,
        pages: formData.pages.trim() || undefined,
        year: Number(formData.year) || new Date().getFullYear(),
        publishedDate: formData.publishedDate.trim() || undefined,
        doi: formData.doi.trim() || undefined,
        url: formData.url.trim() || undefined,
        pdfUrl: formData.pdfUrl.trim() || undefined,
        publisher: formData.publisher.trim() || undefined,
        accreditation: formData.accreditation.trim() || undefined,
        abstract: formData.abstract.trim() || undefined,
        metrics,
        tags: tagList,
        isFeatured: formData.isFeatured,
        order: Number(formData.order) || 0,
      };

      if (editingId) {
        const optimisticPub: Publication = {
          id: editingId,
          title: payload.title,
          authors: payload.authors,
          journal: payload.journal,
          volumeIssue: payload.volumeIssue,
          pages: payload.pages,
          year: payload.year,
          publishedDate: payload.publishedDate,
          doi: payload.doi,
          url: payload.url,
          pdfUrl: payload.pdfUrl,
          publisher: payload.publisher,
          accreditation: payload.accreditation,
          abstract: payload.abstract,
          metrics: payload.metrics,
          tags: payload.tags,
          isFeatured: payload.isFeatured,
          order: payload.order,
          updatedAt: new Date().toISOString(),
        };
        const updatedList = publications.map((p: Publication) =>
          p.id === editingId ? optimisticPub : p
        );
        mutate(updatedList, false);
        handleReset();

        await EducationService.updatePublication(editingId, payload);
        toast.success('Publication updated');
      } else {
        const newPub = await EducationService.createPublication(payload);
        mutate([...publications, newPub], false);
        handleReset();
        toast.success('Publication created');
      }

      if (typeof window !== 'undefined') {
        window.localStorage.setItem('publications_updated', Date.now().toString());
      }

      mutate();
    } catch (err: unknown) {
      console.error('Error saving publication:', err);
      toast.error('Failed to save publication');
      mutate();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const idToDelete = deleteTarget.id;
    setDeleteTarget(null);
    mutate(publications.filter((p: Publication) => p.id !== idToDelete), false);

    try {
      await EducationService.deletePublication(idToDelete);
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('publications_updated', Date.now().toString());
      }
      mutate();
      toast.success('Publication deleted');
    } catch (err) {
      console.error('Error deleting publication:', err);
      toast.error('Failed to delete publication');
      mutate();
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#0891b2]" />
        <p className="text-sm text-slate-500">Loading publications</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-[#0891b2]">
            <BookOpen className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <div>
            <h1 className="text-2xl font-medium text-slate-900 tracking-tight">
              Publications & research
            </h1>
            <p className="text-sm text-slate-500">
              Manage peer-reviewed journals, research papers, and conference articles
            </p>
          </div>
        </div>

        <Button
          onClick={() => {
            if (isFormOpen) {
              handleReset();
            } else {
              setEditingId(null);
              setFormData(INITIAL_FORM);
              setIsFormOpen(true);
            }
          }}
          className="bg-[#0891b2] hover:bg-[#0e7490] text-white font-medium"
        >
          {isFormOpen ? (
            <>
              <X className="w-4 h-4 mr-2" strokeWidth={1.5} />
              Close form
            </>
          ) : (
            <>
              <Plus className="w-4 h-4 mr-2" strokeWidth={1.5} />
              Add publication
            </>
          )}
        </Button>
      </div>

      {isFormOpen && (
        <Card className="bg-white border border-slate-200 shadow-none text-slate-900">
          <CardHeader className="border-b border-slate-200 pb-4">
            <CardTitle className="text-base font-medium">
              {editingId ? 'Edit scientific publication' : 'Add scientific publication'}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Paper title</Label>
                <Input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Paper title"
                  className="border-slate-200"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Authors (comma separated)</Label>
                  <Input
                    type="text"
                    value={formData.authors}
                    onChange={(e) => setFormData({ ...formData, authors: e.target.value })}
                    placeholder="Author 1, Author 2"
                    className="border-slate-200"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Journal / conference name</Label>
                  <Input
                    type="text"
                    value={formData.journal}
                    onChange={(e) => setFormData({ ...formData, journal: e.target.value })}
                    placeholder="Journal name"
                    className="border-slate-200"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <Label>Volume / issue</Label>
                  <Input
                    type="text"
                    value={formData.volumeIssue}
                    onChange={(e) => setFormData({ ...formData, volumeIssue: e.target.value })}
                    placeholder="Vol. 11 No. 03"
                    className="border-slate-200"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Pages</Label>
                  <Input
                    type="text"
                    value={formData.pages}
                    onChange={(e) => setFormData({ ...formData, pages: e.target.value })}
                    placeholder="377-386"
                    className="border-slate-200"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Year</Label>
                  <Input
                    type="number"
                    value={formData.year}
                    onChange={(e) => setFormData({ ...formData, year: Number(e.target.value) })}
                    placeholder="2025"
                    className="border-slate-200"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Accreditation / index</Label>
                  <Input
                    type="text"
                    value={formData.accreditation}
                    onChange={(e) => setFormData({ ...formData, accreditation: e.target.value })}
                    placeholder="SINTA 2 / Scopus"
                    className="border-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>DOI</Label>
                  <Input
                    type="text"
                    value={formData.doi}
                    onChange={(e) => setFormData({ ...formData, doi: e.target.value })}
                    placeholder="10.xxxx/..."
                    className="border-slate-200"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Article URL</Label>
                  <Input
                    type="url"
                    value={formData.url}
                    onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                    placeholder="https://..."
                    className="border-slate-200"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Direct PDF URL</Label>
                  <Input
                    type="url"
                    value={formData.pdfUrl}
                    onChange={(e) => setFormData({ ...formData, pdfUrl: e.target.value })}
                    placeholder="https://.../download"
                    className="border-slate-200"
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <Label className="block">Research performance metrics</Label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="space-y-1">
                    <span className="text-xs text-slate-500">Accuracy</span>
                    <Input
                      type="text"
                      value={formData.accuracy}
                      onChange={(e) => setFormData({ ...formData, accuracy: e.target.value })}
                      placeholder="97.29%"
                      className="border-slate-200 h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs text-slate-500">Inference time</span>
                    <Input
                      type="text"
                      value={formData.inferenceTime}
                      onChange={(e) => setFormData({ ...formData, inferenceTime: e.target.value })}
                      placeholder="0.029s"
                      className="border-slate-200 h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs text-slate-500">Dataset size</span>
                    <Input
                      type="text"
                      value={formData.datasetSamples}
                      onChange={(e) => setFormData({ ...formData, datasetSamples: e.target.value })}
                      placeholder="11,055 URLs"
                      className="border-slate-200 h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs text-slate-500">Features analyzed</span>
                    <Input
                      type="text"
                      value={formData.featuresAnalyzed}
                      onChange={(e) => setFormData({ ...formData, featuresAnalyzed: e.target.value })}
                      placeholder="29 features"
                      className="border-slate-200 h-9 text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Abstract</Label>
                <Textarea
                  value={formData.abstract}
                  onChange={(e) => setFormData({ ...formData, abstract: e.target.value })}
                  rows={4}
                  placeholder="Summary of research findings and methodology"
                  className="border-slate-200"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Tags (comma separated)</Label>
                  <Input
                    type="text"
                    value={formData.tags}
                    onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                    placeholder="Cybersecurity, Machine Learning"
                    className="border-slate-200"
                  />
                </div>

                <div className="flex items-center space-x-3 pt-6">
                  <Checkbox
                    id="isFeatured"
                    checked={formData.isFeatured}
                    onCheckedChange={(c) => setFormData({ ...formData, isFeatured: !!c })}
                    className="border-slate-300 data-[state=checked]:bg-[#0891b2] data-[state=checked]:text-white"
                  />
                  <label
                    htmlFor="isFeatured"
                    className="text-sm font-medium text-slate-900 flex items-center gap-2 cursor-pointer"
                  >
                    <Star
                      className={`w-4 h-4 ${
                        formData.isFeatured
                          ? 'text-amber-500 fill-amber-500'
                          : 'text-slate-400'
                      }`}
                      strokeWidth={1.5}
                    />
                    Featured publication
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="ghost" onClick={handleReset}>
                  Cancel
                </Button>
                <Button type="submit" disabled={saving} className="bg-[#0891b2] hover:bg-[#0e7490] text-white font-medium">
                  {saving ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4 mr-2" strokeWidth={1.5} />
                  )}
                  {editingId ? 'Save changes' : 'Publish'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        {publications.map((pub) => (
          <Card
            key={pub.id}
            className="border border-slate-200 bg-white shadow-none hover:border-slate-300 transition-colors rounded-xl overflow-hidden"
          >
            <div className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-mono bg-cyan-50 border border-cyan-200 text-[#0e7490]">
                    Peer-reviewed journal
                  </span>
                  {pub.accreditation && (
                    <span className="px-2.5 py-0.5 rounded-md text-xs font-mono bg-emerald-50 border border-emerald-200 text-emerald-800">
                      {pub.accreditation}
                    </span>
                  )}
                  {pub.isFeatured && (
                    <span className="px-2.5 py-0.5 rounded-md text-xs font-mono bg-amber-50 border border-amber-200 text-amber-800 flex items-center gap-1">
                      <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                      Featured
                    </span>
                  )}
                  <span className="text-xs font-mono tabular-nums text-slate-500">
                    {pub.year}
                  </span>
                </div>

                <h3 className="text-base sm:text-lg font-medium text-slate-900 mb-1.5 leading-snug">
                  {pub.title}
                </h3>

                <p className="text-xs text-slate-600 mb-3">
                  <span className="font-medium text-slate-900">Authors:</span>{' '}
                  {pub.authors?.join(', ')} ·{' '}
                  <span className="font-medium text-slate-900">{pub.journal}</span>
                  {pub.volumeIssue ? ` (${pub.volumeIssue})` : ''}
                </p>

                {pub.metrics && Object.keys(pub.metrics).length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-3">
                    {Object.entries(pub.metrics).map(([k, v], idx) => (
                      <span
                        key={idx}
                        className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-xs font-mono tabular-nums text-slate-700"
                      >
                        {k.replace(/_/g, ' ')}: {v}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-3 text-xs">
                  {(() => {
                    const safeDoiUrl = pub.doi
                      ? safeExternalUrl(pub.doi.startsWith('http') ? pub.doi : `https://doi.org/${pub.doi}`)
                      : undefined;
                    const safePdfUrl = safeExternalUrl(pub.pdfUrl);
                    return (
                      <>
                        {safeDoiUrl && (
                          <a
                            href={safeDoiUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#0891b2] hover:underline flex items-center gap-1 font-medium"
                          >
                            DOI: {pub.doi} <ExternalLink className="w-3 h-3" strokeWidth={1.5} />
                          </a>
                        )}
                        {safePdfUrl && (
                          <a
                            href={safePdfUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#0891b2] hover:underline flex items-center gap-1 font-medium"
                          >
                            Download PDF <FileText className="w-3 h-3" strokeWidth={1.5} />
                          </a>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>

              <div className="flex items-center gap-2 justify-end self-end md:self-center shrink-0">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleEdit(pub)}
                  className="text-[#0891b2] hover:bg-slate-100 hover:text-slate-900"
                >
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setDeleteTarget(pub)}
                  className="text-red-600 hover:bg-red-50 hover:text-red-700"
                  aria-label="Delete publication"
                >
                  <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                </Button>
              </div>
            </div>
          </Card>
        ))}

        {publications.length === 0 && (
          <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
            <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-3" strokeWidth={1.5} />
            <p className="text-sm text-slate-500">
              No scientific publications registered yet
            </p>
          </div>
        )}
      </div>

      <DeleteDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete publication"
        description={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
