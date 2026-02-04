// 用户模块类型定义
// 与后端API返回格式保持一致（camelCase）

// 用户角色类型
export type UserRole = "admin" | "manager" | "csm" | "faq_reviewer";

// 角色信息（从后端返回）
export interface Role {
  id: string;
  name: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
}

// 用户数据（与后端API返回格式一致）
export interface User {
  id: string;
  name: string;
  username: string;
  email?: string;
  region?: string;
  avatarUrl?: string;
  roles: Role[];
  createdAt: string;
  updatedAt?: string;
}

// 用户表单数据
export interface UserForm {
  name: string;
  roles: string[];
  region: string;
}

// 创建用户数据（发送给后端）
export interface CreateUserData {
  name: string;
  username: string;
  email?: string;
  password: string;
  region?: string;
  roleIds?: string[];
}

// 更新用户数据（发送给后端）
export interface UpdateUserData {
  name?: string;
  email?: string;
  region?: string;
}

// 角色标签配置
export const roleLabels: Record<string, { label: string; class: string }> = {
  admin: { label: "管理员", class: "bg-destructive/10 text-destructive border-destructive/30" },
  manager: { label: "区域负责人", class: "bg-primary/10 text-primary border-primary/30" },
  csm: { label: "CSM", class: "bg-success/10 text-success border-success/30" },
  faq_reviewer: { label: "FAQ审核员", class: "bg-warning/10 text-warning border-warning/30" },
};

// 获取用户的角色名称列表
export function getUserRoleNames(user: User): string[] {
  return user.roles.map(r => r.name);
}

// 检查用户是否有指定角色
export function hasRole(user: User, roleName: string): boolean {
  return user.roles.some(r => r.name === roleName);
}

// 检查用户是否是管理员
export function isAdmin(user: User): boolean {
  return hasRole(user, 'admin');
}
