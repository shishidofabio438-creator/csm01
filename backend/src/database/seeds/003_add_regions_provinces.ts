import type { Knex } from 'knex';
import { v4 as uuidv4 } from 'uuid';

export async function seed(knex: Knex): Promise<void> {
  // 检查是否已有数据
  const existingRegions = await knex('regions').count('* as count').first();
  if (existingRegions && Number(existingRegions.count) > 0) {
    console.log('Regions already exist, skipping seed...');
    return;
  }

  // 创建区域
  const regions = [
    { id: uuidv4(), name: '南区', description: '华南、西南地区', sort_order: 1 },
    { id: uuidv4(), name: '北区', description: '华北、西北地区', sort_order: 2 },
    { id: uuidv4(), name: '上海地区', description: '华东地区', sort_order: 3 },
    { id: uuidv4(), name: '杭州地区', description: '浙江、福建、江西', sort_order: 4 },
  ];

  await knex('regions').insert(regions.map(r => ({
    ...r,
    is_active: true,
    created_at: new Date(),
    updated_at: new Date(),
  })));

  // 创建区域ID映射
  const regionMap: Record<string, string> = {};
  regions.forEach(r => { regionMap[r.name] = r.id; });

  // 省份数据
  const provinces = [
    // 南区
    { name: '湖南', pinyin: 'hunan', type: 'domestic', region: '南区', sort_order: 1 },
    { name: '云南', pinyin: 'yunnan', type: 'domestic', region: '南区', sort_order: 2 },
    { name: '贵州', pinyin: 'guizhou', type: 'domestic', region: '南区', sort_order: 3 },
    { name: '四川', pinyin: 'sichuan', type: 'domestic', region: '南区', sort_order: 4 },
    { name: '西藏', pinyin: 'xizang', type: 'domestic', region: '南区', sort_order: 5 },
    { name: '重庆', pinyin: 'chongqing', type: 'domestic', region: '南区', sort_order: 6 },
    { name: '广东', pinyin: 'guangdong', type: 'domestic', region: '南区', sort_order: 7 },
    { name: '广西', pinyin: 'guangxi', type: 'domestic', region: '南区', sort_order: 8 },
    { name: '香港', pinyin: 'xianggang', type: 'domestic', region: '南区', sort_order: 9 },
    { name: '台湾', pinyin: 'taiwan', type: 'domestic', region: '南区', sort_order: 10 },
    { name: '海南', pinyin: 'hainan', type: 'domestic', region: '南区', sort_order: 11 },
    { name: '澳门', pinyin: 'aomen', type: 'domestic', region: '南区', sort_order: 12 },
    // 北区
    { name: '山东', pinyin: 'shandong', type: 'domestic', region: '北区', sort_order: 1 },
    { name: '陕西', pinyin: 'shanxi', type: 'domestic', region: '北区', sort_order: 2 },
    { name: '山西', pinyin: 'shanxi2', type: 'domestic', region: '北区', sort_order: 3 },
    { name: '宁夏', pinyin: 'ningxia', type: 'domestic', region: '北区', sort_order: 4 },
    { name: '甘肃', pinyin: 'gansu', type: 'domestic', region: '北区', sort_order: 5 },
    { name: '新疆', pinyin: 'xinjiang', type: 'domestic', region: '北区', sort_order: 6 },
    { name: '青海', pinyin: 'qinghai', type: 'domestic', region: '北区', sort_order: 7 },
    { name: '天津', pinyin: 'tianjin', type: 'domestic', region: '北区', sort_order: 8 },
    { name: '河北', pinyin: 'hebei', type: 'domestic', region: '北区', sort_order: 9 },
    { name: '内蒙古', pinyin: 'neimenggu', type: 'domestic', region: '北区', sort_order: 10 },
    // 上海地区
    { name: '上海', pinyin: 'shanghai', type: 'domestic', region: '上海地区', sort_order: 1 },
    { name: '安徽', pinyin: 'anhui', type: 'domestic', region: '上海地区', sort_order: 2 },
    { name: '江苏', pinyin: 'jiangsu', type: 'domestic', region: '上海地区', sort_order: 3 },
    { name: '湖北', pinyin: 'hubei', type: 'domestic', region: '上海地区', sort_order: 4 },
    { name: '河南', pinyin: 'henan', type: 'domestic', region: '上海地区', sort_order: 5 },
    { name: '北京', pinyin: 'beijing', type: 'domestic', region: '上海地区', sort_order: 6 },
    { name: '辽宁', pinyin: 'liaoning', type: 'domestic', region: '上海地区', sort_order: 7 },
    { name: '吉林', pinyin: 'jilin', type: 'domestic', region: '上海地区', sort_order: 8 },
    { name: '黑龙江', pinyin: 'heilongjiang', type: 'domestic', region: '上海地区', sort_order: 9 },
    // 杭州地区
    { name: '浙江', pinyin: 'zhejiang', type: 'domestic', region: '杭州地区', sort_order: 1 },
    { name: '福建', pinyin: 'fujian', type: 'domestic', region: '杭州地区', sort_order: 2 },
    { name: '江西', pinyin: 'jiangxi', type: 'domestic', region: '杭州地区', sort_order: 3 },
    // 海外国家
    { name: '墨西哥', pinyin: 'moxige', type: 'overseas', region: null, sort_order: 1 },
    { name: '美国', pinyin: 'meiguo', type: 'overseas', region: null, sort_order: 2 },
    { name: '日本', pinyin: 'riben', type: 'overseas', region: null, sort_order: 3 },
    { name: '韩国', pinyin: 'hanguo', type: 'overseas', region: null, sort_order: 4 },
    { name: '新加坡', pinyin: 'xinjiapo', type: 'overseas', region: null, sort_order: 5 },
    { name: '德国', pinyin: 'deguo', type: 'overseas', region: null, sort_order: 6 },
    { name: '英国', pinyin: 'yingguo', type: 'overseas', region: null, sort_order: 7 },
    { name: '澳大利亚', pinyin: 'aodaliya', type: 'overseas', region: null, sort_order: 8 },
  ];

  await knex('provinces').insert(provinces.map(p => ({
    id: uuidv4(),
    name: p.name,
    pinyin: p.pinyin,
    type: p.type,
    region_id: p.region ? regionMap[p.region] : null,
    sort_order: p.sort_order,
    is_active: true,
    created_at: new Date(),
    updated_at: new Date(),
  })));

  console.log(`Inserted ${regions.length} regions and ${provinces.length} provinces`);
}
