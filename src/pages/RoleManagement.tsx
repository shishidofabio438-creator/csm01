import { useState, useEffect } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { RoleTable, type Role } from '@/components/admin/RoleTable';
import { RoleForm } from '@/components/admin/RoleForm';
import { apiClient } from '@/services/api';
import { toast } from 'sonner';
import { Plus, Search } from 'lucide-react';

export default function RoleManagement() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [createDialog, setCreateDialog] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<Role | null>(null);

  // 加载角色列表
  useEffect(() => {
    loadRoles();
  }, []);

  const loadRoles = async () => {
    try {
      setIsLoading(true);
      const data = await apiClient.getRoles();
      setRoles(data);
    } catch (error: any) {
      toast.error(error.message || '加载角色失败');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateRole = async (data: { name: string; description?: string }) => {
    try {
      setIsSubmitting(true);
      const newRole = await apiClient.createRole(data);
      setRoles([...roles, newRole]);
      setCreateDialog(false);
      toast.success('角色创建成功');
    } catch (error: any) {
      toast.error(error.response?.data?.error || '创建失败');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateRole = async (data: { name: string; description?: string }) => {
    if (!editingRole) return;
    try {
      setIsSubmitting(true);
      const updatedRole = await apiClient.updateRole(editingRole.id, data);
      setRoles(roles.map(r => r.id === editingRole.id ? updatedRole : r));
      setEditingRole(null);
      toast.success('角色更新成功');
    } catch (error: any) {
      toast.error(error.response?.data?.error || '更新失败');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteRole = async () => {
    if (!deleteConfirm) return;
    try {
      setIsSubmitting(true);
      await apiClient.deleteRole(deleteConfirm.id);
      setRoles(roles.filter(r => r.id !== deleteConfirm.id));
      setDeleteConfirm(null);
      toast.success('角色删除成功');
    } catch (error: any) {
      toast.error(error.response?.data?.error || '删除失败');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredRoles = roles.filter(role =>
    role.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (role.description?.toLowerCase().includes(searchTerm.toLowerCase()) ?? false)
  );

  return (
    <DashboardLayout>
      <div className="space-y-6 pt-12 lg:pt-0">
        {/* 页面标题 */}
        <div>
          <h1 className="text-3xl font-bold">角色管理</h1>
          <p className="text-muted-foreground mt-2">管理系统中的角色和权限</p>
        </div>

        {/* 操作栏 */}
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="搜索角色..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Button onClick={() => setCreateDialog(true)} className="gap-2">
            <Plus className="h-4 w-4" />
            新增角色
          </Button>
        </div>

        {/* 角色表格 */}
        <RoleTable
          roles={filteredRoles}
          onEdit={setEditingRole}
          onDelete={setDeleteConfirm}
          isLoading={isLoading}
        />
      </div>

      {/* 创建角色对话框 */}
      <Dialog open={createDialog} onOpenChange={setCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>创建新角色</DialogTitle>
            <DialogDescription>
              输入角色名称和描述来创建新角色
            </DialogDescription>
          </DialogHeader>
          <RoleForm onSubmit={handleCreateRole} isLoading={isSubmitting} />
        </DialogContent>
      </Dialog>

      {/* 编辑角色对话框 */}
      <Dialog open={!!editingRole} onOpenChange={(open) => !open && setEditingRole(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>编辑角色</DialogTitle>
            <DialogDescription>
              修改角色信息
            </DialogDescription>
          </DialogHeader>
          {editingRole && (
            <RoleForm
              role={editingRole}
              onSubmit={handleUpdateRole}
              isLoading={isSubmitting}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* 删除确认对话框 */}
      <AlertDialog open={!!deleteConfirm} onOpenChange={(open) => !open && setDeleteConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>删除角色</AlertDialogTitle>
            <AlertDialogDescription>
              确定要删除角色 "{deleteConfirm?.name}" 吗？此操作无法撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex gap-3 justify-end">
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteRole}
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
