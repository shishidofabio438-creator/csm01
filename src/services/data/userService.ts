// 用户数据服务层
import { apiClient } from '@/services/api';
import type { User, Role } from '@/types/models';

// 用户缓存
let usersCache: User[] | null = null;
let rolesCache: Role[] | null = null;
let currentUserCache: User | null = null;
let cacheTimestamp: number = 0;
const CACHE_DURATION = 5 * 60 * 1000; // 5分钟缓存

// 清除缓存
export function clearUserCache() {
  usersCache = null;
  rolesCache = null;
  cacheTimestamp = 0;
}

// 获取当前登录用户
export async function getCurrentUser(): Promise<User | null> {
  if (currentUserCache) {
    return currentUserCache;
  }

  try {
    const user = await apiClient.getCurrentUser();
    currentUserCache = normalizeUser(user);
    return currentUserCache;
  } catch (error) {
    console.error('Failed to get current user:', error);
    return null;
  }
}

// 设置当前用户缓存（登录后调用）
export function setCurrentUser(user: User | null) {
  currentUserCache = user;
}

// 清除当前用户缓存（登出后调用）
export function clearCurrentUser() {
  currentUserCache = null;
}

// 获取所有用户
export async function getUsers(useCache = true): Promise<User[]> {
  if (useCache && usersCache && Date.now() - cacheTimestamp < CACHE_DURATION) {
    return usersCache;
  }

  try {
    const users = await apiClient.getUsers();
    usersCache = users.map(normalizeUser);
    cacheTimestamp = Date.now();
    return usersCache;
  } catch (error) {
    console.error('Failed to fetch users:', error);
    throw error;
  }
}

// 获取单个用户
export async function getUserById(id: string): Promise<User | null> {
  // 先检查缓存
  if (usersCache) {
    const cached = usersCache.find(u => u.id === id);
    if (cached) return cached;
  }

  try {
    const user = await apiClient.getUserById(id);
    return normalizeUser(user);
  } catch (error) {
    console.error('Failed to fetch user:', error);
    return null;
  }
}

// 获取所有角色
export async function getRoles(useCache = true): Promise<Role[]> {
  if (useCache && rolesCache) {
    return rolesCache;
  }

  try {
    const roles = await apiClient.getRoles();
    rolesCache = roles.map(normalizeRole);
    return rolesCache;
  } catch (error) {
    console.error('Failed to fetch roles:', error);
    throw error;
  }
}

// 创建用户
export async function createUser(data: {
  name: string;
  username: string;
  email?: string;
  password: string;
  region?: string;
  roleIds?: string[];
}): Promise<User> {
  const result = await apiClient.createUser(data);
  clearUserCache();
  return normalizeUser(result);
}

// 更新用户
export async function updateUser(
  id: string,
  data: Partial<User>
): Promise<User> {
  const result = await apiClient.updateUser(id, data);
  clearUserCache();
  return normalizeUser(result);
}

// 删除用户
export async function deleteUser(id: string): Promise<void> {
  await apiClient.deleteUser(id);
  clearUserCache();
}

// 分配角色
export async function assignRoles(userId: string, roleIds: string[]): Promise<User> {
  const result = await apiClient.assignRolesToUser(userId, roleIds);
  clearUserCache();
  return normalizeUser(result);
}

// 标准化用户数据
function normalizeUser(data: any): User {
  return {
    id: data.id,
    username: data.username,
    name: data.name,
    email: data.email,
    region: data.region,
    avatar_url: data.avatar_url || data.avatarUrl,
    roles: (data.roles || []).map(normalizeRole),
    created_at: data.created_at || data.createdAt,
    updated_at: data.updated_at || data.updatedAt,
  };
}

// 标准化角色数据
function normalizeRole(data: any): Role {
  return {
    id: data.id,
    name: data.name,
    description: data.description,
    created_at: data.created_at || data.createdAt,
    updated_at: data.updated_at || data.updatedAt,
  };
}

// 检查用户是否有指定角色
export function hasRole(user: User | null, roleName: string): boolean {
  if (!user) return false;
  return user.roles.some(r => r.name === roleName);
}

// 检查用户是否是管理员
export function isAdmin(user: User | null): boolean {
  return hasRole(user, 'admin');
}

// 检查用户是否是区域负责人
export function isManager(user: User | null): boolean {
  return hasRole(user, 'manager');
}

// 检查用户是否可以审核
export function canReview(user: User | null): boolean {
  return isAdmin(user) || isManager(user) || hasRole(user, 'faq_reviewer');
}
