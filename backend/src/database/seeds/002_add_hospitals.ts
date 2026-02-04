import type { Knex } from 'knex';
import { v4 as uuidv4 } from 'uuid';

export async function seed(knex: Knex): Promise<void> {
  // 检查是否已有医院数据
  const existingHospitals = await knex('hospitals').count('* as count').first();
  if (existingHospitals && Number(existingHospitals.count) > 0) {
    console.log('Hospitals already exist, skipping seed...');
    return;
  }

  // 医院数据
  const hospitals = [
    { name: '上海长海医院', province: '上海', region: '上海地区', health_level: 'green' },
    { name: '北京协和医院', province: '北京', region: '上海地区', health_level: 'green' },
    { name: '广州中山大学附属第一医院', province: '广东', region: '南区', health_level: 'yellow' },
    { name: '深圳市人民医院', province: '广东', region: '南区', health_level: 'green' },
    { name: '杭州市第一人民医院', province: '浙江', region: '杭州地区', health_level: 'green' },
    { name: '成都华西医院', province: '四川', region: '南区', health_level: 'yellow' },
    { name: '武汉同济医院', province: '湖北', region: '上海地区', health_level: 'green' },
    { name: '南京鼓楼医院', province: '江苏', region: '上海地区', health_level: 'green' },
    { name: '西安交大一附院', province: '陕西', region: '北区', health_level: 'red' },
    { name: '重庆医科大学附属第一医院', province: '重庆', region: '南区', health_level: 'green' },
    { name: '天津医科大学总医院', province: '天津', region: '北区', health_level: 'green' },
    { name: '郑州大学第一附属医院', province: '河南', region: '上海地区', health_level: 'yellow' },
    { name: '沈阳盛京医院', province: '辽宁', region: '上海地区', health_level: 'green' },
  ];

  // 插入医院数据
  const hospitalRecords = hospitals.map((hospital, index) => ({
    id: uuidv4(),
    name: hospital.name,
    province: hospital.province,
    region: hospital.region,
    health_level: hospital.health_level,
    created_at: new Date(),
    updated_at: new Date(),
  }));

  await knex('hospitals').insert(hospitalRecords);

  console.log(`Inserted ${hospitalRecords.length} hospitals`);
}
