// 全局拼音工具函数
import { pinyin } from 'pinyin-pro';

/**
 * 获取字符串的完整拼音（无声调）
 * @param str 中文字符串
 * @returns 完整拼音，如 "测试" -> "ceshi"
 */
export function getFullPinyin(str: string): string {
  return pinyin(str, { toneType: 'none', type: 'array' }).join('');
}

/**
 * 获取字符串的拼音首字母
 * @param str 中文字符串
 * @returns 拼音首字母，如 "测试" -> "cs"
 */
export function getPinyinInitials(str: string): string {
  return pinyin(str, { pattern: 'first', toneType: 'none', type: 'array' }).join('');
}

/**
 * 通用搜索函数 - 支持名称、完整拼音和拼音首字母搜索
 * @param items 要搜索的数组
 * @param query 搜索关键词
 * @param getSearchField 获取搜索字段的函数
 * @returns 过滤后的数组
 */
export function searchByPinyin<T>(
  items: T[],
  query: string,
  getSearchField: (item: T) => string
): T[] {
  if (!query.trim()) return items;

  const lowerQuery = query.toLowerCase();
  return items.filter(item => {
    const field = getSearchField(item);
    const nameMatch = field.toLowerCase().includes(lowerQuery);
    const fullPinyinMatch = getFullPinyin(field).toLowerCase().includes(lowerQuery);
    const initialsMatch = getPinyinInitials(field).toLowerCase().includes(lowerQuery);
    return nameMatch || fullPinyinMatch || initialsMatch;
  });
}

/**
 * 检查字符串是否匹配搜索词（支持拼音）
 * @param str 要检查的字符串
 * @param query 搜索关键词
 * @returns 是否匹配
 */
export function matchesPinyin(str: string, query: string): boolean {
  if (!query.trim()) return true;

  const lowerQuery = query.toLowerCase();
  const nameMatch = str.toLowerCase().includes(lowerQuery);
  const fullPinyinMatch = getFullPinyin(str).toLowerCase().includes(lowerQuery);
  const initialsMatch = getPinyinInitials(str).toLowerCase().includes(lowerQuery);
  return nameMatch || fullPinyinMatch || initialsMatch;
}
