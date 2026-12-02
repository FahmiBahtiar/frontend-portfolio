'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import useSWR from 'swr';
import { Users, Plus, Save, Shield, Mail, User as UserIcon, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/admin/DataTable';
import { DeleteDialog } from '@/components/admin/DeleteDialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';

interface AuthorizedUser {
  _id: string;
  email: string;
  name: string;
  role: 'admin' | 'editor';
  isActive: boolean;
  lastLogin?: string;
  createdAt: string;
  updatedAt: string;
}

interface UserTableItem extends AuthorizedUser {
  id: string; // Map from _id for DataTable compatibility
}

const fetcher = async (url: string) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch users');
  const json = await res.json();
  if (!json.success) throw new Error('Failed to load users');
  return json.data;
};

export default function AuthorizedUsersPage() {
  const { data: users = [], mutate, isLoading, error } = useSWR<AuthorizedUser[]>('/api/admin/auth/users', fetcher);
  
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AuthorizedUser | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AuthorizedUser | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    email: '',
    name: '',
    role: 'editor' as 'admin' | 'editor',
    isActive: true,
  });

  const tableData: UserTableItem[] = users.map(user => ({
    ...user,
    id: user._id,
  }));

  const handleCreate = () => {
    setEditingUser(null);
    setFormData({
      email: '',
      name: '',
      role: 'editor',
      isActive: true,
    });
    setIsFormOpen(true);
  };

  const handleEdit = (user: AuthorizedUser) => {
    setEditingUser(user);
    setFormData({
      email: user.email,
      name: user.name,
      role: user.role,
      isActive: user.isActive,
    });
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.email.trim() || !formData.name.trim()) {
      toast.error('Please complete Email and Name');
      return;
    }

    setSaving(true);
    try {
      if (editingUser) {
        const response = await fetch(`/api/admin/auth/users/${editingUser._id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: formData.name,
            role: formData.role,
            isActive: formData.isActive,
          }),
        });

        if (response.ok) {
          await mutate();
          setIsFormOpen(false);
          resetForm();
          toast.success('User updated');
        } else {
          const error = await response.json();
          toast.error(error.message || 'Failed to update user');
        }
      } else {
        const response = await fetch('/api/admin/auth/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });

        if (response.ok) {
          await mutate();
          setIsFormOpen(false);
          resetForm();
          toast.success('User added');
        } else {
          const error = await response.json();
          toast.error(error.message || 'Failed to create user');
        }
      }
    } catch (err) {
      console.error('Error saving user:', err);
      toast.error('Error saving user');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (deleteTarget) {
      try {
        const response = await fetch(`/api/admin/auth/users/${deleteTarget._id}`, {
          method: 'DELETE',
        });

        if (response.ok) {
          await mutate(users.filter(u => u._id !== deleteTarget._id), false);
          toast.success('User removed');
        } else {
          toast.error('Failed to delete user');
        }
      } catch (err) {
        console.error('Error deleting user:', err);
        toast.error('Error deleting user');
      }
      setDeleteTarget(null);
    }
  };

  const resetForm = () => {
    setFormData({
      email: '',
      name: '',
      role: 'editor',
      isActive: true,
    });
    setEditingUser(null);
  };

  const columns = [
    {
      key: 'name',
      label: 'User',
      sortable: true,
      render: (user: UserTableItem) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center border border-slate-200">
            <UserIcon className="w-4 h-4 text-[#0891b2]" strokeWidth={1.5} />
          </div>
          <div>
            <div className="font-medium text-slate-900">{user.name}</div>
            <div className="text-xs text-slate-500">{user.email}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      label: 'Role',
      sortable: true,
      render: (user: UserTableItem) => (
        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium border ${
            user.role === 'admin'
              ? 'bg-amber-50 text-amber-800 border-amber-200'
              : 'bg-cyan-50 text-[#0e7490] border-cyan-200'
          }`}
        >
          <Shield className="w-3 h-3" strokeWidth={1.5} />
          {user.role}
        </span>
      ),
    },
    {
      key: 'isActive',
      label: 'Status',
      sortable: true,
      render: (user: UserTableItem) => (
        <span
          className={`px-2 py-0.5 rounded-md text-xs font-medium border ${
            user.isActive
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-red-50 text-red-700 border-red-200'
          }`}
        >
          {user.isActive ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      key: 'lastLogin',
      label: 'Last login',
      render: (user: UserTableItem) => (
        <span className="text-xs font-mono tabular-nums text-slate-500">
          {user.lastLogin
            ? new Date(user.lastLogin).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })
            : 'Never'}
        </span>
      ),
    },
  ];

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#0891b2]" />
        <p className="text-sm text-slate-500">Loading users</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-red-700 text-sm">Failed to load users</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center">
            <Users className="w-5 h-5 text-[#0891b2]" strokeWidth={1.5} />
          </div>
          <div>
            <h1 className="text-2xl font-medium tracking-tight text-slate-900">Authorized users</h1>
            <p className="text-sm text-slate-500">Manage admin panel access</p>
          </div>
        </div>

        <Button onClick={handleCreate} className="bg-[#0891b2] hover:bg-[#0e7490] text-white font-medium">
          <Plus className="w-4 h-4 mr-2" strokeWidth={1.5} /> Add user
        </Button>
      </div>

      <AnimatePresence>
        {isFormOpen && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>
            <Card className="bg-white border border-slate-200 shadow-none text-slate-900">
              <CardHeader className="border-b border-slate-200 pb-4">
                <CardTitle className="text-base font-medium">{editingUser ? 'Edit user' : 'Add authorized user'}</CardTitle>
              </CardHeader>
              <CardContent className="pt-6">
                <form onSubmit={handleSubmit} className="space-y-4 max-w-2xl">
                  <div className="space-y-2">
                    <Label>Email (Google account)</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" strokeWidth={1.5} />
                      <Input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        disabled={!!editingUser}
                        className="pl-9 border-slate-200 disabled:opacity-50"
                        placeholder="user@gmail.com"
                        required
                      />
                    </div>
                    {editingUser && <p className="text-xs text-slate-500">Email cannot be changed</p>}
                  </div>

                  <div className="space-y-2">
                    <Label>Name</Label>
                    <div className="relative">
                      <UserIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" strokeWidth={1.5} />
                      <Input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="pl-9 border-slate-200"
                        placeholder="John Doe"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Role</Label>
                    <select
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value as 'admin' | 'editor' })}
                      className="w-full h-10 px-3 py-2 rounded-lg bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#0891b2]"
                    >
                      <option value="editor">Editor</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>

                  <div className="flex items-center space-x-2 pt-2">
                    <Checkbox
                      id="isActive"
                      checked={formData.isActive}
                      onCheckedChange={(c) => setFormData({ ...formData, isActive: !!c })}
                      className="border-slate-300 data-[state=checked]:bg-[#0891b2] data-[state=checked]:text-white"
                    />
                    <label
                      htmlFor="isActive"
                      className="text-sm font-medium leading-none text-slate-900 cursor-pointer"
                    >
                      Active (can sign in)
                    </label>
                  </div>

                  <div className="flex justify-end gap-3 pt-4">
                    <Button type="button" variant="ghost" onClick={() => setIsFormOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={saving} className="bg-[#0891b2] hover:bg-[#0e7490] text-white font-medium">
                      {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" strokeWidth={1.5} />}
                      {editingUser ? 'Update' : 'Add user'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <DataTable
        data={tableData}
        columns={columns}
        onEdit={(item) => {
          const user = users.find(u => u._id === item.id);
          if (user) handleEdit(user);
        }}
        onDelete={(item) => {
          const user = users.find(u => u._id === item.id);
          if (user) setDeleteTarget(user);
        }}
        searchPlaceholder="Search users"
        emptyMessage="No authorized users found"
      />

      <DeleteDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete User"
        description="Are you sure you want to remove this user's access?"
        itemName={deleteTarget?.name}
      />
    </div>
  );
}
