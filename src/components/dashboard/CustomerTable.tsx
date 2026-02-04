import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { MoreHorizontal, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useState } from "react";

interface Customer {
  id: string;
  name: string;
  company: string;
  email: string;
  status: "健康" | "风险" | "流失风险";
  mrr: number;
  csm: string;
  lastContact: string;
}

const customers: Customer[] = [
  { id: "1", name: "张明", company: "科技创新有限公司", email: "zhang@tech.com", status: "健康", mrr: 15000, csm: "李华", lastContact: "2天前" },
  { id: "2", name: "王芳", company: "数据智能科技", email: "wang@data.com", status: "风险", mrr: 28000, csm: "陈强", lastContact: "5天前" },
  { id: "3", name: "刘伟", company: "云计算服务商", email: "liu@cloud.com", status: "健康", mrr: 42000, csm: "李华", lastContact: "1天前" },
  { id: "4", name: "陈静", company: "电商平台集团", email: "chen@ecom.com", status: "流失风险", mrr: 18500, csm: "王敏", lastContact: "10天前" },
  { id: "5", name: "赵强", company: "金融科技公司", email: "zhao@fintech.com", status: "健康", mrr: 56000, csm: "陈强", lastContact: "3天前" },
];

const statusColors = {
  "健康": "bg-success/10 text-success border-success/20",
  "风险": "bg-warning/10 text-warning border-warning/20",
  "流失风险": "bg-destructive/10 text-destructive border-destructive/20",
};

export function CustomerTable() {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredCustomers = customers.filter(
    customer => 
      customer.name.includes(searchTerm) || 
      customer.company.includes(searchTerm) ||
      customer.email.includes(searchTerm)
  );

  return (
    <div className="bg-card rounded-xl border border-border/50 shadow-sm animate-fade-in">
      <div className="p-6 border-b border-border">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">客户列表</h2>
            <p className="text-sm text-muted-foreground">管理和追踪所有客户状态</p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="搜索客户..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border">
              <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">客户</th>
              <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">状态</th>
              <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">MRR</th>
              <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">客户成功经理</th>
              <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground">最近联系</th>
              <th className="text-left py-4 px-6 text-sm font-medium text-muted-foreground"></th>
            </tr>
          </thead>
          <tbody>
            {filteredCustomers.map((customer) => (
              <tr key={customer.id} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                <td className="py-4 px-6">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback className="bg-primary/10 text-primary text-sm font-medium">
                        {customer.name.slice(0, 2)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">{customer.name}</p>
                      <p className="text-sm text-muted-foreground">{customer.company}</p>
                    </div>
                  </div>
                </td>
                <td className="py-4 px-6">
                  <Badge variant="outline" className={statusColors[customer.status]}>
                    {customer.status}
                  </Badge>
                </td>
                <td className="py-4 px-6 font-medium">¥{customer.mrr.toLocaleString()}</td>
                <td className="py-4 px-6 text-muted-foreground">{customer.csm}</td>
                <td className="py-4 px-6 text-muted-foreground">{customer.lastContact}</td>
                <td className="py-4 px-6">
                  <Button variant="ghost" size="icon">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
