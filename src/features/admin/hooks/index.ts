// Admin模块 Hooks 导出
// 注意: useHospitals 已统一使用 @/hooks/useDataService
export { useModules, type UseModulesReturn, type CreateModuleData, type UpdateModuleData } from './useModules';
export { useRoles, type UseRolesReturn, type CreateRoleData, SYSTEM_ROLE_NAMES } from './useRoles';
export { useUsers, type UseUsersReturn, type CreateUserData, type UpdateUserData } from './useUsers';
