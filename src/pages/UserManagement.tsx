import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { UserTable, type User, type Role } from '@/components/admin/UserTable';
import { UserForm } from '@/components/admin/UserForm';
import { apiClient } from '@/services/api';
import { toast } from 'sonner';
import { Plus, Search } from 'lucide-react';

export default function UserManagement() {
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [createDialog, setCreateDialog] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<User | null>(null);

  // 加载用户和角色列表
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [usersData, rolesData] = await Promise.all([
        apiClient.getUsers(),
        apiClient.getRoles(),
      ]);
      setUsers(usersData);
      setRoles(rolesData);
    } catch (error: any) {
      toast.error(error.message || '加载数据失败');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateUser = async (data: {
    name: string;
    username?: string;
    email?: string;
    password?: string;
    region?: string;
    roleIds: string[];
  }) => {
    try {
      setIsSubmitting(true);
      const newUser = await apiClient.createUser(data as any);
      setUsers([...users, newUser]);
      setCreateDialog(false);
      toast.success('用户创建成功');
    } catch (error: any) {
      toast.error(error.response?.data?.error || '创建失败');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateUser = async (data: {
    name: string;
    username?: string;
    email?: string;
    password?: string;
    region?: string;
    roleIds: string[];
  }) => {
    if (!editingUser) return;
    try {
      setIsSubmitting(true);
      const updatedUser = await apiClient.updateUser(editingUser.id, {
        name: data.name,
        email: data.email,
        region: data.region,
      });

      // 更新角色
      if (data.roleIds.length > 0) {
        await apiClient.assignRolesToUser(editingUser.id, data.roleIds);
      }

      setUsers(users.map(u => u.id === editingUser.id ? { ...updatedUser, roles: roles.filter(r => data.roleIds.includes(r.id)) } : u));
      setEditingUser(null);
      toast.success('用户更新成功');
    } catch (error: any) {
      toast.error(error.response?.data?.error || '更新失败');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteConfirm) return;
    try {
      setIsSubmitting(true);
      await apiClient.deleteUser(deleteConfirm.id);
      setUsers(users.filter(u => u.id !== deleteConfirm.id));
      setDeleteConfirm(null);
      toast.success('用户删除成功');
    } catch (error: any) {
      toast.error(error.response?.data?.error || '删除失败');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredUsers = users.filter(user =>
    user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false)
  );

  return (
    <DashboardLayout>
      <div className="space-y-6 pt-12 lg:pt-0">
        {/* 页面标题 */}
        <div>
          <h1 className="text-3xl font-bold">用户管理</h1>
          <p className="text-muted-foreground mt-2">管理系统中的用户账户和权限</p>
        </div>

        {/* 操作栏 */}
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="搜索用户..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Button onClick={() => setCreateDialog(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            新增用户
          </Button>
        </div>

        {/* 用户表格 */}
        <UserTable
          users={filteredUsers}
          onEdit={setEditingUser}
          onDelete={setDeleteConfirm}
          isLoading={isLoading}
        />
      </div>

      {/* 创建用户对话框 */}
      <Dialog open={createDialog} onOpenChange={setCreateDialog}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>创建新用户</DialogTitle>
            <DialogDescription>
              输入用户信息来创建新用户账户
            </DialogDescription>
          </DialogHeader>
          <UserForm roles={roles} onSubmit={handleCreateUser} isLoading={isSubmitting} />
        </DialogContent>
      </Dialog>

      {/* 编辑用户对话框 */}
      <Dialog open={!!editingUser} onOpenChange={(open) => !open && setEditingUser(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>编辑用户</DialogTitle>
            <DialogDescription>
              修改用户信息和权限
            </DialogDescription>
          </DialogHeader>
          {editingUser && (
            <UserForm
              user={editingUser}
              roles={roles}
              onSubmit={handleUpdateUser}
              isLoading={isSubmitting}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* 删除确认对话框 */}
      <AlertDialog open={!!deleteConfirm} onOpenChange={(open) => !open && setDeleteConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>删除用户</AlertDialogTitle>
            <AlertDialogDescription>
              确定要删除用户 "{deleteConfirm?.username}" 吗？此操作无法撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex gap-3 justify-end">
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteUser}
              disabled={isSubmitting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isSubmitting ? '删除中...' : '删除'}
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </DashboardLayout>
  );
}
