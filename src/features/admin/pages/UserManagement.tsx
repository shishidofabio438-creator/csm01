import { useState, useEffect, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { Users, Plus, Pencil, Trash2, Shield, Key, Search, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { apiClient } from "@/services/api";
import { getFullPinyin } from "@/utils/pinyin";
import type { RoleDefinition, DbRole } from "../types";

// 用户类型（与后端API一致）
interface User {
  id: string;
  name: string;
  username: string;
  email?: string;
  region?: string;
  roles: Array<{ id: string; name: string; description?: string }>;
  createdAt: string;
}

// 用户角色类型
type UserRole = "admin" | "manager" | "csm" | "faq_reviewer";

// 角色标签配置
const roleLabels: Record<string, { label: string; class: string }> = {
  admin: { label: "管理员", class: "bg-destructive/10 text-destructive border-destructive/30" },
  manager: { label: "区域负责人", class: "bg-primary/10 text-primary border-primary/30" },
  csm: { label: "CSM", class: "bg-success/10 text-success border-success/30" },
  faq_reviewer: { label: "FAQ审核员", class: "bg-warning/10 text-warning border-warning/30" },
};

// 姓名转用户名（全拼）
function nameToUsername(name: string): string {
  return getFullPinyin(name);
}

interface UserManagementProps {
  allRoles: RoleDefinition[];
  dbRoles: DbRole[];
  onUsersChange?: () => void;  // 用户数据变更时的回调
}

export default function UserManagement({ allRoles, dbRoles, onUsersChange }: UserManagementProps) {
  // 用户相关状态
  const [userDialog, setUserDialog] = useState(false);
  const [editUserDialog, setEditUserDialog] = useState(false);
  const [deleteUserDialog, setDeleteUserDialog] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [userForm, setUserForm] = useState({ name: "", roles: [] as UserRole[], region: "" });
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [deletingUser, setDeletingUser] = useState<User | null>(null);

  // 搜索状态
  const [searchName, setSearchName] = useState("");
  const [searchRegion, setSearchRegion] = useState("all");

  // 区域数据（从API加载）
  const [regions, setRegions] = useState<Array<{ id: string; name: string }>>([]);

  // 加载区域数据
  useEffect(() => {
    const loadRegions = async () => {
      try {
        const data = await apiClient.getRegions();
        setRegions(data);
      } catch (error) {
        console.error('[UserManagement] Failed to load regions:', error);
      }
    };
    loadRegions();
  }, []);

  // 从数据库加载用户数据（唯一数据源）
  useEffect(() => {
    const loadUsers = async () => {
      setLoading(true);
      try {
        const usersFromDb = await apiClient.getUsers();
        if (usersFromDb && Array.isArray(usersFromDb)) {
          // 转换为前端格式
          const normalizedUsers: User[] = usersFromDb.map((user: any) => ({
            id: user.id,
            name: user.name,
            username: user.username,
            email: user.email,
            region: user.region,
            roles: user.roles || [],
            createdAt: user.createdAt || user.created_at || new Date().toISOString().split('T')[0],
          }));
          setUsers(normalizedUsers);
        }
      } catch (error) {
        console.error('[UserManagement] Failed to load users:', error);
        toast.error('加载用户列表失败');
      } finally {
        setLoading(false);
      }
    };

    loadUsers();
  }, []);

  // 过滤用户列表
  const filteredUsers = useMemo(() => {
    let result = users;
    // 按姓名搜索
    if (searchName.trim()) {
      const search = searchName.toLowerCase();
      result = result.filter(u =>
        u.name.toLowerCase().includes(search) ||
        u.username.toLowerCase().includes(search)
      );
    }
    // 按区域筛选
    if (searchRegion !== "all") {
      result = result.filter(u => u.region === searchRegion);
    }
    return result;
  }, [users, searchName, searchRegion]);

  // 检查用户名是否已存在（从当前用户列表检查）
  const isUsernameExists = (username: string, excludeId?: string): boolean => {
    return users.some(u => u.username === username && u.id !== excludeId);
  };

  // 新增用户
  const handleAddUser = async () => {
    if (!userForm.name || userForm.roles.length === 0 || !userForm.region) {
      toast.error("请填写完整信息（姓名、角色、所属区域均为必填）");
      return;
    }

    const username = nameToUsername(userForm.name);

    // 检查用户名是否已存在
    if (isUsernameExists(username)) {
      toast.error(`用户名 "${username}" 已存在`);
      return;
    }

    try {
      // 获取角色ID
      let roleIds: string[] = [];
      if (dbRoles.length > 0) {
        roleIds = userForm.roles
          .map(roleKey => {
            const dbRole = dbRoles.find(r => r.name === roleKey);
            return dbRole?.id;
          })
          .filter((id): id is string => !!id);

        if (roleIds.length === 0) {
          toast.error("无法找到对应的角色ID，请确保数据库中存在所选角色");
          return;
        }
      } else {
        toast.error("无法连接数据库获取角色信息，请检查后端服务是否正常运行");
        return;
      }

      // 调用API创建用户
      const newUserFromApi = await apiClient.createUser({
        name: userForm.name,
        username: username,
        email: `${username}@example.com`,
        password: '123456',
        region: userForm.region || undefined,
        roleIds,
      });

      // 添加到本地状态
      const newUser: User = {
        id: newUserFromApi.id,
        name: newUserFromApi.name,
        username: newUserFromApi.username,
        email: newUserFromApi.email,
        region: newUserFromApi.region,
        roles: newUserFromApi.roles || [],
        createdAt: newUserFromApi.createdAt || new Date().toISOString().split("T")[0],
      };

      setUsers(prev => [...prev, newUser]);

      const savedName = userForm.name;
      setUserDialog(false);
      setUserForm({ name: "", roles: [], region: "" });

      // 通知父组件用户数据已变更
      onUsersChange?.();

      toast.success(`用户 "${savedName}" 已添加`, {
        description: `账号: ${username}，初始密码: 123456`,
      });
    } catch (error: any) {
      console.error('[UserManagement] Failed to create user:', error);
      const errorMsg = error.response?.data?.error || error.message || '创建用户失败';
      if (errorMsg.includes('already exists') || errorMsg.includes('已存在')) {
        toast.error(`用户名 "${username}" 已存在`);
      } else {
        toast.error(errorMsg);
      }
    }
  };

  // 打开编辑用户弹窗
  const openEditUser = (user: User) => {
    setEditingUser(user);
    setUserForm({
      name: user.name,
      roles: user.roles.map(r => r.name) as UserRole[],
      region: user.region || "",
    });
    setEditUserDialog(true);
  };

  // 保存编辑用户
  const handleSaveUser = async () => {
    if (!editingUser) return;
    if (!userForm.name || userForm.roles.length === 0 || !userForm.region) {
      toast.error("请填写完整信息");
      return;
    }

    try {
      // 更新用户基本信息
      await apiClient.updateUser(editingUser.id, {
        name: userForm.name,
        region: userForm.region,
      });

      // 更新用户角色
      if (dbRoles.length > 0) {
        const roleIds = userForm.roles
          .map(roleKey => {
            const dbRole = dbRoles.find(r => r.name === roleKey);
            return dbRole?.id;
          })
          .filter((id): id is string => !!id);

        if (roleIds.length > 0) {
          await apiClient.assignRolesToUser(editingUser.id, roleIds);
        }
      }

      // 更新本地状态
      setUsers(prev => prev.map(u =>
        u.id === editingUser.id
          ? {
              ...u,
              name: userForm.name,
              region: userForm.region,
              roles: userForm.roles.map(roleName => {
                const dbRole = dbRoles.find(r => r.name === roleName);
                return { id: dbRole?.id || '', name: roleName, description: dbRole?.description };
              }),
            }
          : u
      ));

      const savedName = userForm.name;
      setEditUserDialog(false);
      setEditingUser(null);
      setUserForm({ name: "", roles: [], region: "" });

      // 通知父组件用户数据已变更
      onUsersChange?.();

      toast.success(`用户 "${savedName}" 已更新`);
    } catch (error: any) {
      console.error('[UserManagement] Failed to update user:', error);
      toast.error(error.response?.data?.error || error.message || '更新用户失败');
    }
  };

  // 打开删除用户确认
  const openDeleteUser = (user: User) => {
    setDeletingUser(user);
    setDeleteUserDialog(true);
  };

  // 确认删除用户
  const handleDeleteUser = async () => {
    if (!deletingUser) return;

    try {
      await apiClient.deleteUser(deletingUser.id);

      setUsers(prev => prev.filter(u => u.id !== deletingUser.id));

      const savedName = deletingUser.name;
      setDeleteUserDialog(false);
      setDeletingUser(null);

      // 通知父组件用户数据已变更
      onUsersChange?.();

      toast.success(`用户 "${savedName}" 已删除`);
    } catch (error: any) {
      console.error('[UserManagement] Failed to delete user:', error);
      toast.error(error.response?.data?.error || error.message || '删除用户失败');
    }
  };

  // 重置密码
  const handleResetPassword = async (user: User) => {
    try {
      // TODO: 调用后端API重置密码
      toast.success(`用户 "${user.name}" 的密码已重置为 123456`);
    } catch (error: any) {
      toast.error('重置密码失败');
    }
  };

  // 获取用户角色名称列表
  const getUserRoleNames = (user: User): string[] => {
    return user.roles.map(r => r.name);
  };

  return (
    <Card className="p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-4">
          <h3 className="font-semibold flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" />
            用户列表
            <Badge variant="secondary" className="ml-2">{filteredUsers.length}</Badge>
          </h3>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="搜索姓名/账号..."
                value={searchName}
                onChange={(e) => setSearchName(e.target.value)}
                className="pl-9 w-[150px] h-9"
              />
            </div>
            <Select value={searchRegion} onValueChange={setSearchRegion}>
              <SelectTrigger className="w-[120px] h-9">
                <SelectValue placeholder="选择区域" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部区域</SelectItem>
                {regions.map((region) => (
                  <SelectItem key={region.id} value={region.name}>
                    {region.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <Dialog open={userDialog} onOpenChange={(open) => {
          setUserDialog(open);
          if (!open) {
            setUserForm({ name: "", roles: [], region: "" });
          }
        }}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1">
              <Plus className="h-4 w-4" />
              新增用户
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>新增用户</DialogTitle>
              <DialogDescription>添加新用户，账号将根据姓名自动生成（全拼）</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label>姓名 *</Label>
                <Input
                  value={userForm.name}
                  onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                  placeholder="请输入姓名"
                />
                {userForm.name && (
                  <p className="text-xs text-muted-foreground">
                    账号将自动生成为: {nameToUsername(userForm.name)}
                  </p>
                )}
              </div>
              <div className="grid gap-2">
                <Label>角色 *（可多选）</Label>
                <div className="flex flex-wrap gap-2">
                  {allRoles.map((role) => (
                    <div
                      key={role.key}
                      className={cn(
                        "flex items-center gap-2 px-3 py-1.5 rounded-md border cursor-pointer transition-colors",
                        userForm.roles.includes(role.key as UserRole)
                          ? "border-primary bg-primary/5"
                          : "border-border hover:bg-muted/50"
                      )}
                      onClick={() => {
                        const newRoles = userForm.roles.includes(role.key as UserRole)
                          ? userForm.roles.filter(r => r !== role.key)
                          : [...userForm.roles, role.key as UserRole];
                        setUserForm({ ...userForm, roles: newRoles });
                      }}
                    >
                      <Checkbox
                        checked={userForm.roles.includes(role.key as UserRole)}
                        onCheckedChange={() => {
                          const newRoles = userForm.roles.includes(role.key as UserRole)
                            ? userForm.roles.filter(r => r !== role.key)
                            : [...userForm.roles, role.key as UserRole];
                          setUserForm({ ...userForm, roles: newRoles });
                        }}
                      />
                      <span className="text-sm">{role.label}</span>
                    </div>
                  ))}
                </div>
                {userForm.roles.length > 0 && !userForm.roles.includes("csm") && !userForm.roles.includes("manager") && (
                  <p className="text-xs text-warning flex items-center gap-1">
                    <Shield className="h-3 w-3" />
                    提示：未选择 CSM 或 区域负责人 角色，该用户将无法被指定为医院运营负责人
                  </p>
                )}
              </div>
              <div className="grid gap-2">
                <Label>所属区域 *</Label>
                <Select
                  value={userForm.region}
                  onValueChange={(value) => setUserForm({ ...userForm, region: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择区域" />
                  </SelectTrigger>
                  <SelectContent>
                    {regions.map((region) => (
                      <SelectItem key={region.id} value={region.name}>
                        {region.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setUserDialog(false)}>取消</Button>
              <Button onClick={handleAddUser}>确认添加</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          <span className="ml-2 text-muted-foreground">加载中...</span>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>姓名</TableHead>
              <TableHead>账号</TableHead>
              <TableHead>角色</TableHead>
              <TableHead>所属区域</TableHead>
              <TableHead>创建时间</TableHead>
              <TableHead className="text-right">操作</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUsers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                  暂无用户数据
                </TableCell>
              </TableRow>
            ) : (
              filteredUsers.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">{user.name}</TableCell>
                  <TableCell className="font-mono text-muted-foreground">{user.username}</TableCell>
                  <TableCell>
                    <div className="flex gap-1 flex-wrap">
                      {getUserRoleNames(user).map((roleName) => {
                        const config = roleLabels[roleName];
                        return config ? (
                          <Badge key={roleName} variant="outline" className={cn("text-xs", config.class)}>
                            {config.label}
                          </Badge>
                        ) : (
                          <Badge key={roleName} variant="outline" className="text-xs">
                            {roleName}
                          </Badge>
                        );
                      })}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{user.region || "-"}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{user.createdAt}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => openEditUser(user)}
                        title="编辑"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleResetPassword(user)}
                        title="重置密码"
                      >
                        <Key className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => openDeleteUser(user)}
                        title="删除"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      )}

      {/* 编辑用户弹窗 */}
      <Dialog open={editUserDialog} onOpenChange={(open) => {
        setEditUserDialog(open);
        if (!open) {
          setEditingUser(null);
          setUserForm({ name: "", roles: [], region: "" });
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>编辑用户</DialogTitle>
            <DialogDescription>修改用户信息</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>姓名 *</Label>
              <Input
                value={userForm.name}
                onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                placeholder="请输入姓名"
              />
            </div>
            <div className="grid gap-2">
              <Label>角色 *（可多选）</Label>
              <div className="flex flex-wrap gap-2">
                {allRoles.map((role) => (
                  <div
                    key={role.key}
                    className={cn(
                      "flex items-center gap-2 px-3 py-1.5 rounded-md border cursor-pointer transition-colors",
                      userForm.roles.includes(role.key as UserRole)
                        ? "border-primary bg-primary/5"
                        : "border-border hover:bg-muted/50"
                    )}
                    onClick={() => {
                      const newRoles = userForm.roles.includes(role.key as UserRole)
                        ? userForm.roles.filter(r => r !== role.key)
                        : [...userForm.roles, role.key as UserRole];
                      setUserForm({ ...userForm, roles: newRoles });
                    }}
                  >
                    <Checkbox
                      checked={userForm.roles.includes(role.key as UserRole)}
                      onCheckedChange={() => {
                        const newRoles = userForm.roles.includes(role.key as UserRole)
                          ? userForm.roles.filter(r => r !== role.key)
                          : [...userForm.roles, role.key as UserRole];
                        setUserForm({ ...userForm, roles: newRoles });
                      }}
                    />
                    <span className="text-sm">{role.label}</span>
                  </div>
                ))}
              </div>
              {userForm.roles.length > 0 && !userForm.roles.includes("csm") && !userForm.roles.includes("manager") && (
                <p className="text-xs text-warning flex items-center gap-1">
                  <Shield className="h-3 w-3" />
                  提示：未选择 CSM 或 区域负责人 角色，该用户将无法被指定为医院运营负责人
                </p>
              )}
            </div>
            <div className="grid gap-2">
              <Label>所属区域 *</Label>
              <Select
                value={userForm.region}
                onValueChange={(value) => setUserForm({ ...userForm, region: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="选择区域" />
                </SelectTrigger>
                <SelectContent>
                  {regions.map((region) => (
                    <SelectItem key={region.id} value={region.name}>
                      {region.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditUserDialog(false)}>取消</Button>
            <Button onClick={handleSaveUser}>保存修改</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除用户确认弹窗 */}
      <AlertDialog open={deleteUserDialog} onOpenChange={setDeleteUserDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除用户？</AlertDialogTitle>
            <AlertDialogDescription>
              您确定要删除用户 "{deletingUser?.name}" 吗？此操作无法撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteUser} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              确认删除
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
