import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Settings, Plus, Trash2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { apiClient } from "@/services/api";
import {
  convertDbRoleToDisplay,
  type RoleDefinition,
} from "@/utils/rolePermissions";
import type { DbRole, NavigationMenu } from "../types";
import { TreePermissionConfig } from "@/components/permissions/TreePermissionConfig";

// 导航菜单列表（用于角色权限配置）
const navigationMenus: NavigationMenu[] = [
  { url: "/", label: "管理驾驶舱" },
  { url: "/operation-dashboard", label: "运营数据看板" },
  { url: "/projects", label: "项目运营管理" },
  { url: "/weekly-reports", label: "周报管理" },
  { url: "/time-statistics", label: "工时管理" },
  { url: "/faq", label: "FAQ知识库" },
  { url: "/data-maintenance", label: "数据维护" },
];

// 系统预设角色（不可删除）
const SYSTEM_ROLE_NAMES = ['admin', 'manager', 'csm', 'faq_reviewer'];

interface RoleSettingsProps {
  allRoles: RoleDefinition[];
  setAllRoles: React.Dispatch<React.SetStateAction<RoleDefinition[]>>;
  dbRoles: DbRole[];
  setDbRoles: React.Dispatch<React.SetStateAction<DbRole[]>>;
}

export default function RoleSettings({ allRoles, setAllRoles, dbRoles, setDbRoles }: RoleSettingsProps) {
  // 角色权限配置状态
  const [selectedRole, setSelectedRole] = useState<string>("");
  const [selectedRoleId, setSelectedRoleId] = useState<string>("");
  const [roleDialog, setRoleDialog] = useState(false);
  const [roleForm, setRoleForm] = useState({ name: "", description: "" });
  const [roleNameError, setRoleNameError] = useState("");
  const [deleteRoleDialog, setDeleteRoleDialog] = useState(false);
  const [deletingRole, setDeletingRole] = useState<{ id: string; name: string } | null>(null);

  // 角色权限映射（从数据库加载）
  const [rolePermissions, setRolePermissions] = useState<Record<string, string[]>>({});

  // 角色二级权限映射（从数据库加载）
  const [roleSecondaryPermissions, setRoleSecondaryPermissions] = useState<Record<string, Record<string, string[]>>>({});

  // 从API加载角色权限
  useEffect(() => {
    const loadPermissions = async () => {
      try {
        const permissions = await apiClient.getAllRolePermissions();
        setRolePermissions(permissions);

        // 加载二级权限
        const secondaryPermissions = await apiClient.getAllRoleSecondaryPermissions();
        setRoleSecondaryPermissions(secondaryPermissions);
      } catch (error) {
        // 加载权限失败时静默处理
      }
    };

    loadPermissions();

    // 默认选中第一个角色
    if (allRoles.length > 0 && !selectedRole) {
      const firstRole = allRoles[0];
      setSelectedRole(firstRole.key);
      const dbRole = dbRoles.find(r => r.name === firstRole.key);
      if (dbRole) {
        setSelectedRoleId(dbRole.id);
      }
    }
  }, [allRoles, dbRoles]);

  // 选择角色时更新selectedRoleId
  const handleSelectRole = (roleKey: string) => {
    setSelectedRole(roleKey);
    const dbRole = dbRoles.find(r => r.name === roleKey);
    if (dbRole) {
      setSelectedRoleId(dbRole.id);
    }
  };

  // 切换角色的菜单权限（调用API）
  const toggleRoleMenu = async (roleKey: string, menuUrl: string) => {
    const dbRole = dbRoles.find(r => r.name === roleKey);
    if (!dbRole) {
      toast.error("找不到对应的角色");
      return;
    }

    try {
      const result = await apiClient.toggleRolePermission(dbRole.id, menuUrl);

      // 更新本地状态
      setRolePermissions(prev => ({
        ...prev,
        [roleKey]: result.permissions
      }));
    } catch (error: any) {
      toast.error(error.response?.data?.error || '更新权限失败');
    }
  };

  // 角色名称变更时检查
  const handleRoleNameChange = (name: string) => {
    setRoleForm({ ...roleForm, name });

    if (dbRoles.some(r => r.name === name.trim())) {
      setRoleNameError("该角色名称已存在");
    } else {
      setRoleNameError(name.trim() ? "" : "角色名称不能为空");
    }
  };

  // 处理新增角色 - 保存到数据库
  const handleAddRole = async () => {
    if (!roleForm.name.trim()) {
      setRoleNameError("角色名称不能为空");
      return;
    }

    if (dbRoles.some(r => r.name === roleForm.name.trim())) {
      setRoleNameError("该角色名称已存在");
      return;
    }

    try {
      // 调用后端 API 创建角色到数据库
      const newRoleFromApi = await apiClient.createRole({
        name: roleForm.name.trim(),
        description: roleForm.description || undefined,
      });

      // 将新角色转换为前端显示格式
      const newRole = convertDbRoleToDisplay(newRoleFromApi);

      // 更新本地状态（新角色默认无权限）
      setAllRoles(prev => [...prev, newRole]);
      setRolePermissions(prev => ({
        ...prev,
        [newRole.key]: [],
      }));
      setDbRoles(prev => [...prev, newRoleFromApi]);

      // 选中新创建的角色
      handleSelectRole(newRole.key);

      toast.success(`角色 "${roleForm.name}" 已创建，请配置菜单权限`);
      setRoleDialog(false);
      setRoleForm({ name: "", description: "" });
      setRoleNameError("");
    } catch (error: any) {
      const errorMessage = error.response?.data?.error || error.message || '创建角色失败';
      console.error('[RoleSettings] Failed to create role:', error);
      toast.error(errorMessage);
    }
  };

  // 打开删除角色确认弹窗
  const openDeleteRole = (role: { id: string; name: string }) => {
    // 检查是否为系统预设角色
    if (SYSTEM_ROLE_NAMES.includes(role.name)) {
      toast.error(`系统预设角色 "${role.name}" 不可删除`);
      return;
    }
    setDeletingRole(role);
    setDeleteRoleDialog(true);
  };

  // 确认删除角色 - 从数据库删除
  const handleDeleteRole = async () => {
    if (!deletingRole) return;

    try {
      // 调用后端 API 删除角色（后端会同时删除权限配置）
      await apiClient.deleteRole(deletingRole.id);

      // 更新本地状态
      setDbRoles(prev => prev.filter(r => r.id !== deletingRole.id));
      setAllRoles(prev => prev.filter(r => r.key !== deletingRole.name));

      // 更新权限状态
      setRolePermissions(prev => {
        const updated = { ...prev };
        delete updated[deletingRole.name];
        return updated;
      });

      // 如果删除的是当前选中的角色，切换到第一个角色
      if (selectedRole === deletingRole.name) {
        const remainingRoles = allRoles.filter(r => r.key !== deletingRole.name);
        if (remainingRoles.length > 0) {
          handleSelectRole(remainingRoles[0].key);
        }
      }

      const savedName = deletingRole.name;
      setDeleteRoleDialog(false);
      setDeletingRole(null);

      setTimeout(() => {
        toast.success(`角色 "${savedName}" 已删除`);
      }, 100);
    } catch (error: any) {
      console.error('[RoleSettings] Failed to delete role:', error);
      const errorMsg = error.response?.data?.error || error.message || '删除角色失败';
      if (errorMsg.includes('assigned users') || errorMsg.includes('关联')) {
        toast.error(`角色 "${deletingRole.name}" 下有关联用户，无法删除`);
      } else {
        toast.error(errorMsg);
      }
      setDeleteRoleDialog(false);
      setDeletingRole(null);
    }
  };

  // 判断角色是否可删除
  const canDeleteRole = (roleName: string): boolean => {
    return !SYSTEM_ROLE_NAMES.includes(roleName);
  };

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold flex items-center gap-2">
          <Settings className="h-4 w-4 text-primary" />
          角色菜单权限配置
        </h3>
        <Dialog open={roleDialog} onOpenChange={(open) => {
          setRoleDialog(open);
          if (!open) {
            setRoleForm({ name: "", description: "" });
            setRoleNameError("");
          }
        }}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1">
              <Plus className="h-4 w-4" />
              新增角色
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>新增角色</DialogTitle>
              <DialogDescription>创建新的角色</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label>角色名称 *</Label>
                <Input
                  value={roleForm.name}
                  onChange={(e) => handleRoleNameChange(e.target.value)}
                  placeholder="如：部门经理、审核员"
                  className={cn(roleNameError ? "border-destructive" : "")}
                />
                {roleNameError && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="h-4 w-4" />
                    {roleNameError}
                  </p>
                )}
              </div>
              <div className="grid gap-2">
                <Label>角色描述（可选）</Label>
                <Input
                  value={roleForm.description}
                  onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
                  placeholder="角色的功能描述"
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setRoleDialog(false)}>取消</Button>
              <Button onClick={handleAddRole} disabled={!!roleNameError}>确认添加</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* 删除角色确认弹窗 */}
        <AlertDialog open={deleteRoleDialog} onOpenChange={setDeleteRoleDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>确认删除角色</AlertDialogTitle>
              <AlertDialogDescription>
                确定要删除角色 "{deletingRole?.name}" 吗？此操作无法撤销。
                <br />
                <span className="text-destructive font-medium">
                  注意：如果该角色下有关联用户，将无法删除。
                </span>
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setDeletingRole(null)}>取消</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteRole}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                确认删除
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* 角色列表 */}
        <div className="space-y-3">
          <Label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            选择角色 ({allRoles.length})
          </Label>
          <div className="space-y-2">
            {allRoles.map((role) => {
              const dbRole = dbRoles.find(r => r.name === role.key);
              const isSystemRole = SYSTEM_ROLE_NAMES.includes(role.key);
              return (
                <div
                  key={role.key}
                  className={cn(
                    "flex items-center justify-between rounded-md border p-2 transition-colors",
                    selectedRole === role.key ? "bg-primary text-primary-foreground" : "hover:bg-accent"
                  )}
                >
                  <Button
                    variant="ghost"
                    className={cn(
                      "flex-1 justify-start h-8",
                      selectedRole === role.key && "text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground"
                    )}
                    onClick={() => handleSelectRole(role.key)}
                  >
                    <Badge
                      variant={selectedRole === role.key ? "secondary" : "outline"}
                      className={cn(
                        "mr-2 px-2 py-0.5",
                        selectedRole === role.key ? "bg-primary-foreground/20 text-primary-foreground border-primary-foreground/30" : role.class
                      )}
                    >
                      {role.name}
                    </Badge>
                  </Button>
                  {!isSystemRole && dbRole && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className={cn(
                        "h-7 w-7 text-muted-foreground hover:text-destructive",
                        selectedRole === role.key && "text-primary-foreground/70 hover:text-destructive"
                      )}
                      onClick={(e) => {
                        e.stopPropagation();
                        openDeleteRole({ id: dbRole.id, name: role.key });
                      }}
                      title="删除角色"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 树形权限配置 */}
        <div className="lg:col-span-3">
          {selectedRole ? (
            <TreePermissionConfig
              roleName={selectedRole}
              roleId={selectedRoleId}
              primaryMenus={navigationMenus}
              rolePermissions={rolePermissions}
              secondaryPermissions={roleSecondaryPermissions[selectedRole] || {}}
              onPrimaryPermissionChange={(url) => toggleRoleMenu(selectedRole, url)}
              onSecondaryPermissionsChange={async (pageKey, permissions) => {
                if (!selectedRoleId) return;

                try {
                  await apiClient.setRoleSecondaryPermissions(selectedRoleId, pageKey, permissions);

                  // 更新本地状态
                  setRoleSecondaryPermissions(prev => ({
                    ...prev,
                    [selectedRole]: {
                      ...prev[selectedRole],
                      [pageKey]: permissions
                    }
                  }));
                } catch (error: any) {
                  toast.error(error.response?.data?.error || '更新二级权限失败');
                }
              }}
            />
          ) : (
            <Card className="p-8">
              <div className="text-center text-muted-foreground">
                请先选择一个角色
              </div>
            </Card>
          )}
        </div>
      </div>
    </Card>
  );
}
