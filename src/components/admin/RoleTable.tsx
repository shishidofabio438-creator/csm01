import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Edit2, Trash2 } from 'lucide-react';

export interface Role {
  id: string;
  name: string;
  description?: string;
  created_at?: string;
  updated_at?: string;
}

interface RoleTableProps {
  roles: Role[];
  userCounts?: Record<string, number>;
  onEdit: (role: Role) => void;
  onDelete: (role: Role) => void;
  isLoading?: boolean;
}

export function RoleTable({ roles, userCounts = {}, onEdit, onDelete, isLoading }: RoleTableProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-muted-foreground">加载中...</div>
      </div>
    );
  }

  if (roles.length === 0) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-muted-foreground">暂无角色数据</div>
      </div>
    );
  }

  return (
    <div className="bg-card rounded-xl border border-border/50 overflow-hidden">
      <table className="w-full">
        <thead>
          <tr className="border-b border-border bg-muted/30">
            <th className="px-6 py-3 text-left text-sm font-semibold">角色名称</th>
            <th className="px-6 py-3 text-left text-sm font-semibold">描述</th>
            <th className="px-6 py-3 text-left text-sm font-semibold">用户数</th>
            <th className="px-6 py-3 text-left text-sm font-semibold">操作</th>
          </tr>
        </thead>
        <tbody>
          {roles.map((role) => (
            <tr key={role.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
              <td className="px-6 py-4">
                <Badge variant="outline">{role.name}</Badge>
              </td>
              <td className="px-6 py-4 text-sm text-muted-foreground">
                {role.description || '-'}
              </td>
              <td className="px-6 py-4 text-sm">
                <Badge variant="secondary">{userCounts[role.id] || 0}</Badge>
              </td>
              <td className="px-6 py-4">
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onEdit(role)}
                    className="h-8 w-8 p-0"
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onDelete(role)}
                    className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
