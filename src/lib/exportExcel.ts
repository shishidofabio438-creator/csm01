// Excel导出工具

export interface ExportColumn {
  key: string;
  header: string;
  transform?: (value: any, row: any) => string;
}

/**
 * 将数据导出为Excel (CSV格式，兼容Excel)
 * @param data 要导出的数据数组
 * @param columns 列定义
 * @param filename 文件名（不含扩展名）
 */
export function exportToExcel<T extends Record<string, any>>(
  data: T[],
  columns: ExportColumn[],
  filename: string
): void {
  // 添加BOM以支持中文
  const BOM = '\uFEFF';
  
  // 生成表头
  const headers = columns.map(col => escapeCSV(col.header));
  
  // 生成数据行
  const rows = data.map(row => {
    return columns.map(col => {
      const value = row[col.key];
      const transformed = col.transform ? col.transform(value, row) : value;
      return escapeCSV(String(transformed ?? ''));
    });
  });
  
  // 组合CSV内容
  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.join(','))
  ].join('\n');
  
  // 创建Blob并下载
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}_${formatDate(new Date())}.csv`);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  URL.revokeObjectURL(url);
}

/**
 * 转义CSV字段中的特殊字符
 */
function escapeCSV(value: string): string {
  // 如果包含逗号、引号或换行符，需要用引号包裹
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    // 将引号替换为两个引号
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * 格式化日期为 YYYYMMDD
 */
function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}${month}${day}`;
}
