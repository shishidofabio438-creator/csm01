// Admin模块 API 服务
// 封装管理功能相关的API调用

import { apiClient } from '@/services/api';

// 医院相关API
export const hospitalApi = {
  getAll: async (params?: {
    region?: string;
    province?: string;
    health_level?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }) => {
    return apiClient.getHospitals(params);
  },

  getById: async (id: string) => {
    return apiClient.getHospitalById(id);
  },

  create: async (data: {
    name: string;
    province: string;
    region: string;
  }) => {
    return apiClient.createHospital(data);
  },

  update: async (id: string, data: {
    name?: string;
    province?: string;
    region?: string;
  }) => {
    return apiClient.updateHospital(id, data);
  },

  delete: async (id: string) => {
    return apiClient.deleteHospital(id);
  },

  getStats: async () => {
    return apiClient.getHospitalStats();
  },
};

// 模块（医院-模块关联）相关API
export const moduleApi = {
  getByHospital: async (hospitalId: string, params?: any) => {
    return apiClient.getModulesByHospital(hospitalId, params);
  },

  create: async (data: {
    name: string;
    description?: string;
    hospitalId?: string;
  }) => {
    return apiClient.createModule(data);
  },

  update: async (id: string, data: {
    name?: string;
    description?: string;
    hospitalId?: string;
  }) => {
    return apiClient.updateModule(id, data);
  },

  delete: async (id: string) => {
    return apiClient.deleteModule(id);
  },
};

// 模块定义（数据维护-模块管理）相关API
export const moduleDefinitionApi = {
  getAll: async () => {
    return apiClient.getModuleDefinitions();
  },

  create: async (data: { name: string; description?: string }) => {
    return apiClient.createModuleDefinition(data);
  },

  update: async (id: string, data: { name?: string; description?: string }) => {
    return apiClient.updateModuleDefinition(id, data);
  },

  delete: async (id: string) => {
    return apiClient.deleteModuleDefinition(id);
  },

  getHospitals: async (id: string) => {
    return apiClient.getModuleHospitals(id);
  },
};

// 运营状态相关API
export const operationStatusApi = {
  getAll: async () => {
    return apiClient.getOperationStatuses();
  },

  create: async (data: { label: string; color: string; colorKey: string }) => {
    return apiClient.createOperationStatus(data);
  },

  update: async (id: string, data: { label?: string; color?: string; colorKey?: string }) => {
    return apiClient.updateOperationStatus(id, data);
  },

  delete: async (id: string) => {
    return apiClient.deleteOperationStatus(id);
  },
};

// 角色相关API
export const roleApi = {
  getAll: async () => {
    return apiClient.getRoles();
  },

  getById: async (id: string) => {
    return apiClient.getRoleById(id);
  },

  create: async (data: { name: string; description?: string }) => {
    return apiClient.createRole(data);
  },

  update: async (id: string, data: { name?: string; description?: string }) => {
    return apiClient.updateRole(id, data);
  },

  delete: async (id: string) => {
    return apiClient.deleteRole(id);
  },

  getAllPermissions: async () => {
    return apiClient.getAllRolePermissions();
  },

  togglePermission: async (roleId: string, menuUrl: string) => {
    return apiClient.toggleRolePermission(roleId, menuUrl);
  },
};

// 用户相关API
export const userApi = {
  getAll: async () => {
    return apiClient.getUsers();
  },

  getById: async (id: string) => {
    return apiClient.getUserById(id);
  },

  create: async (data: {
    name: string;
    username: string;
    email?: string;
    password: string;
    region?: string;
    roleIds?: string[];
  }) => {
    return apiClient.createUser(data);
  },

  update: async (id: string, data: {
    name?: string;
    email?: string;
    region?: string;
  }) => {
    return apiClient.updateUser(id, data);
  },

  delete: async (id: string) => {
    return apiClient.deleteUser(id);
  },

  assignRoles: async (userId: string, roleIds: string[]) => {
    return apiClient.assignRolesToUser(userId, roleIds);
  },
};

// 导出所有API
export const adminApi = {
  hospital: hospitalApi,
  module: moduleApi,
  moduleDefinition: moduleDefinitionApi,
  operationStatus: operationStatusApi,
  role: roleApi,
  user: userApi,
};

export default adminApi;
