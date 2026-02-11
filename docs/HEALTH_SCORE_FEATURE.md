# 健康度自动计算功能

## 功能概述

系统现在支持自动计算医院的健康度，基于多个维度的综合评分，帮助运营团队及时发现和处理潜在问题。

## 健康度等级

- **绿色（健康）**: 80-100分 - 医院运营状态良好，各项指标正常
- **黄色（关注）**: 50-79分 - 医院运营存在一些问题，需要关注和改进
- **红色（风险）**: 0-49分 - 医院运营状态不佳，存在流失风险

## 计算维度

健康度评分基于四个维度的加权计算：

### 1. 模块运营状态 (40%)

基于所有模块的运营状态评分：
- 运营中/日常运营: 100分
- 试运营: 90分
- 运营调试: 80分
- 期初排查: 60分
- 实施交付: 50分
- 已立项: 40分
- 暂停: 30分
- 挂起: 20分
- 运营回复: 10分

### 2. 使用量趋势 (30%)

基于最近7天与前7天的使用量对比：
- 增长20%以上: 100分
- 增长10-20%: 90分
- 增长0-10%: 80分
- 下降0-10%: 60分
- 下降10-20%: 40分
- 下降20-30%: 20分
- 下降30%以上: 10分

### 3. 问题状态 (20%)

基于未解决问题的数量和优先级：
- 无未解决问题: 100分
- 1-2个低优先级问题: 90分
- 少量问题: 70分
- 中等数量问题: 50分
- 较多问题: 30分
- 大量问题: 10分

### 4. 运营活跃度 (10%)

基于最近30天的运营日志数量：
- 20条以上: 100分
- 15-19条: 90分
- 10-14条: 80分
- 5-9条: 60分
- 2-4条: 40分
- 1条: 20分
- 无活动: 0分

## 使用方法

### 1. 查看健康度详情

在项目详情页面，点击健康度标签旁边的信息图标 (ℹ️)，即可查看：
- 总体健康度得分
- 各维度详细评分
- 改进建议

### 2. 手动更新健康度

管理员可以通过 API 批量更新所有医院的健康度：

```bash
POST /api/v1/hospitals/health/update-all
```

### 3. 自动更新（可选）

可以设置定时任务，每天自动更新健康度。在后端添加 cron 任务：

```typescript
// 每天凌晨2点更新
import cron from 'node-cron';
import { healthScoreService } from './services/healthScoreService';

cron.schedule('0 2 * * *', async () => {
  console.log('开始更新医院健康度...');
  await healthScoreService.updateAllHospitalsHealth();
  console.log('健康度更新完成');
});
```

## API 接口

### 获取单个医院健康度详情

```
GET /api/v1/hospitals/:id/health-score
```

响应示例：
```json
{
  "data": {
    "totalScore": 65,
    "healthLevel": "yellow",
    "breakdown": {
      "moduleStatus": {
        "score": 66,
        "weight": 40,
        "weightedScore": 26.4
      },
      "usageTrend": {
        "score": 50,
        "weight": 30,
        "weightedScore": 15.0
      },
      "issueStatus": {
        "score": 100,
        "weight": 20,
        "weightedScore": 20.0
      },
      "operationActivity": {
        "score": 40,
        "weight": 10,
        "weightedScore": 4.0
      }
    }
  }
}
```

### 批量更新所有医院健康度

```
POST /api/v1/hospitals/health/update-all
```

需要管理员权限。

## 测试

运行测试脚本验证功能：

```bash
cd backend
npx tsx scripts/test-health-score.ts
```

## 配置

健康度计算规则可以在 `backend/src/config/healthScore.ts` 中调整：
- 修改各维度权重
- 调整健康度阈值
- 修改模块状态评分

## 改进建议

根据健康度等级，系统会提供相应的改进建议：

**健康（绿色）**:
- 继续保持当前运营策略
- 定期收集用户反馈
- 探索新的功能需求

**关注（黄色）**:
- 分析使用量下降原因
- 及时处理待解决问题
- 加强与医院的沟通
- 优化运营策略

**风险（红色）**:
- 立即安排客户回访
- 紧急处理高优先级问题
- 制定改进计划
- 考虑提供额外支持

## 注意事项

1. 健康度计算需要一定的历史数据支持，新医院可能评分不准确
2. 建议定期（如每天）更新健康度，保持数据时效性
3. 健康度仅供参考，实际情况需要结合具体业务分析
4. 可以根据实际业务需求调整权重和评分规则

## 文件清单

- `backend/src/config/healthScore.ts` - 健康度配置
- `backend/src/services/healthScoreService.ts` - 健康度计算服务
- `backend/src/routes/hospitals.ts` - API 路由（已添加健康度接口）
- `backend/scripts/test-health-score.ts` - 测试脚本
- `src/components/health/HealthScoreDialog.tsx` - 前端健康度详情对话框
- `src/pages/ProjectDetail.tsx` - 项目详情页（已集成健康度入口）
