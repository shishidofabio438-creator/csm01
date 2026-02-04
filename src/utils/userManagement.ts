// 用户数据管理工具
// 用于持久化存储和管理用户数据

import { nameToUsername } from '@/data/masterData';

// 本地User接口（兼容旧代码）
interface User {
  id: string;
  name: string;
  username: string;
  password?: string;
  roles: string[];
  region?: string;
  createdAt: string;
}

// LocalStorage 键名
const STORAGE_KEY_USERS = 'users';

/**
 * 获取所有用户（从localStorage）
 * @deprecated 请使用 apiClient.getUsers() 从数据库获取用户
 */
export function getAllUsers(): User[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY_USERS);
    if (stored) {
      return JSON.parse(stored);
    }
    return [];
  } catch (error) {
    return [];
  }
}

/**
 * 保存所有用户到 localStorage
 */
export function saveAllUsers(users: User[]): void {
  try {
    // 只保存非 mock 用户（id 不以 mock- 开头的用户）
    const customUsers = users.filter(u => !u.id.startsWith('mock-'));
    localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(customUsers));
  } catch (error) {
  }
}

/**
 * 添加用户
 */
export function addUser(user: User): void {
  const users = getAllUsers();

  // 检查用户名是否已存在
  const existingUser = users.find(u => u.username === user.username);
  if (existingUser) {
    throw new Error(`用户名 "${user.username}" 已存在`);
  }

  users.push(user);
  saveAllUsers(users);
}

/**
 * 更新用户
 */
export function updateUser(userId: string, updates: Partial<User>): void {
  const users = getAllUsers();
  const index = users.findIndex(u => u.id === userId);

  if (index === -1) {
    throw new Error('用户不存在');
  }

  users[index] = { ...users[index], ...updates };
  saveAllUsers(users);
}

/**
 * 删除用户
 */
export function deleteUser(userId: string): void {
  const users = getAllUsers();
  const filtered = users.filter(u => u.id !== userId);

  if (filtered.length === users.length) {
    throw new Error('用户不存在');
  }

  saveAllUsers(filtered);
}

/**
 * 根据用户名查找用户
 */
export function getUserByUsername(username: string): User | undefined {
  const users = getAllUsers();
  return users.find(u => u.username === username);
}

/**
 * 根据 ID 查找用户
 */
export function getUserById(userId: string): User | undefined {
  const users = getAllUsers();
  return users.find(u => u.id === userId);
}

/**
 * 检查用户名是否已存在
 */
export function isUsernameExists(username: string, excludeId?: string): boolean {
  const users = getAllUsers();
  return users.some(u => u.username === username && u.id !== excludeId);
}

/**
 * 重置密码为默认密码 123456
 */
export function resetUserPassword(userId: string): void {
  updateUser(userId, { password: '123456' });
}

/**
 * 生成用户登录账号（姓名全拼）
 */
export function generateUsername(name: string): string {
  return nameToUsername(name);
}

/**
 * 创建新用户对象
 */
export function createNewUser(data: {
  name: string;
  roles: string[];
  region?: string;
}): User {
  const username = generateUsername(data.name);

  return {
    id: `u${Date.now()}`,
    name: data.name,
    username: username,
    password: '123456',
    roles: data.roles as any,
    region: data.region || undefined,
    createdAt: new Date().toISOString().split('T')[0],
  };
}

/**
 * 重置所有用户数据（用于调试）
 */
export function resetAllUsers(): void {
  localStorage.removeItem(STORAGE_KEY_USERS);
}

/**
 * 导出用户数据为 JSON（用于后端同步）
 */
export function exportUsersForBackend(): string {
  const users = getAllUsers();
  const userData = users.map(user => ({
    username: user.username,
    password: user.password || '123456',
    name: user.name,
    roles: user.roles,
    region: user.region,
  }));
  return JSON.stringify(userData, null, 2);
}
