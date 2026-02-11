# CSM系统完整性测试指南

## 测试概述

本测试指南用于验证CSM系统的完整功能,包括角色权限、二级权限、医院管理、模块配置、数据初始化、运营看板等核心功能。

**测试轮数**: 3轮
**模拟数据**: 10条医院数据
**测试账号**: testuser1, testuser2, testuser3 (密码: test123)

## 前置条件

### 1. 区域和省份数据准备

**重要**: 测试脚本会从数据库的 `regions` 和 `provinces` 表中读取真实数据,因此在运行测试前,必须先在系统中配置区域和省份数据。

#### 配置步骤:

1. 登录系统,进入"系统管理" -> "区域省份管理"
2. 添加至少3个区域,例如:
   - 华东区
   - 华南区
   - 华北区
3. 为每个区域添加对应的省份,例如:
   - 华东区: 上海市、江苏省、浙江省
   - 华南区: 广东省、广西壮族自治区、海南省
   - 华北区: 北京市、天津市、河北省

#### 验证区域数据:

```sql
-- 查看区域数据
SELECT * FROM regions WHERE is_active = 1 ORDER BY sort_order;

-- 查看省份数据
SELECT p.name as province, r.name as region
FROM provinces p
LEFT JOIN regions r ON p.region_id = r.id
WHERE p.is_active = 1
ORDER BY r.sort_order, p.sort_order;
```

如果没有区域数据,测试脚本会报错并提示先添加区域。

## 测试脚本说明

### 1. 综合功能测试

测试系统的核心业务功能。

```bash
cd backend
npm run test:comprehensive
```

### 2. 二级权限测试

测试角色的二级页面权限管理功能。

```bash
cd backend
npm run test:secondary-permissions
```

## 测试场景

### 综合功能测试场景

#### 测试1: 角色和权限管理
- 创建测试角色 `test_manager`
- 配置4个菜单权限: `/`, `/projects`, `/weekly-reports`, `/time-statistics`
- 创建3个测试用户,分配到不同区域(从数据库读取)
- 验证权限配置正确性

#### 测试2: 医院和模块配置
- **从数据库读取区域和省份数据**
- 创建10个测试医院,均匀分布到各个区域
- 每个医院的省份从对应区域的省份列表中选择
- 为每个医院配置2-3个模块
- 验证模块配置正确性

#### 测试3: 数据初始化
- 初始化医院基线数据(床位数、门诊量等)
- 初始化模块基线数据(日均挂号量等)
- 验证数据完整性

#### 测试4: 模块数据和运营看板
- 添加模块周数据(最近3周)
- 验证运营看板数据查询
- 验证数据结构完整性

#### 测试5: 运营状态和验收状态
- 获取状态配置
- 更新模块运营状态
- 验证院级状态计算

#### 测试6: 管理驾驶舱数据一致性
- 统计医院运营管理数据
- 统计管理驾驶舱数据
- 验证数据一致性

#### 测试7: 运营数据看板一致性
- 查询运营数据看板
- 验证与医院运营管理数据一致性

#### 测试8: 工时管理
- 添加工时记录
- 验证工时数据一致性
- 验证工时计算正确性

#### 测试9: 周报管理
- 创建周报
- 验证周报查询(项目详情页面和周报管理)
- 验证7天编辑期限制

### 二级权限测试场景

#### 测试1: 管理员登录
- 使用admin账号登录
- 获取访问令牌
- 验证登录成功

#### 测试2: 获取所有角色
- 获取系统中的所有角色
- 提取admin、manager、csm角色的ID
- 验证角色数据完整性

#### 测试3: 获取所有角色的二级权限
- 调用 `GET /roles/secondary-permissions` 接口
- 验证返回的权限数据结构
- 统计各角色的权限页面数

#### 测试4: 获取Admin角色的二级权限
- 调用 `GET /roles/:id/secondary-permissions` 接口
- 验证admin角色的权限配置:
  - 数据维护: hospitals, modules, fields, status, users, roles, regions
  - 运营看板: overview, hospitals, modules, trends
  - 项目详情: modules, timeentry, logs, weekly, bugs

#### 测试5: 获取Manager角色的二级权限
- 获取manager角色的二级权限
- 验证manager角色的权限配置:
  - 数据维护: hospitals
  - 运营看板: overview, hospitals, modules, trends
  - 项目详情: modules, timeentry, logs, weekly, bugs

#### 测试6: 获取CSM角色的二级权限
- 获取csm角色的二级权限
- 验证csm角色的权限配置:
  - 数据维护: 无
  - 运营看板: overview, hospitals
  - 项目详情: modules, logs, weekly, bugs

#### 测试7: 更新Manager的数据维护页面权限
- 调用 `PUT /roles/:id/secondary-permissions/:pageKey` 接口
- 更新manager的数据维护权限: hospitals, modules, users
- 验证权限更新成功
- 恢复原始权限

#### 测试8: 切换CSM的单个二级权限
- 调用 `POST /roles/:id/secondary-permissions/toggle` 接口
- 切换csm的project-detail页面的timeentry权限
- 验证权限切换成功
- 恢复原始权限

#### 测试9: 恢复Manager的原始权限
- 将manager的数据维护权限恢复为: hospitals
- 验证恢复成功

#### 测试10: 验证权限数据一致性
- 对比全量接口和单个角色接口返回的数据
- 验证数据一致性

## 测试数据说明

### 测试账号

| 用户名 | 密码 | 角色 | 区域 |
|--------|------|------|------|
| testuser1 | test123 | test_manager | 从数据库第1个区域 |
| testuser2 | test123 | test_manager | 从数据库第2个区域 |
| testuser3 | test123 | test_manager | 从数据库第3个区域 |

### 测试医院

- 共10个测试医院: `测试医院1` ~ `测试医院10`
- 区域分配: 根据数据库中的区域数据循环分配
- 省份分配: 从对应区域的省份列表中循环选择
- 健康等级: 循环分配 green, yellow, red

### 角色权限

test_manager 角色拥有以下权限:
- `/` - 管理驾驶舱
- `/projects` - 医院运营管理
- `/weekly-reports` - 周报管理
- `/time-statistics` - 工时统计

### 二级权限配置

系统默认的二级权限配置:

#### Admin角色
- **数据维护**: 医院管理、模块管理、字段配置、运营状态、人员权限、角色设置、区域省份
- **运营看板**: 总览、医院列表、模块统计、趋势分析
- **项目详情**: 模块明细、工时录入、运营日志、周报、Bug列表

#### Manager角色
- **数据维护**: 医院管理
- **运营看板**: 总览、医院列表、模块统计、趋势分析
- **项目详情**: 模块明细、工时录入、运营日志、周报、Bug列表

#### CSM角色
- **数据维护**: 无
- **运营看板**: 总览、医院列表
- **项目详情**: 模块明细、运营日志、周报、Bug列表

#### FAQ Reviewer角色
- **数据维护**: 无
- **运营看板**: 无
- **项目详情**: 无

## 数据验证

### 验证测试数据

```sql
-- 1. 验证测试用户
SELECT u.username, u.name, u.region, r.name as role_name
FROM users u
LEFT JOIN user_roles ur ON u.id = ur.user_id
LEFT JOIN roles r ON ur.role_id = r.id
WHERE u.username LIKE 'testuser%';

-- 2. 验证测试医院及其区域省份
SELECT h.name, h.region, h.province, h.health_level, u.name as manager
FROM hospitals h
LEFT JOIN users u ON h.manager_id = u.id
WHERE h.name LIKE '测试医院%'
ORDER BY h.name;

-- 3. 验证医院的区域是否在regions表中
SELECT h.name, h.region,
       CASE WHEN r.name IS NOT NULL THEN '✓' ELSE '✗' END as region_exists
FROM hospitals h
LEFT JOIN regions r ON h.region = r.name
WHERE h.name LIKE '测试医院%';

-- 4. 验证医院的省份是否在provinces表中
SELECT h.name, h.province,
       CASE WHEN p.name IS NOT NULL THEN '✓' ELSE '✗' END as province_exists
FROM hospitals h
LEFT JOIN provinces p ON h.province = p.name
WHERE h.name LIKE '测试医院%';

-- 5. 验证模块配置
SELECT h.name as hospital, m.module_name, m.status
FROM modules m
JOIN hospitals h ON m.hospital_id = h.id
WHERE h.name LIKE '测试医院%'
ORDER BY h.name, m.module_name;

-- 6. 验证基线数据
SELECT h.name, COUNT(hb.id) as baseline_count
FROM hospitals h
LEFT JOIN hospital_baseline_data hb ON h.id = hb.hospital_id
WHERE h.name LIKE '测试医院%'
GROUP BY h.id, h.name;

-- 7. 验证周数据
SELECT h.name, COUNT(md.id) as weekly_data_count
FROM hospitals h
LEFT JOIN module_data md ON h.id = md.hospital_id AND md.data_type = 'weekly'
WHERE h.name LIKE '测试医院%'
GROUP BY h.id, h.name;

-- 8. 验证周报
SELECT h.name, COUNT(wr.id) as report_count
FROM hospitals h
LEFT JOIN weekly_reports wr ON h.id = wr.hospital_id
WHERE h.name LIKE '测试医院%'
GROUP BY h.id, h.name;

-- 9. 验证二级权限配置
SELECT r.name as role_name, rsp.page_key, rsp.secondary_key
FROM role_secondary_permissions rsp
JOIN roles r ON rsp.role_id = r.id
WHERE r.name IN ('admin', 'manager', 'csm', 'faq_reviewer')
ORDER BY r.name, rsp.page_key, rsp.secondary_key;

-- 10. 统计各角色的二级权限数量
SELECT r.name as role_name,
       COUNT(DISTINCT rsp.page_key) as page_count,
       COUNT(rsp.id) as permission_count
FROM roles r
LEFT JOIN role_secondary_permissions rsp ON r.role_id = rsp.role_id
WHERE r.name IN ('admin', 'manager', 'csm', 'faq_reviewer')
GROUP BY r.name;
```

## 清理测试数据

测试完成后,可以使用以下SQL清理测试数据:

```sql
-- 清理测试数据(按依赖顺序)
DELETE FROM weekly_reports WHERE hospital_id IN (
  SELECT id FROM hospitals WHERE name LIKE '测试医院%'
);

DELETE FROM module_data WHERE hospital_id IN (
  SELECT id FROM hospitals WHERE name LIKE '测试医院%'
);

DELETE FROM time_statistics WHERE hospital_id IN (
  SELECT id FROM hospitals WHERE name LIKE '测试医院%'
);

DELETE FROM hospital_baseline_data WHERE hospital_id IN (
  SELECT id FROM hospitals WHERE name LIKE '测试医院%'
);

DELETE FROM modules WHERE hospital_id IN (
  SELECT id FROM hospitals WHERE name LIKE '测试医院%'
);

DELETE FROM hospitals WHERE name LIKE '测试医院%';

DELETE FROM user_roles WHERE user_id IN (
  SELECT id FROM users WHERE username LIKE 'testuser%'
);

DELETE FROM users WHERE username LIKE 'testuser%';

DELETE FROM role_permissions WHERE role_id IN (
  SELECT id FROM roles WHERE name = 'test_manager'
);

DELETE FROM role_secondary_permissions WHERE role_id IN (
  SELECT id FROM roles WHERE name = 'test_manager'
);

DELETE FROM roles WHERE name = 'test_manager';
```

## 常见问题

### Q1: 测试脚本报错 "No regions found in database"

**原因**: 数据库中没有区域数据

**解决方案**:
1. 登录系统进入"区域省份管理"
2. 添加至少3个区域和对应的省份
3. 确保区域和省份的 `is_active` 字段为 true

### Q2: 测试医院的区域显示为 "默认区域1"

**原因**: 数据库中区域数据不足3个

**解决方案**: 在区域管理中添加更多区域

### Q3: 测试数据与实际业务数据混在一起

**原因**: 测试数据使用了特定的命名规则(测试医院、testuser等)

**解决方案**:
- 测试数据都有明确的前缀标识
- 使用上述SQL脚本可以精确清理测试数据
- 建议在测试环境运行测试脚本

### Q4: 二级权限测试失败

**原因**: 可能是数据库中没有二级权限数据

**解决方案**:
1. 运行数据库迁移: `npm run db:migrate`
2. 运行种子文件: `npm run db:seed`
3. 确保 `role_secondary_permissions` 表存在且有数据

### Q5: 角色权限配置不生效

**原因**: 前端缓存或后端未重启

**解决方案**:
1. 清除浏览器缓存并刷新页面
2. 重启后端服务
3. 检查数据库中的权限配置是否正确

## 测试报告

测试完成后,脚本会输出详细的测试报告,包括:

- 数据统计(角色、用户、医院、模块、基线数据、周数据、周报)
- 数据验证(数据库记录数量)
- 测试账号信息

示例输出:

```
📊 数据统计:
  • 测试角色: 1 个
  • 测试用户: 3 个
  • 测试医院: 10 个
  • 配置模块: 25 个
  • 基线数据: 10 条
  • 周数据: 75 条
  • 周报: 5 份

🔍 数据验证:
  • 数据库用户记录: 3
  • 数据库医院记录: 10
  • 数据库模块记录: 25
  • 数据库基线记录: 10
  • 数据库周数据记录: 75
  • 数据库周报记录: 5

✨ 测试完成!

📝 测试账号信息:
  用户名: testuser1, testuser2, testuser3
  密码: test123
  角色: test_manager (测试区域经理)
```

### 二级权限测试报告示例

```
============================================================
二级权限系统完整测试
============================================================

【测试1】管理员登录
✓ 管理员登录成功

【测试2】获取所有角色
✓ 获取到 5 个角色
  - Admin ID: xxx
  - Manager ID: xxx
  - CSM ID: xxx

【测试3】获取所有角色的二级权限
✓ 成功获取所有角色的二级权限
  - Admin 权限页面数: 3
  - Manager 权限页面数: 3
  - CSM 权限页面数: 2

【测试4-10】...

============================================================
测试总结
============================================================

总测试数: 10
通过: 10
失败: 0
通过率: 100.0%

✅ 所有测试通过！
```

## 注意事项

1. **区域数据是必需的**: 测试脚本依赖数据库中的真实区域和省份数据,请确保在运行测试前已配置
2. **数据关联性**: 测试脚本会验证医院的区域和省份是否在对应的管理表中存在
3. **测试环境**: 建议在测试环境运行,避免影响生产数据
4. **数据清理**: 测试完成后及时清理测试数据
5. **多轮测试**: 脚本会运行3轮测试,确保系统稳定性
6. **二级权限**: 二级权限测试会修改角色权限配置,测试完成后会自动恢复原始配置
7. **并发测试**: 避免同时运行多个测试脚本,可能导致数据冲突

## 业务逻辑验证

### 综合功能测试业务逻辑

测试脚本的业务逻辑是正确的:

1. **角色权限管理**: 创建test_manager角色并配置4个菜单权限,符合实际业务需求
2. **用户区域分配**: 3个测试用户分配到不同区域,模拟多区域管理场景
3. **医院数据**: 10个测试医院均匀分布到各区域,每个医院配置2-3个模块,符合实际业务
4. **数据初始化**: 初始化医院基线和模块基线数据,确保系统有完整的基础数据
5. **周数据**: 添加最近3周的模块数据,用于验证运营看板的时间序列数据
6. **运营状态**: 测试运营状态和验收状态的更新和计算逻辑
7. **数据一致性**: 验证管理驾驶舱、运营数据看板、医院运营管理三个页面的数据一致性
8. **工时管理**: 测试工时记录的添加和统计功能
9. **周报管理**: 测试周报的创建、查询和7天编辑期限制

### 二级权限测试业务逻辑

二级权限测试的业务逻辑是正确的:

1. **权限层级**: 测试一级菜单权限和二级页面权限的两级权限体系
2. **角色差异**: 验证admin、manager、csm三个角色的权限差异
3. **权限更新**: 测试权限的批量更新和单个切换功能
4. **数据一致性**: 验证全量接口和单个角色接口返回数据的一致性
5. **权限恢复**: 测试完成后自动恢复原始权限配置,不影响系统正常使用

### 测试覆盖率

- **功能覆盖**: 覆盖了系统的核心业务功能(角色权限、医院管理、模块配置、数据初始化、运营看板、工时管理、周报管理)
- **权限覆盖**: 覆盖了一级菜单权限和二级页面权限的完整测试
- **数据覆盖**: 覆盖了基线数据、周数据、工时数据、周报数据的完整测试
- **接口覆盖**: 覆盖了主要的API接口(GET、POST、PUT、DELETE)

## 测试最佳实践

1. **测试前准备**: 确保数据库中有区域和省份数据
2. **测试顺序**: 先运行综合功能测试,再运行二级权限测试
3. **测试环境**: 使用独立的测试数据库,避免影响生产数据
4. **数据清理**: 每次测试完成后清理测试数据,保持环境干净
5. **日志查看**: 测试失败时查看后端日志,定位问题原因
6. **定期测试**: 建议每次发布前运行完整测试,确保系统稳定性

