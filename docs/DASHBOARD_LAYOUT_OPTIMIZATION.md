# 运营数据看板布局优化

## 优化日期
2026-02-09

## 问题描述

在运营数据看板页面中，"业务模块运营趋势"区域的8个模块卡片横向排列，存在以下问题：

1. **布局拥挤**: 8个卡片在一行显示，每个卡片空间有限
2. **文字显示不佳**: 模块名称（如"预问诊"、"分诊诊"等）显示拥挤
3. **视觉效果差**: 整体排版不够美观，信息密度过高
4. **响应式问题**: 在不同屏幕尺寸下显示效果不一致

## 解决方案

### 优化策略

1. **改进网格布局**
   - 使用响应式网格：`grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-8`
   - 小屏幕显示2列，中等屏幕3-4列，超大屏幕8列
   - 确保在各种屏幕尺寸下都有良好的显示效果

2. **优化卡片设计**
   - 使用更紧凑的卡片样式（div + border）替代 Card 组件
   - 减少内边距，提高空间利用率
   - 添加 hover 效果和过渡动画

3. **改进信息层次**
   - 添加区域标题"业务模块运营趋势"
   - 显示模块总数徽章
   - 优化文字大小和间距

4. **增强交互体验**
   - 添加 group hover 效果
   - 趋势图标在 hover 时显示
   - 添加 title 属性支持文字截断时的完整显示

## 修改内容

### 文件: `src/components/dashboard/OperationalDataTable.tsx`

**修改前**:
```tsx
{/* 时间维度汇总卡片 */}
<div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
  {moduleTypes.map((moduleName) => {
    const stats = moduleStats.find(s => s.moduleName === moduleName);
    return (
      <Card
        key={moduleName}
        className="cursor-pointer hover:border-primary/50 transition-colors"
        onClick={() => onTrendDataChange?.(moduleName, timeDimension)}
      >
        <CardContent className="pt-4">
          <div className="flex items-center justify-between mb-2">
            <Badge variant="outline">{moduleName}</Badge>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="space-y-1">
            <p className="text-2xl font-bold">{(stats?.totalUsage || 0).toLocaleString()}</p>
            <p className="text-xs text-muted-foreground">
              完成率 {stats?.avgCompletionRate || 0}% · {stats?.recordCount || 0}条记录
            </p>
          </div>
        </CardContent>
      </Card>
    );
  })}
</div>
```

**修改后**:
```tsx
{/* 业务模块运营趋势 */}
<Card className="p-4">
  <div className="space-y-4">
    <div className="flex items-center justify-between">
      <h3 className="text-base font-semibold">业务模块运营趋势</h3>
      <Badge variant="outline" className="text-xs">
        {moduleTypes.length}个模块
      </Badge>
    </div>

    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-8 gap-3">
      {moduleTypes.map((moduleName) => {
        const stats = moduleStats.find(s => s.moduleName === moduleName);
        return (
          <div
            key={moduleName}
            className="group relative p-3 rounded-lg border bg-card hover:border-primary/50 hover:shadow-sm transition-all cursor-pointer"
            onClick={() => onTrendDataChange?.(moduleName, timeDimension)}
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-medium text-muted-foreground truncate" title={moduleName}>
                  {moduleName}
                </span>
                <TrendingUp className="h-3 w-3 text-muted-foreground flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
              <div className="space-y-0.5">
                <p className="text-lg font-bold leading-none">
                  {(stats?.totalUsage || 0).toLocaleString()}
                </p>
                <p className="text-[10px] text-muted-foreground leading-tight">
                  {stats?.avgCompletionRate || 0}% · {stats?.recordCount || 0}家
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  </div>
</Card>
```

## 优化效果

### 布局改进
- ✅ **响应式网格**: 2列 → 3列 → 4列 → 8列，适配各种屏幕
- ✅ **统一容器**: 所有卡片放在一个 Card 容器中，视觉更统一
- ✅ **间距优化**: gap-3 提供适当的卡片间距

### 视觉优化
- ✅ **区域标题**: 添加"业务模块运营趋势"标题，明确区域功能
- ✅ **模块计数**: 显示"8个模块"徽章，提供总览信息
- ✅ **紧凑设计**: 使用更小的字体和间距，提高信息密度

### 交互优化
- ✅ **Hover 效果**: 边框高亮 + 阴影效果
- ✅ **图标动画**: 趋势图标在 hover 时淡入显示
- ✅ **文字截断**: 长文本自动截断，hover 显示完整内容

### 信息展示
- ✅ **模块名称**: text-xs，紧凑显示
- ✅ **使用量**: text-lg font-bold，突出主要数据
- ✅ **辅助信息**: text-[10px]，显示完成率和医院数

## 响应式断点

| 屏幕尺寸 | 断点 | 列数 | 说明 |
|---------|------|------|------|
| 移动端 | < 640px | 2列 | 适合手机竖屏 |
| 小屏幕 | 640px - 1024px | 3列 | 适合平板 |
| 中等屏幕 | 1024px - 1280px | 4列 | 适合笔记本 |
| 大屏幕 | ≥ 1280px | 8列 | 适合桌面显示器 |

## 技术细节

### CSS 类说明

1. **网格布局**
   ```css
   grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-8
   ```
   - 响应式列数控制

2. **卡片样式**
   ```css
   group relative p-3 rounded-lg border bg-card
   hover:border-primary/50 hover:shadow-sm transition-all
   ```
   - group: 启用组内元素的 hover 效果
   - relative: 为绝对定位子元素提供参考
   - transition-all: 平滑过渡所有属性

3. **文字处理**
   ```css
   truncate title={moduleName}
   ```
   - truncate: 文字超出时显示省略号
   - title: 鼠标悬停显示完整文本

4. **图标动画**
   ```css
   opacity-0 group-hover:opacity-100 transition-opacity
   ```
   - 默认隐藏，hover 时淡入显示

## 验证结果

构建成功，无错误：
```bash
npm run build
✓ built in 3.01s
```

## 用户体验提升

1. **更清晰的信息层次**: 标题 → 模块卡片 → 数据详情
2. **更好的空间利用**: 紧凑但不拥挤的布局
3. **更流畅的交互**: hover 效果和过渡动画
4. **更好的响应式**: 适配各种屏幕尺寸

## 相关文件

- [src/components/dashboard/OperationalDataTable.tsx](../src/components/dashboard/OperationalDataTable.tsx) - 主要修改文件
- [src/pages/OperationDashboard.tsx](../src/pages/OperationDashboard.tsx) - 父组件
