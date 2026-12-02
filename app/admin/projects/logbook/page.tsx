'use client';

import { useState, useEffect } from 'react';
import useSWR from 'swr';
import { Plane, Plus, Save, Clock, MapPin, X, Star, GripVertical, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { DeleteDialog } from '@/components/admin/DeleteDialog';
import { calculateDurationInMonths, getDisplayDuration } from '@/lib/experience/duration';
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';

interface FlightEntry {
  id: string;
  callsign: string;
  company: string;
  departure: {
    roles: string[];
    highlightedRole: string;
    code: string;
    date: string;
  };
  arrival: {
    status: string;
    code: string;
    date: string;
  };
  projectName: string;
  duration: string;
  crew: string[];
  responsibilities: string[];
  color: string;
  location: string;
  category: string;
  order: number;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

const fetcher = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch flights');
  const json = await res.json();
  if (!json.success) throw new Error('Failed to load flights');
  return json.data.sort((a: FlightEntry, b: FlightEntry) => (a.order || 0) - (b.order || 0));
};

export default function FlightLogbookPage() {
  const { data: flights = [], mutate, isLoading, error } = useSWR<FlightEntry[]>('/api/admin/experience/flights', fetcher);
  const [saving, setSaving] = useState(false);

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<string>('All');

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const [formData, setFormData] = useState<Omit<FlightEntry, 'id' | 'createdAt' | 'updatedAt'>>({
    callsign: '',
    company: '',
    departure: {
      roles: [],
      highlightedRole: '',
      code: '',
      date: '',
    },
    arrival: {
      status: 'Landed',
      code: '',
      date: '',
    },
    projectName: '',
    duration: '',
    crew: [],
    responsibilities: [],
    color: 'blue',
    location: '',
    category: 'Development',
    order: 0,
    isActive: false,
  });

  const flightTypes = ['All', 'Development', 'Leadership', 'Freelance', 'Open Source'];

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = flights.findIndex((item) => item.id === active.id);
      const newIndex = flights.findIndex((item) => item.id === over.id);

      const newItems = arrayMove(flights, oldIndex, newIndex);
      
      const updatedItems = newItems.map((item, index) => ({
        ...item,
        order: index,
      }));

      mutate(updatedItems, false);

      try {
        await Promise.all(
          updatedItems.map((item) =>
            fetch(`/api/admin/experience/flights/${item.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ order: item.order }),
            })
          )
        );
      } catch (err) {
        console.error('Error updating flight order:', err);
        toast.error('Failed to update flight order');
        mutate();
      }
    }
  };

  const handleToggleActive = async (flight: FlightEntry) => {
    try {
      const response = await fetch(`/api/admin/experience/flights/${flight.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !flight.isActive }),
      });

      if (response.ok) {
        mutate(
          flights.map((f) => (f.id === flight.id ? { ...f, isActive: !f.isActive } : f)),
          false
        );
        toast.success('Flight status updated');
      } else {
        toast.error('Failed to update flight status');
      }
    } catch (error) {
      console.error('Error toggling active status:', error);
      toast.error('Failed to update flight status');
    }
  };

  const filteredFlights = filterType === 'All' 
    ? flights 
    : flights.filter(f => f.category === filterType);

  const totalProjects = flights.length;
  const developmentProjects = flights.filter(f => f.category === 'Development').length;
  const freelanceProjects = flights.filter(f => f.category === 'Freelance').length;
  const openSourceProjects = flights.filter(f => f.category === 'Open Source').length;

  const handleEdit = (flight: FlightEntry) => {
    const isOngoing = flight.isActive || flight.arrival?.status === 'In Progress';
    const hasNoEndDate = !flight.arrival?.date || flight.arrival?.date === '0001-01-01';

    let duration = flight.duration;
    if (isOngoing && hasNoEndDate && flight.departure?.date) {
      const autoDur = calculateDurationInMonths(flight.departure.date, '', true, flight.arrival?.status);
      if (autoDur > 0) {
        duration = autoDur.toString();
      }
    }

    setFormData({
      callsign: flight.callsign,
      company: flight.company,
      departure: flight.departure,
      arrival: {
        ...flight.arrival,
        date: flight.arrival?.date === '0001-01-01' ? '' : (flight.arrival?.date || ''),
      },
      projectName: flight.projectName,
      duration,
      crew: flight.crew,
      responsibilities: flight.responsibilities,
      color: flight.color,
      location: flight.location,
      category: flight.category,
      order: flight.order,
      isActive: flight.isActive || false,
    });
    setEditingId(flight.id);
    setIsFormOpen(true);
  };

  // Auto-calculate duration from departure date to now when active with no end date
  useEffect(() => {
    const isOngoing = formData.isActive || formData.arrival.status === 'In Progress';
    const hasNoEndDate = !formData.arrival.date || formData.arrival.date === '0001-01-01';

    if (isOngoing && hasNoEndDate && formData.departure.date) {
      const autoDuration = calculateDurationInMonths(
        formData.departure.date,
        '',
        true,
        formData.arrival.status
      );
      if (autoDuration > 0) {
        const autoStr = autoDuration.toString();
        if (formData.duration !== autoStr) {
          setFormData((prev: typeof formData) => ({ ...prev, duration: autoStr }));
        }
      }
    }
  }, [formData.departure.date, formData.arrival.date, formData.arrival.status, formData.isActive]);

  const handleDelete = async () => {
    if (deleteId) {
      try {
        const response = await fetch(`/api/admin/experience/flights/${deleteId}`, { method: 'DELETE' });
        if (response.ok) {
          mutate(flights.filter((f) => f.id !== deleteId), false);
          toast.success('Flight entry deleted');
        } else {
          toast.error('Failed to delete flight entry');
        }
      } catch (err) {
        console.error('Error deleting flight:', err);
        toast.error('Failed to delete flight entry');
      }
      setDeleteId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Auto-commit role input if still has text
    const currentRoles = [...formData.departure.roles];
    let highlightedRole = formData.departure.highlightedRole;
    const roleInput = document.getElementById('role-input') as HTMLInputElement | null;
    if (roleInput && roleInput.value.trim()) {
      const typedRole = roleInput.value.trim();
      if (!currentRoles.includes(typedRole)) {
        currentRoles.push(typedRole);
      }
      if (!highlightedRole) {
        highlightedRole = typedRole;
      }
      roleInput.value = '';
    }
    if (!highlightedRole && currentRoles.length > 0) {
      highlightedRole = currentRoles[0];
    }

    // Auto-commit responsibility input if still has text
    const currentResponsibilities = [...(formData.responsibilities || [])];
    const respInput = document.getElementById('responsibility-input') as HTMLInputElement | null;
    if (respInput && respInput.value.trim()) {
      const typedResp = respInput.value.trim();
      if (!currentResponsibilities.includes(typedResp)) {
        currentResponsibilities.push(typedResp);
      }
      respInput.value = '';
    }

    // Auto-generate departure code if blank
    const departureCode =
      formData.departure.code?.trim() ||
      (formData.company.trim().replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || 'DEV');

    // Auto-handle location
    const location = formData.location?.trim() || 'Remote';

    // Auto-handle arrival date for active/in-progress projects
    const isOngoing = formData.isActive || formData.arrival.status === 'In Progress';
    let arrivalDate = formData.arrival.date;
    if (isOngoing && !arrivalDate) {
      arrivalDate = '0001-01-01'; // Matches database schema for active roles
    }

    // Validate with specific field names
    const missing: string[] = [];
    if (!formData.company?.trim()) missing.push('Company');
    if (!formData.projectName?.trim()) missing.push('Project name');
    if (!highlightedRole?.trim() && currentRoles.length === 0) missing.push('Roles');
    if (!formData.departure?.date) missing.push('Start date');
    if (!isOngoing && !arrivalDate) missing.push('End date');

    if (missing.length > 0) {
      toast.error(`Please complete: ${missing.join(', ')}`);
      return;
    }

    // Auto-calculate duration if active and no end date
    let duration = formData.duration;
    if (isOngoing && (!formData.arrival.date || formData.arrival.date === '0001-01-01') && formData.departure.date) {
      const autoDur = calculateDurationInMonths(formData.departure.date, '', true, formData.arrival.status);
      if (autoDur > 0) {
        duration = autoDur.toString();
      }
    }

    setSaving(true);
    try {
      const flightData = {
        ...formData,
        duration: duration || formData.duration || '1',
        company: formData.company.trim(),
        projectName: formData.projectName.trim(),
        location,
        responsibilities: currentResponsibilities,
        departure: {
          ...formData.departure,
          roles: currentRoles,
          highlightedRole,
          code: departureCode,
        },
        arrival: {
          ...formData.arrival,
          date: arrivalDate,
          status: isOngoing ? (formData.arrival.status || 'In Progress') : (formData.arrival.status || 'Landed'),
        },
        callsign: formData.callsign || `FLIGHT${Date.now()}`,
        order: formData.order || flights.length + 1,
      };

      if (editingId) {
        const response = await fetch(`/api/admin/experience/flights/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(flightData),
        });
        if (!response.ok) throw new Error('Failed to update flight');
      } else {
        const response = await fetch('/api/admin/experience/flights', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(flightData),
        });
        if (!response.ok) throw new Error('Failed to create flight');
      }

      await mutate();
      resetForm();
      toast.success(editingId ? 'Flight entry updated' : 'Flight entry created');
    } catch (err) {
      console.error('Error saving flight:', err);
      toast.error('Failed to save flight entry');
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setFormData({
      callsign: '',
      company: '',
      departure: { roles: [], highlightedRole: '', code: '', date: '' },
      arrival: { status: 'Landed', code: '', date: '' },
      projectName: '',
      duration: '',
      crew: [],
      responsibilities: [],
      color: 'blue',
      location: '',
      category: 'Development',
      order: 0,
      isActive: false,
    });
    setEditingId(null);
    setIsFormOpen(false);
  };

  const addResponsibility = (responsibility: string) => {
    if (responsibility.trim()) {
      setFormData({
        ...formData,
        responsibilities: [...(formData.responsibilities || []), responsibility.trim()],
      });
    }
  };

  const removeResponsibility = (index: number) => {
    if (formData.responsibilities) {
      setFormData({
        ...formData,
        responsibilities: formData.responsibilities.filter((_, i) => i !== index),
      });
    }
  };

  const addRole = (role: string) => {
    if (role.trim() && !formData.departure.roles.includes(role.trim())) {
      const newRoles = [...formData.departure.roles, role.trim()];
      setFormData({
        ...formData,
        departure: {
          ...formData.departure,
          roles: newRoles,
          highlightedRole: formData.departure.highlightedRole || role.trim(),
        },
      });
    }
  };

  const removeRole = (index: number) => {
    const roleToRemove = formData.departure.roles[index];
    const newRoles = formData.departure.roles.filter((_, i) => i !== index);
    
    let newHighlightedRole = formData.departure.highlightedRole;
    if (roleToRemove === formData.departure.highlightedRole) {
      newHighlightedRole = newRoles.length > 0 ? newRoles[0] : '';
    }

    setFormData({
      ...formData,
      departure: {
        ...formData.departure,
        roles: newRoles,
        highlightedRole: newHighlightedRole,
      },
    });
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#0891b2]" />
        <p className="text-sm text-slate-500">Loading flight logbook</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-red-700 text-sm">Failed to load flight entries</div>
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
            <h1 className="text-2xl font-medium tracking-tight text-slate-900">Work logbook</h1>
            <p className="text-sm text-slate-500">Track your projects, experience, and achievements</p>
          </div>
        </div>

        <Button onClick={() => setIsFormOpen(true)} className="bg-[#0891b2] hover:bg-[#0e7490] text-white font-medium">
          <Plus className="w-4 h-4 mr-2" strokeWidth={1.5} /> Add entry
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total entries', value: totalProjects, icon: Clock },
          { label: 'Development', value: developmentProjects, icon: Plane },
          { label: 'Freelance', value: freelanceProjects, icon: Plane },
          { label: 'Open source', value: openSourceProjects, icon: MapPin },
        ].map((stat, i) => (
          <Card key={i} className="bg-white border border-slate-200 shadow-none text-slate-900">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <stat.icon className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />
                <p className="text-slate-500 text-xs">{stat.label}</p>
              </div>
              <p className="text-2xl font-medium tabular-nums text-slate-900">{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex gap-2 flex-wrap">
        {flightTypes.map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => setFilterType(type)}
            className={`px-3.5 h-9 rounded-lg font-medium transition-colors text-sm cursor-pointer ${
              filterType === type
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      {isFormOpen && (
        <Card className="bg-white border border-slate-200 shadow-none text-slate-900">
          <CardHeader className="border-b border-slate-200 pb-4">
            <CardTitle className="text-base font-medium">{editingId ? 'Edit entry' : 'Add new entry'}</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Start date</Label>
                  <Input type="date" value={formData.departure.date} onChange={(e) => setFormData({ ...formData, departure: { ...formData.departure, date: e.target.value } })} className="border-slate-200" required />
                </div>
                <div className="space-y-2">
                  <Label>
                    End date {formData.isActive || formData.arrival.status === 'In Progress' ? <span className="text-xs font-normal text-slate-500">(optional if active)</span> : ''}
                  </Label>
                  <Input type="date" value={formData.arrival.date} onChange={(e) => setFormData({ ...formData, arrival: { ...formData.arrival, date: e.target.value } })} className="border-slate-200" required={!formData.isActive && formData.arrival.status !== 'In Progress'} />
                </div>
                <div className="space-y-2">
                  <Label>Status</Label>
                  <select
                    value={formData.arrival.status}
                    onChange={(e) => setFormData({ ...formData, arrival: { ...formData.arrival, status: e.target.value } })}
                    className="w-full h-10 px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#0891b2]"
                    required
                  >
                    <option value="Landed">Complete</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Project name</Label>
                  <Input type="text" value={formData.projectName} onChange={(e) => setFormData({ ...formData, projectName: e.target.value })} className="border-slate-200" placeholder="E-Commerce Platform" required />
                </div>

                <div className="space-y-2">
                  <Label>Roles</Label>
                  <div className="space-y-3">
                    <div className="flex gap-2">
                      <Input
                        id="role-input"
                        className="border-slate-200"
                        placeholder="Add a role (e.g. Software Engineer)"
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            const input = e.target as HTMLInputElement;
                            addRole(input.value);
                            input.value = '';
                          }
                        }}
                      />
                      <Button type="button" variant="outline" onClick={() => {
                        const input = document.getElementById('role-input') as HTMLInputElement;
                        addRole(input.value);
                        input.value = '';
                      }} className="border-slate-200">
                        <Plus className="w-4 h-4" strokeWidth={1.5} />
                      </Button>
                    </div>

                    <div className="space-y-2 max-h-32 overflow-y-auto pr-2">
                      {formData.departure.roles.map((role, index) => (
                        <div key={index} className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                          <div className="flex items-center gap-2">
                            <input
                              type="radio"
                              name="highlightedRole"
                              checked={formData.departure.highlightedRole === role}
                              onChange={() => setFormData({ ...formData, departure: { ...formData.departure, highlightedRole: role } })}
                              className="text-[#0891b2] focus:ring-[#0891b2] cursor-pointer"
                            />
                            <span className="text-sm text-slate-900 font-medium">{role}</span>
                          </div>
                          <button type="button" onClick={() => removeRole(index)} className="text-red-600 hover:text-red-700 p-1 cursor-pointer" aria-label="Remove role">
                            <X className="w-4 h-4" strokeWidth={1.5} />
                          </button>
                        </div>
                      ))}
                    </div>
                    {formData.departure.roles.length === 0 && (
                      <p className="text-xs text-slate-500 text-center py-2">Type a role above and press Enter or +</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Company</Label>
                  <Input type="text" value={formData.company} onChange={(e) => setFormData({ ...formData, company: e.target.value })} className="border-slate-200" placeholder="Tech Solutions Inc." required />
                </div>
                <div className="space-y-2">
                  <Label>Departure code <span className="text-xs font-normal text-slate-500">(optional)</span></Label>
                  <Input type="text" value={formData.departure.code} onChange={(e) => setFormData({ ...formData, departure: { ...formData.departure, code: e.target.value } })} className="border-slate-200" placeholder="FSD, DEV" />
                </div>
                <div className="space-y-2">
                  <Label>Location</Label>
                  <Input type="text" value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} className="border-slate-200" placeholder="Remote / Jakarta" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Duration (months)</Label>
                    {(formData.isActive || formData.arrival.status === 'In Progress') && (!formData.arrival.date || formData.arrival.date === '0001-01-01') && formData.departure.date && (
                      <span className="text-xs font-mono tabular-nums text-[#0e7490] bg-cyan-50 border border-cyan-200 px-2 py-0.5 rounded-md">
                        Auto ({formData.duration || 0} mo)
                      </span>
                    )}
                  </div>
                  <Input
                    type="number"
                    step="1"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    className="border-slate-200"
                    placeholder="6"
                    required
                  />
                  {(formData.isActive || formData.arrival.status === 'In Progress') && (!formData.arrival.date || formData.arrival.date === '0001-01-01') && (
                    <p className="text-xs text-slate-500">
                      Calculated automatically from start date ({formData.departure.date || '-'}) to today.
                    </p>
                  )}
                </div>
                <div className="flex items-center space-x-2 pt-6">
                  <Checkbox
                    id="isActive"
                    checked={formData.isActive}
                    onCheckedChange={(c) => setFormData({ ...formData, isActive: !!c })}
                    className="border-slate-300 data-[state=checked]:bg-[#0891b2] data-[state=checked]:text-white"
                  />
                  <label
                    htmlFor="isActive"
                    className="text-sm font-medium text-slate-900 flex items-center gap-2 cursor-pointer"
                  >
                    <Star className={`w-4 h-4 ${formData.isActive ? 'text-amber-500 fill-amber-500' : 'text-slate-400'}`} strokeWidth={1.5} />
                    Currently active
                  </label>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Technologies (comma separated)</Label>
                <Input type="text" value={formData.crew?.join(', ') || ''} onChange={(e) => setFormData({ ...formData, crew: e.target.value.split(',').map(t => t.trim()) })} className="border-slate-200" placeholder="Next.js, TypeScript, Tailwind CSS" />
              </div>

              <div className="space-y-2">
                <Label>Key responsibilities</Label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {formData.responsibilities?.map((res, index) => (
                    <span key={index} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 text-slate-800 text-xs">
                      {res}
                      <button type="button" onClick={() => removeResponsibility(index)} className="text-red-600 hover:text-red-700 ml-1 cursor-pointer" aria-label="Remove responsibility"><X className="w-3 h-3" /></button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    id="responsibility-input"
                    className="border-slate-200"
                    placeholder="Add responsibility"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const input = e.target as HTMLInputElement;
                        addResponsibility(input.value);
                        input.value = '';
                      }
                    }}
                  />
                  <Button type="button" variant="outline" onClick={() => {
                    const input = document.getElementById('responsibility-input') as HTMLInputElement;
                    addResponsibility(input.value);
                    input.value = '';
                  }} className="border-slate-200">
                    <Plus className="w-4 h-4" strokeWidth={1.5} />
                  </Button>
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

      <div className="bg-white border border-slate-200 text-slate-900 rounded-xl p-6">
        <div className="mb-4">
          <p className="text-slate-500 text-xs">Drag and drop to reorder · Click star to mark as currently active</p>
        </div>

        {filteredFlights.length === 0 ? (
          <div className="text-center py-12 text-slate-500 text-sm">
            No flight entries found
          </div>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={filteredFlights.map((item) => item.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-3">
                {filteredFlights.map((flight) => (
                  <SortableFlightItem key={flight.id} flight={flight} onEdit={handleEdit} onDelete={setDeleteId} onToggleActive={handleToggleActive} />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>

      <DeleteDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete flight entry"
        description="Are you sure you want to delete this flight entry? This action cannot be undone."
        itemName={flights.find(f => f.id === deleteId)?.projectName || ''}
      />
    </div>
  );
}

interface SortableFlightItemProps {
  flight: FlightEntry;
  onEdit: (flight: FlightEntry) => void;
  onDelete: (id: string) => void;
  onToggleActive: (flight: FlightEntry) => void;
}

function SortableFlightItem({ flight, onEdit, onDelete, onToggleActive }: SortableFlightItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: flight.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const getCategoryBadge = (category: string) => {
    switch (category) {
      case 'Development':
        return 'bg-cyan-50 text-[#0e7490] border border-cyan-200';
      case 'Leadership':
        return 'bg-slate-100 text-slate-700 border border-slate-200';
      case 'Freelance':
        return 'bg-amber-50 text-amber-800 border border-amber-200';
      default:
        return 'bg-emerald-50 text-emerald-800 border border-emerald-200';
    }
  };

  return (
    <div ref={setNodeRef} style={style} className="bg-white border border-slate-200 rounded-xl p-4 hover:bg-slate-50 transition-colors">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button type="button" {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing text-slate-400 hover:text-slate-700 p-1" aria-label="Reorder entry">
            <GripVertical className="w-4 h-4" strokeWidth={1.5} />
          </button>
          <button type="button" onClick={() => onToggleActive(flight)} className={`transition-colors cursor-pointer ${flight.isActive ? 'text-amber-500 hover:text-amber-600' : 'text-slate-300 hover:text-slate-500'}`} title={flight.isActive ? 'Currently active' : 'Mark as active'} aria-label="Toggle active status">
            <Star className="w-4 h-4" fill={flight.isActive ? 'currentColor' : 'none'} strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 w-full">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <span className="font-medium text-slate-900 truncate">{flight.company}</span>
              {flight.isActive && (
                <span className="px-2 py-0.5 rounded-md text-xs font-mono bg-amber-50 border border-amber-200 text-amber-800">
                  Active
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 truncate">{flight.projectName}</p>
          </div>

          <div className="min-w-0">
            <div className="text-xs text-slate-500 mb-0.5">Role</div>
            <p className="text-sm text-slate-900 font-medium truncate">{flight.departure.highlightedRole}</p>
          </div>

          <div className="min-w-0">
            <div className="text-xs text-slate-500 mb-0.5">Duration</div>
            <p className="text-sm text-slate-900 font-mono tabular-nums">
              {getDisplayDuration(flight)} mo
              {(flight.isActive || flight.arrival?.status === 'In Progress') && (!flight.arrival?.date || flight.arrival?.date === '0001-01-01') && (
                <span className="ml-1 text-xs text-[#0891b2]">(Active)</span>
              )}
            </p>
          </div>

          <div className="min-w-0">
            <div className="text-xs text-slate-500 mb-0.5">Category</div>
            <span className={`inline-block px-2 py-0.5 rounded-md text-xs font-mono ${getCategoryBadge(flight.category)}`}>
              {flight.category}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 w-full sm:w-auto justify-end mt-2 sm:mt-0">
          <Button variant="ghost" size="sm" onClick={() => onEdit(flight)} className="text-[#0891b2] hover:bg-slate-100 hover:text-slate-900">
            Edit
          </Button>
          <Button variant="ghost" size="sm" onClick={() => onDelete(flight.id)} className="text-red-600 hover:bg-red-50 hover:text-red-700">
            Delete
          </Button>
        </div>
      </div>
    </div>
  );
}
