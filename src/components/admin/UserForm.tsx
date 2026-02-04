import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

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
}

interface UserFormProps {
  user?: User;
  roles: Role[];
  onSubmit: (data: {
    name: string;
    username?: string;
    email?: string;
    password?: string;
    region?: string;
    roleIds: string[];
  }) => Promise<void>;
  isLoading?: boolean;
}

const REGIONS = ['全国', '南区', '北区', '上海地区', '杭州地区'];

export function UserForm({ user, roles, onSubmit, isLoading }: UserFormProps) {
  const [name, setName] = useState(user?.name || '');
  const [username, setUsername] = useState(user?.username || '');
  const [email, setEmail] = useState(user?.email || '');
  const [password, setPassword] = useState('');
  const [region, setRegion] = useState(user?.region || 'none');
  const [selectedRoles, setSelectedRoles] = useState<string[]>(
    user?.roles.map(r => r.id) || []
  );
  const [error, setError] = useState('');

  const handleRoleToggle = (roleId: string) => {
    setSelectedRoles(prev =>
      prev.includes(roleId)
        ? prev.filter(id => id !== roleId)
        : [...prev, roleId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('姓名不能为空');
      return;
    }

    if (!user && !username.trim()) {
      setError('用户名不能为空');
      return;
    }

    if (!user && !password.trim()) {
      setError('密码不能为空');
      return;
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('邮箱格式不正确');
      return;
    }

    try {
      await onSubmit({
        name: name.trim(),
        username: user ? undefined : username.trim(),
        email: email.trim() || undefined,
        password: user ? undefined : password.trim(),
        region: region && region !== 'none' ? region : undefined,
        roleIds: selectedRoles,
      });
    } catch (err: any) {
      setError(err.message || '提交失败');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div className="p-3 bg-destructive/10 text-destructive rounded-md text-sm">
          {error}
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="user-name">姓名 *</Label>
        <Input
          id="user-name"
          placeholder="例如：张三"
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={isLoading}
        />
      </div>

      {!user && (
        <>
          <div className="space-y-2">
            <Label htmlFor="user-username">用户名 *</Label>
            <Input
              id="user-username"
              placeholder="例如：zhangsan"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={isLoading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="user-password">密码 *</Label>
            <Input
              id="user-password"
              type="password"
              placeholder="输入密码"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
            />
          </div>
        </>
      )}

      <div className="space-y-2">
        <Label htmlFor="user-email">邮箱</Label>
        <Input
          id="user-email"
          type="email"
          placeholder="例如：zhangsan@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={isLoading}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="user-region">区域</Label>
        <Select value={region} onValueChange={setRegion} disabled={isLoading}>
          <SelectTrigger id="user-region">
            <SelectValue placeholder="选择区域" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">无</SelectItem>
            {REGIONS.map(r => (
              <SelectItem key={r} value={r}>{r}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-3">
        <Label>角色</Label>
        <div className="space-y-2 max-h-48 overflow-y-auto border rounded-md p-3">
          {roles.length > 0 ? (
            roles.map(role => (
              <div key={role.id} className="flex items-center gap-2">
                <Checkbox
                  id={`role-${role.id}`}
                  checked={selectedRoles.includes(role.id)}
                  onCheckedChange={() => handleRoleToggle(role.id)}
                  disabled={isLoading}
                />
                <Label htmlFor={`role-${role.id}`} className="cursor-pointer flex-1">
                  <div className="font-medium">{role.name}</div>
                  {role.description && (
                    <div className="text-xs text-muted-foreground">{role.description}</div>
                  )}
                </Label>
              </div>
            ))
          ) : (
            <div className="text-sm text-muted-foreground">暂无可用角色</div>
          )}
        </div>
      </div>

      <div className="flex gap-2 justify-end pt-4">
        <Button type="submit" disabled={isLoading}>
          {isLoading ? '提交中...' : '提交'}
        </Button>
      </div>
    </form>
  );
}
