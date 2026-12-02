'use client';

import { useState, useEffect } from 'react';
import useSWR from 'swr';
import { CreditCard, Save, Edit3, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { ImageUpload } from '@/components/admin/ImageUpload';
import { PassportBioFace } from '@/components/features/passport/PassportBioFace';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

interface LanyardData {
  id: string;
  serviceName: string;
  serviceType: string;
  passportLabel: string;
  type: string;
  countryCode: string;
  passportNo: string;
  surname: string;
  givenNames: string;
  nationality: string;
  placeOfBirth: string;
  sex: 'M' | 'F';
  dateOfBirth: string;
  dateOfIssue: string;
  dateOfExpiry: string;
  avatarUrl?: string;
  backgroundColor?: string;
  textColor?: string;
  accentColor?: string;
  createdAt: string;
  updatedAt: string;
}

const fetcher = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch data');
  const json = await res.json();
  return json.data;
};

export default function LanyardCardPage() {
  const { data: rawData, mutate, isLoading, error } = useSWR('/api/admin/about/lanyard', fetcher);
  
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const [formData, setFormData] = useState<LanyardData | null>(null);
  const [originalData, setOriginalData] = useState<LanyardData | null>(null);
  const [currentAvatarUrl, setCurrentAvatarUrl] = useState<string>('');

  useEffect(() => {
    if (rawData) {
      const raw = Array.isArray(rawData) ? rawData[0] : rawData;
      if (raw) {
        // Backend now returns camelCase via transformToDto
        const mappedData: LanyardData = {
          id: raw.id,
          serviceName: raw.serviceName || '',
          serviceType: raw.serviceType || '',
          passportLabel: raw.passportLabel || '',
          type: raw.type || '',
          countryCode: raw.countryCode || '',
          passportNo: raw.passportNo || '',
          surname: raw.surname || '',
          givenNames: raw.givenNames || '',
          nationality: raw.nationality || '',
          placeOfBirth: raw.placeOfBirth || '',
          sex: raw.sex || 'M',
          dateOfBirth: raw.dateOfBirth || '',
          dateOfIssue: raw.dateOfIssue || '',
          dateOfExpiry: raw.dateOfExpiry || '',
          avatarUrl: raw.avatarUrl,
          createdAt: raw.createdAt || '',
          updatedAt: raw.updatedAt || '',
        };
        setFormData(mappedData);
        setOriginalData(mappedData);
        setCurrentAvatarUrl(mappedData.avatarUrl || '');
      }
    } else if (!isLoading && !error) {
      const defaultData: Omit<LanyardData, 'id' | 'createdAt' | 'updatedAt'> = {
        serviceName: 'PORTFOLIO REPUBLIC',
        serviceType: 'SERVICE PASSPORT',
        passportLabel: 'PRIVATE PASSPORT',
        type: 'P (Service)',
        countryCode: 'PRT',
        passportNo: 'PF2025001',
        surname: 'KELUARGA',
        givenNames: 'YOUR GIVEN NAME',
        nationality: '🌐 Portfolio Republic',
        placeOfBirth: 'Jakarta, Indonesia',
        sex: 'M',
        dateOfBirth: '01 JAN 1990',
        dateOfIssue: '01 OCT 2023',
        dateOfExpiry: '01 OCT 2033',
        avatarUrl: '',
      };
      setFormData(defaultData as LanyardData);
      setOriginalData(defaultData as LanyardData);
      setCurrentAvatarUrl('');
    }
  }, [rawData, isLoading, error]);

  const saveLanyard = async (data: Omit<LanyardData, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      setIsSaving(true);
      const method = originalData?.id ? 'PUT' : 'POST';
      const url = originalData?.id 
        ? `/api/admin/about/lanyard?id=${originalData.id}`
        : '/api/admin/about/lanyard';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!response.ok) throw new Error('Failed to save lanyard data');
      
      await mutate();
      setIsEditing(false);
      toast.success('Passport card updated');
    } catch (err) {
      console.error(err);
      toast.error('Failed to save lanyard data');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData) return;

    const dataToSave = {
      serviceName: formData.serviceName,
      serviceType: formData.serviceType,
      passportLabel: formData.passportLabel,
      type: formData.type,
      countryCode: formData.countryCode,
      passportNo: formData.passportNo,
      surname: formData.surname,
      givenNames: formData.givenNames,
      nationality: formData.nationality,
      placeOfBirth: formData.placeOfBirth,
      sex: formData.sex,
      dateOfBirth: formData.dateOfBirth,
      dateOfIssue: formData.dateOfIssue,
      dateOfExpiry: formData.dateOfExpiry,
      avatarUrl: currentAvatarUrl,
    };

    await saveLanyard(dataToSave);
  };

  const handleChange = (field: keyof LanyardData, value: string) => {
    if (field === 'avatarUrl') {
      setCurrentAvatarUrl(value);
      setFormData(prev => ({ ...prev!, avatarUrl: value }));
    } else {
      setFormData(prev => ({ ...prev!, [field]: value }));
    }
  };

  const handleCancel = () => {
    setFormData(originalData);
    setCurrentAvatarUrl(originalData?.avatarUrl || '');
    setIsEditing(false);
  };

  const handleUploadStateChange = (uploading: boolean) => {
    setIsUploading(uploading);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#0891b2]" />
        <p className="text-sm text-slate-500">Loading passport data</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-red-700 text-sm">Failed to load passport data</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center">
            <CreditCard className="w-5 h-5 text-[#0891b2]" strokeWidth={1.5} />
          </div>
          <div>
            <h1 className="text-2xl font-medium tracking-tight text-slate-900">Passport card</h1>
            <p className="text-sm text-slate-500">Manage your digital portfolio passport</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {!isEditing ? (
            <Button
              onClick={() => setIsEditing(true)}
              className="bg-[#0891b2] hover:bg-[#0e7490] text-white font-medium"
            >
              <Edit3 className="w-4 h-4 mr-2" strokeWidth={1.5} />
              Edit card
            </Button>
          ) : (
            <>
              <Button
                variant="ghost"
                onClick={handleCancel}
              >
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={isSaving || isUploading}
                className="bg-[#0891b2] hover:bg-[#0e7490] text-white font-medium"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Uploading
                  </>
                ) : isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Saving
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" strokeWidth={1.5} />
                    Save changes
                  </>
                )}
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <Card className="bg-white border border-slate-200 shadow-none text-slate-900">
            <CardHeader className="border-b border-slate-200 pb-4">
              <CardTitle className="text-base font-medium">Header information</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="lanyard-service-name">Service name</Label>
                <Input
                  id="lanyard-service-name"
                  type="text"
                  value={formData?.serviceName ?? ''}
                  onChange={(e) => handleChange('serviceName', e.target.value)}
                  disabled={!isEditing}
                  className="border-slate-200 disabled:opacity-50"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lanyard-service-type">Service type</Label>
                <Input
                  id="lanyard-service-type"
                  type="text"
                  value={formData?.serviceType ?? ''}
                  onChange={(e) => handleChange('serviceType', e.target.value)}
                  disabled={!isEditing}
                  className="border-slate-200 disabled:opacity-50"
                />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white border border-slate-200 shadow-none text-slate-900">
            <CardHeader className="border-b border-slate-200 pb-4">
              <CardTitle className="text-base font-medium">Personal information</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="lanyard-type">Type</Label>
                  <Input
                    id="lanyard-type"
                    type="text"
                    value={formData?.type ?? ''}
                    onChange={(e) => handleChange('type', e.target.value)}
                    disabled={!isEditing}
                    className="border-slate-200 disabled:opacity-50"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lanyard-country-code">Country code</Label>
                  <Input
                    id="lanyard-country-code"
                    type="text"
                    value={formData?.countryCode ?? ''}
                    onChange={(e) => handleChange('countryCode', e.target.value.toUpperCase())}
                    disabled={!isEditing}
                    maxLength={3}
                    className="border-slate-200 disabled:opacity-50 uppercase"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="lanyard-passport-no">Passport no.</Label>
                <Input
                  id="lanyard-passport-no"
                  type="text"
                  value={formData?.passportNo ?? ''}
                  onChange={(e) => handleChange('passportNo', e.target.value.toUpperCase())}
                  disabled={!isEditing}
                  className="border-slate-200 disabled:opacity-50 uppercase font-mono"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="lanyard-surname">Surname</Label>
                <Input
                  id="lanyard-surname"
                  type="text"
                  value={formData?.surname ?? ''}
                  onChange={(e) => handleChange('surname', e.target.value.toUpperCase())}
                  disabled={!isEditing}
                  className="border-slate-200 disabled:opacity-50 uppercase"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="lanyard-given-names">Given names</Label>
                <Input
                  id="lanyard-given-names"
                  type="text"
                  value={formData?.givenNames ?? ''}
                  onChange={(e) => handleChange('givenNames', e.target.value.toUpperCase())}
                  disabled={!isEditing}
                  className="border-slate-200 disabled:opacity-50 uppercase"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="lanyard-nationality">Nationality</Label>
                  <Input
                    id="lanyard-nationality"
                    type="text"
                    value={formData?.nationality ?? ''}
                    onChange={(e) => handleChange('nationality', e.target.value)}
                    disabled={!isEditing}
                    className="border-slate-200 disabled:opacity-50"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lanyard-sex">Sex</Label>
                  <select
                    id="lanyard-sex"
                    value={formData?.sex ?? 'M'}
                    onChange={(e) => handleChange('sex', e.target.value)}
                    disabled={!isEditing}
                    className="w-full h-10 px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#0891b2] disabled:opacity-50"
                  >
                    <option value="M">M / L (Male)</option>
                    <option value="F">F / P (Female)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="lanyard-place-of-birth">Place of birth</Label>
                <Input
                  id="lanyard-place-of-birth"
                  type="text"
                  value={formData?.placeOfBirth ?? ''}
                  onChange={(e) => handleChange('placeOfBirth', e.target.value)}
                  disabled={!isEditing}
                  className="border-slate-200 disabled:opacity-50"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="lanyard-date-of-birth">Date of birth</Label>
                  <Input
                    id="lanyard-date-of-birth"
                    type="text"
                    value={formData?.dateOfBirth ?? ''}
                    onChange={(e) => handleChange('dateOfBirth', e.target.value)}
                    disabled={!isEditing}
                    placeholder="01 JAN 1990"
                    className="border-slate-200 disabled:opacity-50"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lanyard-date-of-issue">Date of issue</Label>
                  <Input
                    id="lanyard-date-of-issue"
                    type="text"
                    value={formData?.dateOfIssue ?? ''}
                    onChange={(e) => handleChange('dateOfIssue', e.target.value)}
                    disabled={!isEditing}
                    placeholder="01 OCT 2023"
                    className="border-slate-200 disabled:opacity-50"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="lanyard-date-of-expiry">Date of expiry</Label>
                  <Input
                    id="lanyard-date-of-expiry"
                    type="text"
                    value={formData?.dateOfExpiry ?? ''}
                    onChange={(e) => handleChange('dateOfExpiry', e.target.value)}
                    disabled={!isEditing}
                    placeholder="01 OCT 2033"
                    className="border-slate-200 disabled:opacity-50"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="bg-white border border-slate-200 shadow-none text-slate-900">
            <CardHeader className="border-b border-slate-200 pb-4">
              <CardTitle className="text-base font-medium">Photo</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="lanyard-avatar-url">Avatar URL</Label>
                <Input
                  id="lanyard-avatar-url"
                  type="text"
                  value={currentAvatarUrl}
                  onChange={(e) => handleChange('avatarUrl', e.target.value)}
                  disabled={!isEditing}
                  placeholder="https://example.com/avatar.jpg"
                  className="border-slate-200 disabled:opacity-50"
                />
              </div>
              <ImageUpload
                value={currentAvatarUrl}
                onChange={(url: string) => handleChange('avatarUrl', url)}
                label="Upload photo"
                aspectRatio="3/4"
                disabled={!isEditing}
                onUploadStateChange={handleUploadStateChange}
              />
            </CardContent>
          </Card>

          <Card className="bg-white border border-slate-200 shadow-none text-slate-900">
            <CardHeader className="border-b border-slate-200 pb-4">
              <CardTitle className="text-base font-medium">Biographical page preview</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 flex justify-center">
              <div className="w-full max-w-[420px] rounded-2xl border border-[#0c282d]/15 shadow-xs">
                {formData && (
                  <PassportBioFace
                    data={{ ...formData, avatarUrl: currentAvatarUrl }}
                    showFlipHint={false}
                  />
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
