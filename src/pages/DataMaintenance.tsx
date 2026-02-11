import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Building2, Users, Layers, Activity, Settings, MapPin, Database } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useSecondaryPermissions } from "@/hooks/useSecondaryPermissions";
import { apiClient } from "@/services/api";
import { toast } from "sonner";
import {
  convertDbRoleToDisplay,
  type RoleDefinition,
} from "@/utils/rolePermissions";
import { getAllUsers } from "@/utils/userManagement";

// 导入子模块
import { HospitalManagement } from "@/features/hospitals";
import ModuleManagement from "@/features/admin/pages/ModuleManagement";
import UserManagement from "@/features/admin/pages/UserManagement";
import RoleSettings from "@/features/admin/pages/RoleSettings";
import OperationStatus from "@/features/admin/pages/OperationStatus";
import RegionProvinceManagement from "@/features/admin/pages/RegionProvinceManagement";
import ModuleFieldManagement from "@/features/admin/pages/ModuleFieldManagement";
import type { DbRole, User } from "@/features/admin/types";

export default function DataMaintenance() {
  // 获取当前用户权限
  const { user } = useAuth();
  const isAdmin = user?.roles?.some((r: any) => r.name === 'admin');

  // 使用二级权限Hook
  const { hasPermission, getDefaultPage } = useSecondaryPermissions('data-maintenance');

  // 定义所有标签页
  const allTabs = ['hospitals', 'modules', 'fields', 'status', 'users', 'roles', 'regions'];

  // 获取默认标签页
  const defaultTab = getDefaultPage(allTabs) || 'hospitals';

  // 共享状态
  const [allRoles, setAllRoles] = useState<RoleDefinition[]>([]);
  const [dbRoles, setDbRoles] = useState<DbRole[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  // 初始化数据 - 完全从数据库加载角色
  useEffect(() => {
    const initializeData = async () => {
      setLoading(true);

      // 从数据库加载角色列表（角色数据以数据库为准）
      try {
        const rolesFromDb = await apiClient.getRoles();
        if (rolesFromDb && rolesFromDb.length > 0) {
          setDbRoles(rolesFromDb);

          // 将数据库角色转换为前端显示格式
          const rolesForDisplay = rolesFromDb.map((r: any) => convertDbRoleToDisplay(r));
          setAllRoles(rolesForDisplay);
        } else {
          toast.warning('数据库中没有角色数据，请先运行数据库迁移');
        }
      } catch (error) {
        toast.error('无法加载角色列表，请检查后端服务');
      }

      // 从数据库加载用户列表
      try {
        const usersFromDb = await apiClient.getUsers();
        if (usersFromDb && usersFromDb.length > 0) {
          const normalizedUsers = usersFromDb.map((user: any) => ({
            ...user,
            roles: user.roles.map((r: any) => r.name || r),
            createdAt: user.created_at ? new Date(user.created_at).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          }));
          setUsers(normalizedUsers as User[]);
        } else {
          setUsers([]);
        }
      } catch (error) {
        setUsers([]);
      }

      setLoading(false);
    };

    initializeData();
  }, []);

  // 刷新用户列表
  const refreshUsers = async () => {
    try {
      const usersFromDb = await apiClient.getUsers();
      if (usersFromDb && usersFromDb.length > 0) {
        const normalizedUsers = usersFromDb.map((user: any) => ({
          ...user,
          roles: user.roles.map((r: any) => r.name || r),
          createdAt: user.created_at ? new Date(user.created_at).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        }));
        setUsers(normalizedUsers as User[]);
      } else {
        setUsers([]);
      }
    } catch (error) {
      console.error('Failed to refresh users:', error);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 pt-12 lg:pt-0">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold">数据维护</h1>
          <p className="text-muted-foreground text-sm mt-1">维护医院、模块、运营状态和人员信息</p>
        </div>

        <Tabs defaultValue={defaultTab} className="space-y-4">
          <TabsList className="h-auto p-1 grid grid-cols-4 lg:grid-cols-7 gap-1 w-full">
            {hasPermission('hospitals') && (
              <TabsTrigger value="hospitals" className="gap-1.5 text-sm px-3 py-2">
                <Building2 className="h-4 w-4" />
                <span className="hidden sm:inline">医院管理</span>
                <span className="sm:hidden">医院</span>
              </TabsTrigger>
            )}
            {hasPermission('modules') && (
              <TabsTrigger value="modules" className="gap-1.5 text-sm px-3 py-2">
                <Layers className="h-4 w-4" />
                <span className="hidden sm:inline">模块管理</span>
                <span className="sm:hidden">模块</span>
              </TabsTrigger>
            )}
            {hasPermission('fields') && (
              <TabsTrigger value="fields" className="gap-1.5 text-sm px-3 py-2">
                <Database className="h-4 w-4" />
                <span className="hidden sm:inline">字段配置</span>
                <span className="sm:hidden">字段</span>
              </TabsTrigger>
            )}
            {hasPermission('status') && (
              <TabsTrigger value="status" className="gap-1.5 text-sm px-3 py-2">
                <Activity className="h-4 w-4" />
                <span className="hidden sm:inline">运营状态</span>
                <span className="sm:hidden">状态</span>
              </TabsTrigger>
            )}
            {hasPermission('users') && (
              <TabsTrigger value="users" className="gap-1.5 text-sm px-3 py-2">
                <Users className="h-4 w-4" />
                <span className="hidden sm:inline">人员权限</span>
                <span className="sm:hidden">人员</span>
              </TabsTrigger>
            )}
            {hasPermission('roles') && (
              <TabsTrigger value="roles" className="gap-1.5 text-sm px-3 py-2">
                <Settings className="h-4 w-4" />
                <span className="hidden sm:inline">角色设置</span>
                <span className="sm:hidden">角色</span>
              </TabsTrigger>
            )}
            {hasPermission('regions') && (
              <TabsTrigger value="regions" className="gap-1.5 text-sm px-3 py-2">
                <MapPin className="h-4 w-4" />
                <span className="hidden sm:inline">区域省份</span>
                <span className="sm:hidden">区域</span>
              </TabsTrigger>
            )}
          </TabsList>

          {/* 医院管理 */}
          {hasPermission('hospitals') && (
            <TabsContent value="hospitals">
              <HospitalManagement
                isAdmin={isAdmin || false}
                users={users}
              />
            </TabsContent>
          )}

          {/* 模块管理 */}
          {hasPermission('modules') && (
            <TabsContent value="modules">
              <ModuleManagement />
            </TabsContent>
          )}

          {/* 模块字段配置 */}
          {hasPermission('fields') && (
            <TabsContent value="fields">
              <ModuleFieldManagement />
            </TabsContent>
          )}

          {/* 运营状态维护 */}
          {hasPermission('status') && (
            <TabsContent value="status">
              <OperationStatus />
            </TabsContent>
          )}

          {/* 人员权限维护 */}
          {hasPermission('users') && (
            <TabsContent value="users">
              <UserManagement
                allRoles={allRoles}
                dbRoles={dbRoles}
                onUsersChange={refreshUsers}
              />
            </TabsContent>
          )}

          {/* 角色设置 */}
          {hasPermission('roles') && (
            <TabsContent value="roles">
              <RoleSettings
                allRoles={allRoles}
                setAllRoles={setAllRoles}
                dbRoles={dbRoles}
                setDbRoles={setDbRoles}
              />
            </TabsContent>
          )}

          {/* 区域省份管理 */}
          {hasPermission('regions') && (
            <TabsContent value="regions">
              <RegionProvinceManagement />
            </TabsContent>
          )}
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
