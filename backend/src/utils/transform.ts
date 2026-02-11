/**
 * 数据转换工具函数
 * 用于在后端API和数据库之间转换数据格式
 */

/**
 * 将 snake_case 对象转换为 camelCase
 */
export function snakeToCamel(obj: Record<string, any>): Record<string, any> {
  if (obj === null || typeof obj !== 'object') {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map(item => snakeToCamel(item));
  }

  const result: Record<string, any> = {};
  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      const camelKey = key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
      const value = obj[key];

      // 递归处理嵌套对象
      if (value !== null && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
        result[camelKey] = snakeToCamel(value);
      } else if (Array.isArray(value)) {
        result[camelKey] = value.map(item =>
          item !== null && typeof item === 'object' ? snakeToCamel(item) : item
        );
      } else {
        result[camelKey] = value;
      }
    }
  }
  return result;
}

/**
 * 将 camelCase 对象转换为 snake_case
 */
export function camelToSnake(obj: Record<string, any>): Record<string, any> {
  if (obj === null || typeof obj !== 'object') {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map(item => camelToSnake(item));
  }

  const result: Record<string, any> = {};
  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      const snakeKey = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
      const value = obj[key];

      // 递归处理嵌套对象
      if (value !== null && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
        result[snakeKey] = camelToSnake(value);
      } else if (Array.isArray(value)) {
        result[snakeKey] = value.map(item =>
          item !== null && typeof item === 'object' ? camelToSnake(item) : item
        );
      } else {
        result[snakeKey] = value;
      }
    }
  }
  return result;
}

/**
 * 转换用户对象为API响应格式
 */
export function transformUserForApi(user: any): any {
  if (!user) return null;

  return {
    id: user.id,
    name: user.name,
    username: user.username,
    email: user.email,
    region: user.region,
    avatarUrl: user.avatar_url,
    roles: user.roles ? user.roles.map((r: any) => ({
      id: r.id,
      name: r.name,
      description: r.description,
    })) : [],
    createdAt: user.created_at,
    updatedAt: user.updated_at,
  };
}

/**
 * 转换医院对象为API响应格式
 */
export function transformHospitalForApi(hospital: any): any {
  if (!hospital) return null;

  return {
    id: hospital.id,
    name: hospital.name || hospital.hospitalName,
    province: hospital.province,
    region: hospital.region,
    manager: {
      id: hospital.manager_id,
      name: hospital.manager_name || '未分配',
    },
    healthLevel: hospital.health_level,
    healthScore: hospital.health_score,
    launchDate: hospital.launch_date,
    createdAt: hospital.created_at,
    updatedAt: hospital.updated_at,
  };
}

/**
 * 转换带模块的医院对象为API响应格式
 */
export function transformHospitalWithModulesForApi(hospital: any): any {
  if (!hospital) return null;

  // 格式化日期
  let formattedLaunchDate = null;
  if (hospital.launch_date || hospital.launchDate) {
    const date = new Date(hospital.launch_date || hospital.launchDate);
    if (!isNaN(date.getTime())) {
      formattedLaunchDate = date.toISOString().split('T')[0];
    }
  }

  return {
    id: hospital.id,
    name: hospital.hospitalName || hospital.name,
    province: hospital.province,
    region: hospital.region,
    manager: hospital.manager ? {
      id: hospital.manager.id || hospital.manager_id,
      name: hospital.manager.name || hospital.manager_name || '未分配',
    } : {
      id: hospital.manager_id,
      name: hospital.manager_name || '未分配',
    },
    healthLevel: hospital.healthLevel || hospital.health_level,
    healthScore: hospital.healthScore || hospital.health_score,
    operationStatus: hospital.operationStatus || hospital.aggregatedStatus,
    launchDate: formattedLaunchDate,
    modules: hospital.modules ? hospital.modules.map((m: any) => ({
      id: m.id,
      hospitalId: m.hospital_id,
      name: m.name,
      status: m.status,
      rejectReason: m.reject_reason,
      startDate: m.start_date,
      acceptanceStatus: m.acceptance_status,
      createdAt: m.created_at,
      updatedAt: m.updated_at,
    })) : [],
    aggregatedStatus: hospital.aggregatedStatus || hospital.operationStatus,
    createdAt: hospital.created_at,
    updatedAt: hospital.updated_at,
  };
}

/**
 * 转换模块对象为API响应格式
 */
export function transformModuleForApi(module: any): any {
  if (!module) return null;

  return {
    id: module.id,
    hospitalId: module.hospital_id,
    name: module.name,
    status: module.status,
    rejectReason: module.reject_reason,
    startDate: module.start_date,
    acceptanceStatus: module.acceptance_status,
    createdAt: module.created_at,
    updatedAt: module.updated_at,
  };
}

/**
 * 转换角色对象为API响应格式
 */
export function transformRoleForApi(role: any): any {
  if (!role) return null;

  return {
    id: role.id,
    name: role.name,
    description: role.description,
    createdAt: role.created_at,
    updatedAt: role.updated_at,
  };
}

/**
 * 转换运营状态对象为API响应格式
 */
export function transformOperationStatusForApi(status: any): any {
  if (!status) return null;

  return {
    id: status.id,
    value: status.value,
    label: status.label,
    color: status.color,
    colorKey: status.color_key,
    isSystem: status.is_system,
    sortOrder: status.sort_order,
    createdAt: status.created_at,
    updatedAt: status.updated_at,
  };
}

/**
 * 转换区域对象为API响应格式
 */
export function transformRegionForApi(region: any): any {
  if (!region) return null;

  return {
    id: region.id,
    name: region.name,
    description: region.description,
    sortOrder: region.sort_order,
    isActive: region.is_active,
    createdAt: region.created_at,
    updatedAt: region.updated_at,
  };
}

/**
 * 转换省份对象为API响应格式
 */
export function transformProvinceForApi(province: any): any {
  if (!province) return null;

  return {
    id: province.id,
    name: province.name,
    pinyin: province.pinyin,
    type: province.type,
    regionId: province.region_id,
    sortOrder: province.sort_order,
    isActive: province.is_active,
    createdAt: province.created_at,
    updatedAt: province.updated_at,
  };
}
