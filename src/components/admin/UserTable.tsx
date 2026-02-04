import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Edit2, Trash2 } from 'lucide-react';

export interface Role {
  id: string;
  name: string;
  description?: string;
}

export interface User {
  id: string;
  username: string;
  name: string;
  email?: string;
  region?: string;
  roles: Role[];
  created_at?: string;
  updated_at?: string;
}

interface UserTableProps {
  users: User[];
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
  isLoading?: boolean;
}

export function UserTable({ users, onEdit, onDelete, isLoading }: UserTableProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-muted-foreground">加载中...</div>
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-muted-foreground">暂无用户数据</div>
      </div>
    );
  }

  return (
    <div className="bg-card rounded-xl border border-border/50 overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-border bg-muted/30">
            <th className="px-6 py-3 text-left text-sm font-semibold">用户名</th>
            <th className="px-6 py-3 text-left text-sm font-semibold">姓名</th>
            <th className="px-6 py-3 text-left text-sm font-semibold">邮箱</th>
            <th className="px-6 py-3 text-left text-sm font-semibold">角色</th>
            <th className="px-6 py-3 text-left text-sm font-semibold">区域</th>
            <th className="px-6 py-3 text-left text-sm font-semibold">操作</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
              <td className="px-6 py-4 font-medium">{user.username}</td>
              <td className="px-6 py-4 text-sm">{user.name}</td>
              <td className="px-6 py-4 text-sm text-muted-foreground">{user.email || '-'}</td>
              <td className="px-6 py-4">
                <div className="flex gap-1 flex-wrap">
                  {user.roles.length > 0 ? (
                    user.roles.map(role => (
                      <Badge key={role.id} variant="secondary" className="text-xs">
                        {role.name}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-xs text-muted-foreground">无角色</span>
                  )}
                </div>
              </td>
              <td className="px-6 py-4 text-sm">{user.region || '-'}</td>
              <td className="px-6 py-4">
                <div className="flex gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onEdit(user)}
                    className="h-8 w-8 p-0"
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onDelete(user)}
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
