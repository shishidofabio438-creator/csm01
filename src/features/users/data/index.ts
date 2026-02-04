// 用户模块模拟数据
import type { User } from '../types';

// 模拟用户列表
export const mockUsers: User[] = [
  { id: "u1", name: "李华", username: "lihua", password: "123456", roles: ["csm"], region: "上海地区", createdAt: "2024-01-01" },
  { id: "u2", name: "陈强", username: "chenqiang", password: "123456", roles: ["manager"], region: "上海地区", createdAt: "2024-01-01" },
  { id: "u3", name: "王敏", username: "wangmin", password: "123456", roles: ["csm"], region: "南区", createdAt: "2024-01-02" },
  { id: "u4", name: "张伟", username: "zhangwei", password: "123456", roles: ["csm"], region: "南区", createdAt: "2024-01-02" },
  { id: "u5", name: "刘芳", username: "liufang", password: "123456", roles: ["csm"], region: "南区", createdAt: "2024-01-03" },
  { id: "u6", name: "赵明", username: "zhaoming", password: "123456", roles: ["faq_reviewer"], region: "杭州地区", createdAt: "2024-01-05" },
  { id: "u7", name: "管理员", username: "admin", password: "123456", roles: ["admin"], createdAt: "2024-01-01" },
];

// 模拟当前登录用户
export const currentUser: User = mockUsers[1]; // 陈强 - 区域负责人
