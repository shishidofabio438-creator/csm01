#!/bin/bash

# 数据完整性检查脚本
# 检查数据库中的关键数据是否完整

echo "=========================================="
echo "数据完整性检查"
echo "=========================================="

# 数据库连接信息
DB_USER="root"
DB_NAME="hospital_db"

echo ""
echo "1. 检查用户数据..."
USER_COUNT=$(mysql -u $DB_USER $DB_NAME -N -e "SELECT COUNT(*) FROM users;")
echo "   用户数量: $USER_COUNT"
if [ "$USER_COUNT" -eq "0" ]; then
    echo "   ❌ 警告: 没有用户数据!"
else
    echo "   ✅ 用户数据正常"
fi

echo ""
echo "2. 检查角色数据..."
ROLE_COUNT=$(mysql -u $DB_USER $DB_NAME -N -e "SELECT COUNT(*) FROM roles;")
echo "   角色数量: $ROLE_COUNT"
EXPECTED_ROLES="admin manager csm faq_reviewer"
for role in $EXPECTED_ROLES; do
    EXISTS=$(mysql -u $DB_USER $DB_NAME -N -e "SELECT COUNT(*) FROM roles WHERE name='$role';")
    if [ "$EXISTS" -eq "0" ]; then
        echo "   ❌ 缺少角色: $role"
    else
        echo "   ✅ 角色存在: $role"
    fi
done

echo ""
echo "3. 检查用户角色分配..."
USER_ROLE_COUNT=$(mysql -u $DB_USER $DB_NAME -N -e "SELECT COUNT(*) FROM user_roles;")
echo "   用户角色分配数量: $USER_ROLE_COUNT"
if [ "$USER_ROLE_COUNT" -eq "0" ]; then
    echo "   ❌ 警告: 没有用户角色分配!"
else
    echo "   ✅ 用户角色分配正常"
fi

echo ""
echo "4. 检查角色权限配置..."
PERMISSION_COUNT=$(mysql -u $DB_USER $DB_NAME -N -e "SELECT COUNT(*) FROM role_permissions;")
echo "   权限配置数量: $PERMISSION_COUNT"
if [ "$PERMISSION_COUNT" -eq "0" ]; then
    echo "   ❌ 警告: 没有角色权限配置! 菜单将无法正常显示"
    echo "   建议运行: cd backend && npm run db:seed"
else
    # 检查每个角色是否有权限
    for role in $EXPECTED_ROLES; do
        ROLE_PERM_COUNT=$(mysql -u $DB_USER $DB_NAME -N -e "
            SELECT COUNT(*) FROM role_permissions rp
            JOIN roles r ON rp.role_id = r.id
            WHERE r.name='$role';
        ")
        if [ "$ROLE_PERM_COUNT" -eq "0" ]; then
            echo "   ❌ 角色 $role 没有权限配置"
        else
            echo "   ✅ 角色 $role 有 $ROLE_PERM_COUNT 个权限"
        fi
    done
fi

echo ""
echo "5. 检查医院数据..."
HOSPITAL_COUNT=$(mysql -u $DB_USER $DB_NAME -N -e "SELECT COUNT(*) FROM hospitals;")
echo "   医院数量: $HOSPITAL_COUNT"

echo ""
echo "6. 检查模块数据..."
MODULE_COUNT=$(mysql -u $DB_USER $DB_NAME -N -e "SELECT COUNT(*) FROM modules;")
echo "   模块数量: $MODULE_COUNT"
if [ "$MODULE_COUNT" -eq "0" ] && [ "$HOSPITAL_COUNT" -gt "0" ]; then
    echo "   ⚠️  警告: 有医院但没有模块数据，医院状态将显示为'未运营'"
fi

echo ""
echo "7. 检查运营状态配置..."
STATUS_COUNT=$(mysql -u $DB_USER $DB_NAME -N -e "SELECT COUNT(*) FROM operation_statuses;")
echo "   运营状态数量: $STATUS_COUNT"
# 检查是否有"部分运营中"状态
PARTIAL_STATUS=$(mysql -u $DB_USER $DB_NAME -N -e "SELECT COUNT(*) FROM operation_statuses WHERE value='部分运营中';")
if [ "$PARTIAL_STATUS" -eq "0" ]; then
    echo "   ⚠️  缺少'部分运营中'状态"
else
    echo "   ✅ '部分运营中'状态存在"
fi

echo ""
echo "=========================================="
echo "检查完成"
echo "=========================================="
