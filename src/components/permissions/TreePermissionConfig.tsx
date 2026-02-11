import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { ChevronRight, ChevronDown } from 'lucide-react';
import { SECONDARY_PERMISSIONS, DEFAULT_SECONDARY_PERMISSIONS } from '@/config/secondaryPermissions';
import { cn } from '@/lib/utils';

interface TreePermissionConfigProps {
  roleName: string;
  roleId?: string;
  primaryMenus: Array<{ url: string; label: string }>;
  rolePermissions: Record<string, string[]>;
  secondaryPermissions?: Record<string, string[]>;
  onPrimaryPermissionChange: (url: string) => void;
  onSecondaryPermissionsChange?: (pageKey: string, permissions: string[]) => void;
}

export function TreePermissionConfig({
  roleName,
  roleId,
  primaryMenus,
  rolePermissions,
  secondaryPermissions: externalSecondaryPermissions,
  onPrimaryPermissionChange,
  onSecondaryPermissionsChange,
}: TreePermissionConfigProps) {
  // 展开/折叠状态
  const [expandedPages, setExpandedPages] = useState<Set<string>>(new Set());

  // 二级权限状态 - 优先使用外部传入的权限，否则使用默认配置
  const [secondaryPermissions, setSecondaryPermissions] = useState<Record<string, string[]>>(
    externalSecondaryPermissions || DEFAULT_SECONDARY_PERMISSIONS[roleName] || {}
  );

  // 当外部权限变化时更新本地状态
  useEffect(() => {
    if (externalSecondaryPermissions) {
      setSecondaryPermissions(externalSecondaryPermissions);
    }
  }, [externalSecondaryPermissions]);

  // 切换展开/折叠
  const toggleExpand = (pageKey: string) => {
    setExpandedPages(prev => {
      const next = new Set(prev);
      if (next.has(pageKey)) {
        next.delete(pageKey);
      } else {
        next.add(pageKey);
      }
      return next;
    });
  };

  // 切换二级权限
  const toggleSecondaryPermission = (pageKey: string, secondaryKey: string) => {
    setSecondaryPermissions(prev => {
      const currentPerms = prev[pageKey] || [];
      const newPerms = currentPerms.includes(secondaryKey)
        ? currentPerms.filter(p => p !== secondaryKey)
        : [...currentPerms, secondaryKey];

      const updated = { ...prev, [pageKey]: newPerms };
      onSecondaryPermissionsChange?.(pageKey, newPerms);
      return updated;
    });
  };

  // 检查一级菜单是否有权限
  const hasPrimaryPermission = (url: string) => {
    return rolePermissions[roleName]?.includes(url) ?? false;
  };

  // 检查二级页面是否有权限
  const hasSecondaryPermission = (pageKey: string, secondaryKey: string) => {
    return secondaryPermissions[pageKey]?.includes(secondaryKey) || false;
  };

  // 获取一级菜单对应的二级页面配置
  const getSecondaryPagesForMenu = (menuUrl: string) => {
    // 根据菜单URL匹配对应的页面配置
    const urlToPageKey: Record<string, string> = {
      '/data-maintenance': 'data-maintenance',
      '/operation-dashboard': 'operation-dashboard',
      '/projects': 'project-detail',
    };

    const pageKey = urlToPageKey[menuUrl];
    if (!pageKey) return null;

    const pageConfig = SECONDARY_PERMISSIONS.find(p => p.key === pageKey);
    return pageConfig;
  };

  return (
    <Card className="p-4">
      <div className="mb-4">
        <Label className="text-sm font-semibold">菜单权限配置（树形结构）</Label>
        <p className="text-xs text-muted-foreground mt-1">
          勾选一级菜单可访问该页面，展开后可配置二级标签页权限
        </p>
      </div>

      <div className="space-y-1">
        {primaryMenus.map((menu) => {
          const hasPermission = hasPrimaryPermission(menu.url);
          const secondaryConfig = getSecondaryPagesForMenu(menu.url);
          const hasSecondaryPages = secondaryConfig && secondaryConfig.secondaryPages.length > 0;
          const isExpanded = expandedPages.has(secondaryConfig?.key || '');

          // 统计二级权限
          const selectedSecondaryCount = secondaryConfig
            ? (secondaryPermissions[secondaryConfig.key] || []).length
            : 0;
          const totalSecondaryCount = secondaryConfig?.secondaryPages.length || 0;

          return (
            <div key={menu.url} className="border rounded-lg">
              {/* 一级菜单 */}
              <div
                className={cn(
                  'flex items-center gap-2 p-3 rounded-lg transition-colors',
                  hasPermission ? 'bg-primary/5' : 'hover:bg-muted/50'
                )}
              >
                {/* 展开/折叠按钮 */}
                {hasSecondaryPages ? (
                  <button
                    onClick={() => toggleExpand(secondaryConfig.key)}
                    className="p-0.5 hover:bg-muted rounded transition-colors"
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    )}
                  </button>
                ) : (
                  <div className="w-5" />
                )}

                {/* 一级菜单复选框 */}
                <Checkbox
                  checked={hasPermission}
                  onCheckedChange={() => onPrimaryPermissionChange(menu.url)}
                />

                {/* 菜单标签 */}
                <div className="flex-1 flex items-center justify-between">
                  <span className="font-medium text-sm">{menu.label}</span>

                  {/* 二级权限统计 */}
                  {hasSecondaryPages && selectedSecondaryCount > 0 && (
                    <Badge variant="secondary" className="text-xs">
                      {selectedSecondaryCount}/{totalSecondaryCount}
                    </Badge>
                  )}
                </div>
              </div>

              {/* 二级页面列表 */}
              {hasSecondaryPages && isExpanded && secondaryConfig && (
                <div className="border-t bg-muted/20">
                  <div className="p-3 pl-11 space-y-2">
                    {secondaryConfig.secondaryPages.map((secondaryPage) => {
                      const hasSecPerm = hasSecondaryPermission(
                        secondaryConfig.key,
                        secondaryPage.key
                      );

                      return (
                        <div
                          key={secondaryPage.key}
                          className={cn(
                            'flex items-start gap-2 p-2 rounded-md cursor-pointer hover:bg-background transition-colors',
                            hasSecPerm && 'bg-background'
                          )}
                          onClick={() =>
                            toggleSecondaryPermission(secondaryConfig.key, secondaryPage.key)
                          }
                        >
                          <Checkbox
                            checked={hasSecPerm}
                            onCheckedChange={() =>
                              toggleSecondaryPermission(secondaryConfig.key, secondaryPage.key)
                            }
                            onClick={(e) => e.stopPropagation()}
                            className="mt-0.5"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="text-sm">{secondaryPage.label}</div>
                            {secondaryPage.description && (
                              <div className="text-xs text-muted-foreground mt-0.5">
                                {secondaryPage.description}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-4 p-3 bg-muted/50 rounded-lg text-xs text-muted-foreground">
        <p className="font-medium mb-1">说明：</p>
        <ul className="list-disc list-inside space-y-1">
          <li>点击箭头可展开/折叠二级页面配置</li>
          <li>勾选一级菜单后，用户才能访问该页面</li>
          <li>展开后可单独配置每个二级标签页的访问权限</li>
        </ul>
      </div>
    </Card>
  );
}
