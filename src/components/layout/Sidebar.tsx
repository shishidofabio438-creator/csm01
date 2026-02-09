import {
  LayoutDashboard,
  Building2,
  Menu,
  X,
  Activity,
  ClipboardEdit,
  Database,
  BookOpen,
  Clock,
  LogOut,
  Lock,
  Package,
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { useState, useMemo, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { ChangePasswordDialog } from "@/components/ChangePasswordDialog";
import { useNavigate } from "react-router-dom";
import { apiClient } from "@/services/api";

const menuItems = [
  { title: "管理驾驶舱", url: "/", icon: LayoutDashboard },
  { title: "运营数据看板", url: "/operation-dashboard", icon: Activity },
  { title: "医院运营管理", url: "/projects", icon: Building2 },
  { title: "医院数据录入", url: "/data-entry", icon: ClipboardEdit },
  { title: "模块数据中心", url: "/product-modules", icon: Package },
  { title: "工时管理", url: "/time-statistics", icon: Clock },
  { title: "FAQ知识库", url: "/faq", icon: BookOpen },
  { title: "数据维护", url: "/data-maintenance", icon: Database },
];


export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.roles?.some((r: any) => r.name === 'admin');

  // 从数据库加载的角色权限配置
  const [rolePermissions, setRolePermissions] = useState<Record<string, string[]>>({});
  const [permissionsLoaded, setPermissionsLoaded] = useState(false);

  // 从API加载角色权限
  useEffect(() => {
    const loadPermissions = async () => {
      try {
        const permissions = await apiClient.getAllRolePermissions();
        setRolePermissions(permissions);
        setPermissionsLoaded(true);
      } catch (error) {
        // 如果API失败，使用默认权限
        setRolePermissions({
          admin: ["/", "/operation-dashboard", "/projects", "/product-modules", "/data-entry", "/time-statistics", "/faq", "/data-maintenance"],
          manager: ["/", "/operation-dashboard", "/projects", "/product-modules", "/data-entry", "/time-statistics", "/faq"],
          csm: ["/", "/projects", "/product-modules", "/data-entry", "/time-statistics", "/faq"],
          faq_reviewer: ["/faq"],
        });
        setPermissionsLoaded(true);
      }
    };

    if (user) {
      loadPermissions();
    }
  }, [user]);

  // 根据用户角色过滤菜单项
  const filteredMenuItems = useMemo(() => {
    if (!user || !user.roles || !permissionsLoaded) return [];

    // 获取用户所有角色的权限
    const userPermissions = new Set<string>();
    user.roles.forEach((role: any) => {
      const roleName = role.name || role;
      // 从数据库加载的权限中获取
      const permissions = rolePermissions[roleName] || [];
      permissions.forEach(p => userPermissions.add(p));
    });

    // 确保至少有首页权限
    if (userPermissions.size === 0) {
      userPermissions.add("/");
    }

    // 过滤菜单项
    return menuItems.filter(item => userPermissions.has(item.url));
  }, [user, rolePermissions, permissionsLoaded]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <>
      {/* Mobile overlay */}
      {!collapsed && (
        <div 
          className="fixed inset-0 bg-foreground/20 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setCollapsed(true)}
        />
      )}

      {/* Mobile toggle button */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="fixed top-4 left-4 z-50 lg:hidden p-2 rounded-lg bg-card border border-border shadow-md"
      >
        {collapsed ? <Menu className="h-5 w-5" /> : <X className="h-5 w-5" />}
      </button>

      {/* Sidebar */}
      <aside 
        className={cn(
          "fixed left-0 top-0 h-screen bg-sidebar text-sidebar-foreground z-40 transition-all duration-300",
          collapsed ? "-translate-x-full lg:translate-x-0 lg:w-20" : "w-64 translate-x-0"
        )}
      >
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center gap-3 px-5 py-5 border-b border-sidebar-border">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sidebar-primary to-primary flex items-center justify-center flex-shrink-0">
              <Activity className="h-5 w-5 text-sidebar-primary-foreground" />
            </div>
            {!collapsed && (
              <div className="animate-fade-in overflow-hidden">
                <h1 className="font-bold text-base leading-tight">润达健康</h1>
                <p className="text-xs text-sidebar-foreground/60">CSM Cockpit</p>
              </div>
            )}
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-4 space-y-1">
            <div className="px-3 py-2 text-sm font-medium text-sidebar-foreground/40 uppercase tracking-wider">
              {!collapsed && "导航菜单"}
            </div>
            {filteredMenuItems.map((item) => (
              <NavLink
                key={item.url}
                to={item.url}
                end={item.url === "/"}
                className={cn(
                  "sidebar-item group",
                  collapsed && "lg:justify-center lg:px-0"
                )}
                activeClassName="sidebar-item-active"
              >
                <item.icon className="h-5 w-5 flex-shrink-0" />
                {!collapsed && (
                  <div className="flex items-center justify-between flex-1 animate-slide-in">
                    <span className="text-base">{item.title}</span>
                    <span className="text-xs px-1.5 py-0.5 rounded bg-sidebar-accent text-sidebar-foreground/50">
                      {item.level}
                    </span>
                  </div>
                )}
              </NavLink>
            ))}

          </nav>

          {/* User Menu - Bottom */}
          <div className="border-t border-sidebar-border p-3 space-y-2">
            {/* User Info */}
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-sidebar-accent transition-colors text-left"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-sidebar-primary to-primary flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-bold text-sidebar-primary-foreground">
                    {user?.name?.charAt(0).toUpperCase()}
                  </span>
                </div>
                {!collapsed && (
                  <div className="flex-1 min-w-0">
                    <p className="text-base font-medium truncate">{user?.name}</p>
                    <p className="text-sm text-sidebar-foreground/60 truncate">{user?.username}</p>
                  </div>
                )}
              </button>

              {/* Dropdown Menu */}
              {showUserMenu && !collapsed && (
                <div className="absolute bottom-full left-0 right-0 mb-2 bg-card border border-border rounded-lg shadow-lg z-50">
                  <button
                    onClick={() => {
                      setShowPasswordDialog(true);
                      setShowUserMenu(false);
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-base hover:bg-accent transition-colors text-left rounded-t-lg text-black"
                  >
                    <Lock className="h-5 w-5" />
                    修改密码
                  </button>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3 py-2 text-base hover:bg-accent transition-colors text-left text-destructive rounded-b-lg"
                  >
                    <LogOut className="h-5 w-5" />
                    登出
                  </button>
                </div>
              )}
            </div>

            {/* Quick Actions - Collapsed view */}
            {collapsed && (
              <div className="flex gap-2 justify-center">
                <button
                  onClick={() => setShowPasswordDialog(true)}
                  className="p-2 rounded-lg hover:bg-sidebar-accent transition-colors"
                  title="修改密码"
                >
                  <Lock className="h-4 w-4" />
                </button>
                <button
                  onClick={handleLogout}
                  className="p-2 rounded-lg hover:bg-sidebar-accent transition-colors text-destructive"
                  title="登出"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          {/* Collapse toggle - Desktop only */}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden lg:flex items-center justify-center py-4 border-t border-sidebar-border text-sidebar-foreground/60 hover:text-sidebar-foreground transition-colors"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </aside>

      {/* Password Change Dialog */}
      {showPasswordDialog && (
        <ChangePasswordDialog
          isOpen={showPasswordDialog}
          onClose={() => setShowPasswordDialog(false)}
        />
      )}
    </>
  );
}
