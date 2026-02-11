import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { SECONDARY_PERMISSIONS, DEFAULT_SECONDARY_PERMISSIONS } from '@/config/secondaryPermissions';
import { cn } from '@/lib/utils';

interface SecondaryPermissionConfigProps {
  roleName: string;
  onPermissionsChange?: (pageKey: string, permissions: string[]) => void;
}

export function SecondaryPermissionConfig({ roleName, onPermissionsChange }: SecondaryPermissionConfigProps) {
  // 从默认配置加载当前角色的权限
  const [permissions, setPermissions] = useState<Record<string, string[]>>(
    DEFAULT_SECONDARY_PERMISSIONS[roleName] || {}
  );

  // 切换某个二级页面的权限
  const togglePermission = (pageKey: string, secondaryPageKey: string) => {
    setPermissions(prev => {
      const currentPerms = prev[pageKey] || [];
      const newPerms = currentPerms.includes(secondaryPageKey)
        ? currentPerms.filter(p => p !== secondaryPageKey)
        : [...currentPerms, secondaryPageKey];

      const updated = { ...prev, [pageKey]: newPerms };

      // 通知父组件权限变更
      onPermissionsChange?.(pageKey, newPerms);

      return updated;
    });
  };

  // 全选/取消全选某个一级页面下的所有二级页面
  const toggleAllForPage = (pageKey: string, allSecondaryKeys: string[]) => {
    setPermissions(prev => {
      const currentPerms = prev[pageKey] || [];
      const allSelected = allSecondaryKeys.every(key => currentPerms.includes(key));

      const newPerms = allSelected ? [] : allSecondaryKeys;
      const updated = { ...prev, [pageKey]: newPerms };

      onPermissionsChange?.(pageKey, newPerms);

      return updated;
    });
  };

  // 检查是否有权限
  const hasPermission = (pageKey: string, secondaryPageKey: string) => {
    return permissions[pageKey]?.includes(secondaryPageKey) || false;
  };

  // 检查是否全选
  const isAllSelected = (pageKey: string, allSecondaryKeys: string[]) => {
    const currentPerms = permissions[pageKey] || [];
    return allSecondaryKeys.length > 0 && allSecondaryKeys.every(key => currentPerms.includes(key));
  };

  // 检查是否部分选中
  const isPartiallySelected = (pageKey: string, allSecondaryKeys: string[]) => {
    const currentPerms = permissions[pageKey] || [];
    const selectedCount = allSecondaryKeys.filter(key => currentPerms.includes(key)).length;
    return selectedCount > 0 && selectedCount < allSecondaryKeys.length;
  };

  return (
    <Card className="p-4">
      <div className="mb-4">
        <Label className="text-sm font-semibold">二级页面权限配置</Label>
        <p className="text-xs text-muted-foreground mt-1">
          配置角色在各个页面下可以访问的二级标签页
        </p>
      </div>

      <Accordion type="multiple" className="space-y-2">
        {SECONDARY_PERMISSIONS.map((page) => {
          const allSecondaryKeys = page.secondaryPages.map(sp => sp.key);
          const selectedCount = (permissions[page.key] || []).length;
          const totalCount = allSecondaryKeys.length;
          const allSelected = isAllSelected(page.key, allSecondaryKeys);
          const partiallySelected = isPartiallySelected(page.key, allSecondaryKeys);

          return (
            <AccordionItem key={page.key} value={page.key} className="border rounded-lg px-4">
              <AccordionTrigger className="hover:no-underline py-3">
                <div className="flex items-center justify-between w-full pr-4">
                  <div className="flex items-center gap-3">
                    <Checkbox
                      checked={allSelected}
                      ref={(el) => {
                        if (el) {
                          el.indeterminate = partiallySelected;
                        }
                      }}
                      onCheckedChange={() => toggleAllForPage(page.key, allSecondaryKeys)}
                      onClick={(e) => e.stopPropagation()}
                    />
                    <div className="text-left">
                      <div className="font-medium text-sm">{page.label}</div>
                      <div className="text-xs text-muted-foreground">{page.path}</div>
                    </div>
                  </div>
                  <Badge variant="secondary" className="text-xs">
                    {selectedCount}/{totalCount}
                  </Badge>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pb-3">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mt-2 pl-8">
                  {page.secondaryPages.map((secondaryPage) => (
                    <div
                      key={secondaryPage.key}
                      className={cn(
                        'flex items-start gap-2 p-2 rounded-md cursor-pointer hover:bg-muted/50 transition-colors',
                        hasPermission(page.key, secondaryPage.key) && 'bg-primary/5'
                      )}
                      onClick={() => togglePermission(page.key, secondaryPage.key)}
                    >
                      <Checkbox
                        checked={hasPermission(page.key, secondaryPage.key)}
                        onCheckedChange={() => togglePermission(page.key, secondaryPage.key)}
                        onClick={(e) => e.stopPropagation()}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium">{secondaryPage.label}</div>
                        {secondaryPage.description && (
                          <div className="text-xs text-muted-foreground mt-0.5">
                            {secondaryPage.description}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>

      <div className="mt-4 p-3 bg-muted/50 rounded-lg text-xs text-muted-foreground">
        <p className="font-medium mb-1">说明：</p>
        <ul className="list-disc list-inside space-y-1">
          <li>勾选一级页面标题可快速全选/取消全选该页面下的所有二级页面</li>
          <li>展开后可单独配置每个二级页面的访问权限</li>
          <li>管理员角色默认拥有所有权限</li>
        </ul>
      </div>
    </Card>
  );
}
