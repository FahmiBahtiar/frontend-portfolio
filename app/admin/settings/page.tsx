'use client';

import { useEffect, useMemo, useState } from 'react';
import useSWR from 'swr';
import { Settings as SettingsIcon, Save, Lock, Bell, Palette, Globe, Loader2, Wrench, CalendarClock, CheckCircle2, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import type { MaintenanceSettings } from '@/lib/types/admin';

const fetcher = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch data');
  const json = await res.json();
  return json.data;
};

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('maintenance');
  const { data: maintenanceSettings, mutate: mutateMaintenance, isLoading: maintenanceLoading } = useSWR<MaintenanceSettings>('/api/admin/maintenance', fetcher);
  const [maintenanceSaving, setMaintenanceSaving] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState<string | null>(null);
  const [maintenanceError, setMaintenanceError] = useState<string | null>(null);

  const [settings, setSettings] = useState({
    siteName: 'Blimbing Portfolio',
    tagline: 'Developer & Aviation Enthusiast',
    metaDescription: 'Personal portfolio website',
    theme: 'light',
    accentColor: '#0891b2',
    emailNotifications: true,
    commentNotifications: true,
    updateNotifications: false,
    twoFactorAuth: true,
    sessionTimeout: 30,
  });

  const [maintenanceForm, setMaintenanceForm] = useState({
    enabled: false,
    startAt: '',
    endAt: '',
    note: '',
    title: '',
  });

  const toLocalInput = (value?: string | null) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const offset = date.getTimezoneOffset() * 60000;
    const local = new Date(date.getTime() - offset);
    return local.toISOString().slice(0, 16);
  };

  const toIsoString = (value: string) => {
    if (!value) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return date.toISOString();
  };

  useEffect(() => {
    if (!maintenanceSettings) return;
    setMaintenanceForm({
      enabled: maintenanceSettings.enabled,
      startAt: toLocalInput(maintenanceSettings.startAt),
      endAt: toLocalInput(maintenanceSettings.endAt),
      note: maintenanceSettings.note ?? '',
      title: maintenanceSettings.title ?? '',
    });
  }, [maintenanceSettings]);

  const maintenancePreview = useMemo(() => {
    const startAtIso = toIsoString(maintenanceForm.startAt);
    const endAtIso = toIsoString(maintenanceForm.endAt);
    const now = Date.now();
    const start = startAtIso ? new Date(startAtIso).getTime() : null;
    const end = endAtIso ? new Date(endAtIso).getTime() : null;
    const isPastEnd = end !== null ? now > end : false;
    const isBeforeStart = start !== null ? now < start : false;
    const isActive = maintenanceForm.enabled && !isBeforeStart && !isPastEnd;

    let statusLabel = 'Disabled';
    if (maintenanceForm.enabled) {
      if (isActive) {
        statusLabel = 'Active now (visitors see maintenance screen)';
      } else if (isPastEnd) {
        statusLabel = 'Expired (end time passed — clear schedule to activate)';
      } else if (isBeforeStart) {
        statusLabel = 'Scheduled (starts ' + new Date(startAtIso!).toLocaleString() + ')';
      }
    }

    return {
      isActive,
      statusLabel,
      isPastEnd,
      isBeforeStart,
      startAtIso,
      endAtIso,
    };
  }, [maintenanceForm]);

  const handleMaintenanceSave = async () => {
    setMaintenanceSaving(true);
    setMaintenanceMessage(null);
    setMaintenanceError(null);

    try {
      const payload = {
        enabled: maintenanceForm.enabled,
        startAt: toIsoString(maintenanceForm.startAt),
        endAt: toIsoString(maintenanceForm.endAt),
        note: maintenanceForm.note.trim() || null,
        title: maintenanceForm.title.trim() || null,
      };

      const response = await fetch('/api/admin/maintenance', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.message || 'Failed to update maintenance settings');
      }

      await mutateMaintenance();
      setMaintenanceMessage('Maintenance settings updated');
      toast.success('Maintenance settings updated');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Failed to update maintenance settings';
      setMaintenanceError(msg);
      toast.error(msg);
    } finally {
      setMaintenanceSaving(false);
    }
  };

  const tabs = [
    { id: 'maintenance', label: 'Maintenance', icon: Wrench },
    { id: 'profile', label: 'Site profile', icon: Globe },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security', icon: Lock },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center">
            <SettingsIcon className="w-5 h-5 text-[#0891b2]" strokeWidth={1.5} />
          </div>
          <div>
            <h1 className="text-2xl font-medium tracking-tight text-slate-900">Settings</h1>
            <p className="text-sm text-slate-500">Manage site configuration and maintenance mode</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1">
          <Card className="bg-white border border-slate-200 shadow-none text-slate-900">
            <CardContent className="p-2 space-y-1">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full flex items-center gap-3 px-3.5 h-10 rounded-lg transition-colors cursor-pointer ${
                      activeTab === tab.id
                        ? 'bg-slate-900 text-white font-medium'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="w-4 h-4" strokeWidth={1.5} />
                    <span className="text-sm">{tab.label}</span>
                  </button>
                );
              })}
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-3">
          <div className="space-y-6">
            {activeTab === 'profile' && (
              <Card className="bg-white border border-slate-200 shadow-none text-slate-900">
                <CardHeader className="border-b border-slate-200 pb-4">
                  <CardTitle className="text-base font-medium">Site profile</CardTitle>
                  <CardDescription>Metadata defaults configured in the application</CardDescription>
                </CardHeader>
                <CardContent className="pt-6 space-y-4">
                  <div className="space-y-2">
                    <Label>Site name</Label>
                    <Input
                      type="text"
                      value={settings.siteName}
                      onChange={(e) => setSettings({ ...settings, siteName: e.target.value })}
                      className="border-slate-200"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Tagline</Label>
                    <Input
                      type="text"
                      value={settings.tagline}
                      onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                      className="border-slate-200"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Meta description</Label>
                    <Textarea
                      value={settings.metaDescription}
                      onChange={(e) => setSettings({ ...settings, metaDescription: e.target.value })}
                      rows={3}
                      className="border-slate-200 resize-none"
                    />
                    <p className="text-xs text-slate-500">Dynamic SEO metadata is managed via Hero Profile.</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {activeTab === 'appearance' && (
              <Card className="bg-white border border-slate-200 shadow-none text-slate-900">
                <CardHeader className="border-b border-slate-200 pb-4">
                  <CardTitle className="text-base font-medium">Appearance</CardTitle>
                  <CardDescription>Active theme tokens for the public portfolio</CardDescription>
                </CardHeader>
                <CardContent className="pt-6 space-y-4">
                  <div className="space-y-2">
                    <Label>Theme</Label>
                    <select
                      value={settings.theme}
                      onChange={(e) => setSettings({ ...settings, theme: e.target.value })}
                      className="w-full h-10 px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#0891b2]"
                    >
                      <option value="light">Arctic Ice Light</option>
                      <option value="dark">Dark</option>
                      <option value="auto">Auto</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <Label>Accent color</Label>
                    <div className="flex items-center gap-4 h-10">
                      <Input
                        type="color"
                        value={settings.accentColor}
                        onChange={(e) => setSettings({ ...settings, accentColor: e.target.value })}
                        className="w-14 h-10 px-1 py-1 cursor-pointer border-slate-200"
                      />
                      <Input
                        type="text"
                        value={settings.accentColor}
                        onChange={(e) => setSettings({ ...settings, accentColor: e.target.value })}
                        className="flex-1 border-slate-200 font-mono uppercase"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {activeTab === 'notifications' && (
              <Card className="bg-white border border-slate-200 shadow-none text-slate-900">
                <CardHeader className="border-b border-slate-200 pb-4">
                  <CardTitle className="text-base font-medium">Notifications</CardTitle>
                  <CardDescription>Alert preferences for admin activity</CardDescription>
                </CardHeader>
                <CardContent className="pt-6 space-y-3">
                  <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <div>
                      <p className="font-medium text-sm text-slate-900">Email notifications</p>
                      <p className="text-xs text-slate-500">Receive email updates for new inquiries</p>
                    </div>
                    <Switch
                      checked={settings.emailNotifications}
                      onCheckedChange={(checked) => setSettings({ ...settings, emailNotifications: checked })}
                      aria-label="Email notifications"
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <div>
                      <p className="font-medium text-sm text-slate-900">Message alerts</p>
                      <p className="text-xs text-slate-500">Highlight unread visitor messages</p>
                    </div>
                    <Switch
                      checked={settings.commentNotifications}
                      onCheckedChange={(checked) => setSettings({ ...settings, commentNotifications: checked })}
                      aria-label="Message alerts"
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <div>
                      <p className="font-medium text-sm text-slate-900">System updates</p>
                      <p className="text-xs text-slate-500">Deployment and API status notices</p>
                    </div>
                    <Switch
                      checked={settings.updateNotifications}
                      onCheckedChange={(checked) => setSettings({ ...settings, updateNotifications: checked })}
                      aria-label="System updates"
                    />
                  </div>
                </CardContent>
              </Card>
            )}

            {activeTab === 'security' && (
              <Card className="bg-white border border-slate-200 shadow-none text-slate-900">
                <CardHeader className="border-b border-slate-200 pb-4">
                  <CardTitle className="text-base font-medium">Security</CardTitle>
                  <CardDescription>Authentication and session policy</CardDescription>
                </CardHeader>
                <CardContent className="pt-6 space-y-4">
                  <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <div>
                      <p className="font-medium text-sm text-slate-900">Google OAuth 2.0 allowlist</p>
                      <p className="text-xs text-slate-500">Access is restricted to authorized accounts in User Management</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-md text-xs font-mono bg-emerald-50 border border-emerald-200 text-emerald-800">
                      Enforced
                    </span>
                  </div>

                  <div className="space-y-2">
                    <Label>Session timeout (minutes)</Label>
                    <Input
                      type="number"
                      value={settings.sessionTimeout}
                      onChange={(e) => setSettings({ ...settings, sessionTimeout: Number(e.target.value) })}
                      className="border-slate-200 font-mono tabular-nums"
                      min="5"
                      max="120"
                    />
                    <p className="text-xs text-slate-500">Managed via NextAuth session configuration.</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {activeTab === 'maintenance' && (
              <Card className="bg-white border border-slate-200 shadow-none text-slate-900">
                <CardHeader className="border-b border-slate-200 pb-4">
                  <CardTitle className="text-base font-medium">Maintenance mode</CardTitle>
                  <CardDescription>Control downtime messaging and scheduling</CardDescription>
                </CardHeader>
                <CardContent className="pt-6 space-y-6">
                  {maintenanceLoading ? (
                    <div className="flex items-center gap-3 text-sm text-slate-500">
                      <Loader2 className="w-4 h-4 animate-spin text-[#0891b2]" /> Loading maintenance settings
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <div>
                          <p className="text-sm font-medium text-slate-900">Enable maintenance mode</p>
                          <p className="text-xs text-slate-500">Visitors will see the maintenance page while enabled.</p>
                        </div>
                        <Switch
                          checked={maintenanceForm.enabled}
                          onCheckedChange={(checked) => {
                            setMaintenanceForm((prev) => {
                              const endIso = toIsoString(prev.endAt);
                              const isPast = endIso ? Date.now() > new Date(endIso).getTime() : false;
                              return {
                                ...prev,
                                enabled: checked,
                                ...(checked && isPast ? { startAt: '', endAt: '' } : {}),
                              };
                            });
                            setMaintenanceMessage(null);
                            setMaintenanceError(null);
                          }}
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Title</Label>
                          <Input
                            type="text"
                            value={maintenanceForm.title}
                            onChange={(e) => setMaintenanceForm({ ...maintenanceForm, title: e.target.value })}
                            className="border-slate-200"
                            placeholder="System maintenance"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label>Status</Label>
                          <div className={`flex items-center gap-2 rounded-lg border px-3 h-10 text-sm ${maintenancePreview.isActive ? 'bg-emerald-50 border-emerald-200' : maintenancePreview.isPastEnd ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-200'}`}>
                            {maintenancePreview.isActive ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" strokeWidth={1.5} />
                            ) : (
                              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" strokeWidth={1.5} />
                            )}
                            <span className="font-medium text-slate-900 truncate">{maintenancePreview.statusLabel}</span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label>Start time</Label>
                          <Input
                            type="datetime-local"
                            value={maintenanceForm.startAt}
                            onChange={(e) => setMaintenanceForm({ ...maintenanceForm, startAt: e.target.value })}
                            className="border-slate-200"
                          />
                        </div>

                        <div className="space-y-2">
                          <Label>End time</Label>
                          <Input
                            type="datetime-local"
                            value={maintenanceForm.endAt}
                            onChange={(e) => setMaintenanceForm({ ...maintenanceForm, endAt: e.target.value })}
                            className="border-slate-200"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label>Maintenance note</Label>
                        <Textarea
                          value={maintenanceForm.note}
                          onChange={(e) => setMaintenanceForm({ ...maintenanceForm, note: e.target.value })}
                          rows={4}
                          className="border-slate-200 resize-none"
                          placeholder="Tell visitors what is happening and when you will be back online"
                        />
                      </div>

                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <div className="flex items-start gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white border border-slate-200 shrink-0">
                            <CalendarClock className="h-4 w-4 text-[#0891b2]" strokeWidth={1.5} />
                          </div>
                          <div className="space-y-1">
                            <p className="text-xs font-mono text-slate-500">Visitor preview</p>
                            <p className="text-sm font-medium text-slate-900">
                              {(maintenanceForm.title || 'System maintenance').trim()}
                            </p>
                            <p className="text-xs text-slate-600">
                              {maintenanceForm.note.trim() || 'We are improving the site and will be back shortly.'}
                            </p>
                            <div className="text-xs font-mono tabular-nums text-slate-500 pt-1">
                              {maintenancePreview.startAtIso || maintenancePreview.endAtIso ? (
                                <span>
                                  Window: {maintenancePreview.startAtIso ? new Date(maintenancePreview.startAtIso).toLocaleString() : 'Now'}
                                  {' - '}
                                  {maintenancePreview.endAtIso ? new Date(maintenancePreview.endAtIso).toLocaleString() : 'Until further notice'}
                                </span>
                              ) : (
                                <span>Window: Not scheduled</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <Button
                          onClick={handleMaintenanceSave}
                          disabled={maintenanceSaving}
                          className="bg-[#0891b2] hover:bg-[#0e7490] text-white font-medium"
                        >
                          {maintenanceSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" strokeWidth={1.5} />}
                          {maintenanceSaving ? 'Saving' : 'Update maintenance'}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setMaintenanceForm((prev) => ({ ...prev, startAt: '', endAt: '' }))}
                          className="border-slate-200 text-slate-700 hover:bg-slate-100"
                        >
                          Clear schedule
                        </Button>
                        {maintenanceMessage && <p className="text-sm text-emerald-700 font-medium">{maintenanceMessage}</p>}
                        {maintenanceError && <p className="text-sm text-red-700 font-medium">{maintenanceError}</p>}
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
