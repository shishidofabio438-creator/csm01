// 角色模块类型定义

// 数据库角色
export interface DbRole {
  id: string;
  name: string;
  description?: string;
}

// 角色定义（前端显示用）
export interface RoleDefinition {
  key: string;
  name: string;
  description?: string;
  class: string;
}

// 角色表单数据
export interface RoleForm {
  name: string;
  description: string;
}

// 角色权限
export interface RolePermission {
  roleId: string;
  menuUrl: string;
}
