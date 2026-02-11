// frontend/src/pages/Login.tsx

import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';

export default function Login() {
  const { login, isLoading } = useAuth();
  const [showPassword, setShowPassword] = useState(false);

  // 错误弹窗状态
  const [errorDialog, setErrorDialog] = useState(false);
  const [errorTitle, setErrorTitle] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // 登录表单状态
  const [loginData, setLoginData] = useState({
    username: '',
    password: '',
  });

  // 显示错误弹窗的通用函数
  const showError = (title: string, message: string) => {
    setErrorTitle(title);
    setErrorMessage(message);
    setErrorDialog(true);
  };

  // 处理登录
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    // 前端验证
    if (!loginData.username.trim()) {
      showError('输入错误', '请输入用户名');
      return;
    }

    if (!loginData.password) {
      showError('输入错误', '请输入密码');
      return;
    }

    if (loginData.password.length < 6) {
      showError('输入错误', '密码长度至少6位');
      return;
    }

    try {
      const response = await login(loginData.username.trim(), loginData.password);

      // 确保登录成功且有用户数据
      if (response && response.user) {
        // 使用 window.location 强制刷新页面并跳转
        window.location.href = '/';
      } else {
        showError('登录失败', '登录失败，请重试');
      }
    } catch (error: any) {
      console.log('[Login] 登录错误:', error);
      console.log('[Login] 错误响应:', error.response);
      console.log('[Login] 错误数据:', error.response?.data);

      // 获取错误信息
      const statusCode = error.response?.status;
      const apiError = error.response?.data?.error || error.message || '';

      console.log('[Login] 状态码:', statusCode);
      console.log('[Login] API错误:', apiError);

      // 根据错误类型显示不同的提示
      if (
        error.code === 'ERR_NETWORK' ||
        error.code === 'ECONNREFUSED' ||
        error.message?.includes('Network Error') ||
        error.message?.includes('timeout') ||
        error.message?.includes('Failed to fetch') ||
        statusCode >= 500
      ) {
        // 网络错误或服务器错误
        showError('后台错误', '后台服务异常，请联系管理员');
      } else if (
        apiError.includes('Invalid username or password') ||
        apiError.includes('密码') ||
        statusCode === 401
      ) {
        // 用户名或密码错误
        showError('密码错误', '用户名或密码错误，请重新输入');
      } else if (
        apiError.includes('User not found') ||
        apiError.includes('用户不存在') ||
        apiError.includes('不存在')
      ) {
        // 用户不存在
        showError('用户不存在', '用户不存在，请检查用户名');
      } else if (apiError.includes('格式') || apiError.includes('Validation')) {
        // 输入格式错误
        showError('输入错误', apiError);
      } else {
        // 其他错误
        showError('登录失败', apiError || '登录失败，请稍后重试');
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-2">
          <CardTitle className="text-2xl">运营管理系统</CardTitle>
          <CardDescription className="text-base">登录账户</CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="login-username" className="text-base">用户名</Label>
              <Input
                id="login-username"
                type="text"
                placeholder="请输入用户名"
                value={loginData.username}
                onChange={(e) =>
                  setLoginData((prev) => ({ ...prev, username: e.target.value }))
                }
                disabled={isLoading}
                className="h-11 text-base"
                autoComplete="off"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="login-password" className="text-base">密码</Label>
              <div className="flex gap-2">
                <Input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="••••••••"
                  value={loginData.password}
                  onChange={(e) =>
                    setLoginData((prev) => ({ ...prev, password: e.target.value }))
                  }
                  disabled={isLoading}
                  className="flex-1 h-11 text-base"
                  autoComplete="off"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={isLoading}
                  className="px-3 h-11 w-11"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </Button>
              </div>
            </div>

            <Button type="submit" className="w-full h-11 text-base" disabled={isLoading}>
              {isLoading ? '登录中...' : '登录'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* 错误提示弹窗 */}
      <AlertDialog open={errorDialog} onOpenChange={setErrorDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5" />
              {errorTitle}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              {errorMessage}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setErrorDialog(false)}>
              确定
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
