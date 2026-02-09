import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { apiClient } from "@/services/api";

type TimeRange = "1M" | "6M" | "12W";

const timeRanges: { value: TimeRange; label: string }[] = [
  { value: "1M", label: "近1月" },
  { value: "6M", label: "近6月" },
  { value: "12W", label: "近12周" },
];

const lineColors = {
  预问诊: "hsl(var(--chart-1))",
  分导诊: "hsl(var(--chart-2))",
  智慧检验: "hsl(var(--chart-3))",
  门诊病历生成: "hsl(var(--chart-4))",
  住院病历质控: "hsl(var(--chart-5))",
};

export function TrendChart() {
  const [timeRange, setTimeRange] = useState<TimeRange>("1M");
  const [trendData, setTrendData] = useState<any[]>([]);

  useEffect(() => {
    const loadTrendData = async () => {
      try {
        const data = await apiClient.get('/operational-data/trends');
        if (data && Array.isArray(data)) {
          setTrendData(data);
        }
      } catch {
        // API不可用时保持空数组
      }
    };
    loadTrendData();
  }, []);

  return (
    <div className="bg-card rounded-xl border border-border/50 shadow-sm p-5 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
        <h3 className="text-base font-semibold">核心产品使用趋势</h3>
        <div className="flex gap-1 bg-muted rounded-lg p-1">
          {timeRanges.map((range) => (
            <button
              key={range.value}
              onClick={() => setTimeRange(range.value)}
              className={cn(
                "px-3 py-1.5 text-xs font-medium rounded-md transition-colors",
                timeRange === range.value
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {range.label}
            </button>
          ))}
        </div>
      </div>
      
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={trendData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
            <XAxis 
              dataKey="date" 
              axisLine={false} 
              tickLine={false}
              tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
              tickMargin={10}
            />
            <YAxis 
              axisLine={false} 
              tickLine={false}
              tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
              tickFormatter={(value) => value >= 1000 ? `${(value / 1000).toFixed(0)}k` : value}
            />
            <Tooltip
              contentStyle={{ 
                backgroundColor: "hsl(var(--card))", 
                border: "1px solid hsl(var(--border))",
                borderRadius: "8px",
                boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
                fontSize: "12px"
              }}
              formatter={(value: number) => [value.toLocaleString(), ""]}
            />
            <Legend 
              verticalAlign="bottom" 
              height={36}
              iconType="circle"
              iconSize={8}
              formatter={(value) => (
                <span className="text-xs text-muted-foreground">{value}</span>
              )}
            />
            {Object.entries(lineColors).map(([key, color]) => (
              <Line
                key={key}
                type="monotone"
                dataKey={key}
                stroke={color}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, strokeWidth: 0 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
