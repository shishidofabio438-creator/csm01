// 医院模块统一导出
// src/features/hospitals/index.ts

// 类型导出
export * from './types';

// 工具函数导出
export * from './utils';

// 数据导出
export * from './data';

// API服务导出
export { hospitalApi } from './services';

// Hooks导出
// 注意: useHospitals 已统一使用 @/hooks/useDataService
// export { useHospitals } from './hooks';
// export type { UseHospitalsReturn } from './hooks';

// 页面组件导出
export { HospitalManagement } from './pages';

// UI组件导出
export { AddHospitalDialog } from './components';
