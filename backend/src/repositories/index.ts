// Repositories 导出
export { BaseRepository, type QueryFilters, type PaginatedResult } from './BaseRepository';
export { HospitalRepository, hospitalRepository, type HospitalFilters } from './HospitalRepository';
export { ModuleRepository, moduleRepository, type ModuleFilters } from './ModuleRepository';
export { UserRepository, userRepository, type DbUser, type UserWithRoles, type UserFilters } from './UserRepository';
export { RoleRepository, roleRepository, type DbRole } from './RoleRepository';
export { RolePermissionRepository, rolePermissionRepository, type RolePermission } from './RolePermissionRepository';
export { RoleSecondaryPermissionRepository, roleSecondaryPermissionRepository } from './RoleSecondaryPermissionRepository';
