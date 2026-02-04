// 角色权限管理工具
// 角色数据完全从数据库获取，此文件仅管理角色的菜单权限配置

export interface RoleDefinition {
  key: string;
  name: string;
  label: string;  // 显示名称（如：管理员、CSM）
  description?: string;
  class: string;
}

export interface RolePermissions {
  [roleKey: string]: string[]; // 角色name -> 菜单URL数组
}

// 角色样式映射（用于UI显示）
export const ROLE_STYLE_MAP: Record<string, string> = {
  admin: 'bg-destructive/10 text-destructive border-destructive/30',
  manager: 'bg-primary/10 text-primary border-primary/30',
  csm: 'bg-success/10 text-success border-success/30',
  faq_reviewer: 'bg-warning/10 text-warning border-warning/30',
};

// 角色显示名称映射
export const ROLE_LABEL_MAP: Record<string, string> = {
  admin: '管理员',
  manager: '区域负责人',
  csm: 'CSM',
  faq_reviewer: 'FAQ审核员',
};

// 默认角色样式
export const DEFAULT_ROLE_STYLE = 'bg-blue/10 text-blue border-blue/30';

// 系统预设角色的默认权限（首次使用时的初始值）
export const DEFAULT_ROLE_PERMISSIONS: RolePermissions = {
  admin: ["/", "/operation-dashboard", "/projects", "/product-modules", "/data-entry", "/time-statistics", "/faq", "/data-maintenance"],
  manager: ["/", "/operation-dashboard", "/projects", "/product-modules", "/data-entry", "/time-statistics", "/faq"],
  csm: ["/", "/projects", "/product-modules", "/data-entry", "/time-statistics", "/faq"],
  faq_reviewer: ["/faq"],
};

// LocalStorage 键名
const STORAGE_KEY_ROLE_PERMISSIONS = 'role_permissions';

/**
 * 获取角色的显示名称
 */
export function getRoleLabel(roleName: string): string {
  return ROLE_LABEL_MAP[roleName] || roleName;
}

/**
 * 获取角色的样式类
 */
export function getRoleStyle(roleName: string): string {
  return ROLE_STYLE_MAP[roleName] || DEFAULT_ROLE_STYLE;
}

/**
 * 获取所有角色权限配置
 */
export function getAllRolePermissions(): RolePermissions {
  try {
    const stored = localStorage.getItem(STORAGE_KEY_ROLE_PERMISSIONS);
    const storedPermissions = stored ? JSON.parse(stored) : {};

    // 合并默认权限和存储的权限（存储的优先）
    return {
      ...DEFAULT_ROLE_PERMISSIONS,
      ...storedPermissions,
    };
  } catch (error) {
    return { ...DEFAULT_ROLE_PERMISSIONS };
  }
}

/**
 * 保存所有角色权限配置
 */
export function saveAllRolePermissions(permissions: RolePermissions): void {
  try {
    // 保存所有角色的权限配置
    localStorage.setItem(STORAGE_KEY_ROLE_PERMISSIONS, JSON.stringify(permissions));
  } catch (error) {
  }
}

/**
 * 获取指定角色的权限
 */
export function getRolePermissions(roleName: string): string[] {
  const allPermissions = getAllRolePermissions();
  // 如果角色没有配置权限，返回基础权限
  return allPermissions[roleName] || ["/", "/projects", "/data-entry", "/faq"];
}

/**
 * 更新指定角色的权限
 */
export function updateRolePermissions(roleName: string, permissions: string[]): void {
  const allPermissions = getAllRolePermissions();
  allPermissions[roleName] = permissions;
  saveAllRolePermissions(allPermissions);
}

/**
 * 删除角色的权限配置
 */
export function deleteRolePermissions(roleName: string): void {
  const allPermissions = getAllRolePermissions();
  delete allPermissions[roleName];
  saveAllRolePermissions(allPermissions);
}

/**
 * 将数据库角色转换为前端显示格式
 */
export function convertDbRoleToDisplay(dbRole: { id: string; name: string; description?: string }): RoleDefinition {
  return {
    key: dbRole.name,
    name: dbRole.name,
    label: getRoleLabel(dbRole.name),
    description: dbRole.description || '',
    class: getRoleStyle(dbRole.name),
  };
}

/**
 * 重置所有权限配置（用于调试）
 */
export function resetAllPermissions(): void {
  localStorage.removeItem(STORAGE_KEY_ROLE_PERMISSIONS);
}
