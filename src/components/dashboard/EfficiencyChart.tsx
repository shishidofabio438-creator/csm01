import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const data = [
  { name: "李华", customers: 28, tasks: 156, efficiency: 92 },
  { name: "陈强", customers: 32, tasks: 189, efficiency: 88 },
  { name: "王敏", customers: 24, tasks: 134, efficiency: 95 },
  { name: "张伟", customers: 30, tasks: 167, efficiency: 85 },
  { name: "刘芳", customers: 26, tasks: 145, efficiency: 90 },
];

export function EfficiencyChart() {
  return (
    <div className="bg-card rounded-xl border border-border/50 shadow-sm p-6 animate-fade-in">
      <h3 className="text-lg font-semibold mb-4">团队人效对比</h3>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis 
              dataKey="name" 
              axisLine={false} 
              tickLine={false}
              tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
            />
            <YAxis 
              axisLine={false} 
              tickLine={false}
              tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
            />
            <Tooltip
              contentStyle={{ 
                backgroundColor: "hsl(var(--card))", 
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
                boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)"
              }}
              formatter={(value: number, name: string) => {
                const labels: Record<string, string> = {
                  customers: "客户数",
                  efficiency: "效率分"
                };
                return [value, labels[name] || name];
              }}
            />
            <Bar dataKey="customers" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
            <Bar dataKey="efficiency" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
