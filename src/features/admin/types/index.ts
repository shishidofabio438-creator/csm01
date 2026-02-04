// 管理模块类型定义

// 医院相关类型
export interface Hospital {
  id: string;
  code: string;
  name: string;
  locationType: "domestic" | "overseas";
  country?: string;
  province: string;
  region: string;
  manager?: string;
  operationStatus?: string;
  createdAt: string;
}

export interface HospitalForm {
  name: string;
  locationType: "domestic" | "overseas";
  country: string;
  province: string;
  region: string;
  manager: string;
}

export interface HospitalFormErrors {
  name: string;
  province: string;
  country: string;
  region: string;
}

// 模块相关类型
export interface ModuleDefinition {
  id: string;
  name: string;
  description?: string;
  linkedProjectCount: number;
  createdAt: string;
}

export interface ModuleForm {
  name: string;
  description: string;
}

// 用户相关类型
export type UserRole = "admin" | "manager" | "csm" | "faq_reviewer" | string;

export interface User {
  id: string;
  name: string;
  username: string;
  password?: string;
  roles: UserRole[];
  region?: string;
  createdAt: string;
}

export interface UserForm {
  name: string;
  roles: UserRole[];
  region: string;
}

// 角色相关类型
export interface RoleDefinition {
  key: string;
  name: string;
  label: string;  // 显示名称（如：管理员、CSM）
  description?: string;
  class: string;
}

export interface DbRole {
  id: string;
  name: string;
  description?: string;
}

export interface RoleForm {
  name: string;
  description: string;
}

// 运营状态相关类型
export interface OperationStatusOption {
  value: string;
  label: string;
  color: string;
  colorKey?: string;
  isSystem?: boolean;
}

export interface StatusForm {
  label: string;
  colorKey: string;
}

// 导航菜单类型
export interface NavigationMenu {
  url: string;
  label: string;
}
