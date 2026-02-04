// 数据服务层统一导出
// 提供统一的数据获取接口，支持从API获取真实数据

// 医院服务
export {
  getHospitalsWithModules,
  getHospitalById,
  createHospital,
  updateHospital,
  deleteHospital,
  clearHospitalsCache,
} from './hospitalService';

// 模块服务
export {
  getModuleDefinitions,
  getModuleNames,
  getModulesByHospital,
  createModule,
  updateModule,
  deleteModule,
  clearModuleCache,
} from './moduleService';

// Bug服务
export {
  getBugs,
  getBugsByHospital,
  getBugsByModule,
  createBug,
  updateBug,
  updateBugStatus,
  assignBug,
  bugPriorityConfig,
  bugStatusConfig,
} from './bugService';

// FAQ服务
export {
  getFAQs,
  getPublishedFAQs,
  createFAQ,
  updateFAQ,
  publishFAQ,
  faqStatusConfig,
  faqCategories,
} from './faqService';

// 运营日志服务
export {
  getOperationLogs,
  getRecentLogs,
  createOperationLog,
} from './logService';

// 运营数据服务
export {
  getOperationalData,
  saveOperationalData,
  batchImportOperationalData,
  getTimeStatistics,
  saveTimeStatistics,
  batchImportTimeStatistics,
} from './operationalDataService';

// 用户服务
export {
  getCurrentUser,
  setCurrentUser,
  clearCurrentUser,
  getUsers,
  getUserById,
  getRoles,
  createUser,
  updateUser,
  deleteUser,
  assignRoles,
  hasRole,
  isAdmin,
  isManager,
  canReview,
  clearUserCache,
} from './userService';

// 区域服务
export {
  getRegions,
  getRegionNames,
  getProvinces,
  getProvinceToRegionMap,
  getRegionByProvince,
  createRegion,
  updateRegion,
  deleteRegion,
  createProvince,
  updateProvince,
  deleteProvince,
  clearRegionCache,
} from './regionService';

// 仪表板服务
export {
  getDashboardStats,
  getOperationalDataTrends,
  getModuleTrends,
  getBugStats,
  getRecentActivity,
} from './dashboardService';
