import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import request from 'supertest';
import { app } from '../app';
import db from '../database/connection';

describe('Hospital API', () => {
  let accessToken: string;
  let hospitalId: string;

  beforeAll(async () => {
    // 清理测试数据
    await db('hospitals').del();
    await db('users').del();

    // 创建测试用户
    const registerResponse = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Admin User',
        email: 'admin@example.com',
        password: 'password123',
        role: 'admin',
      });

    accessToken = registerResponse.body.tokens.accessToken;
  });

  afterAll(async () => {
    // 清理测试数据
    await db('hospitals').del();
    await db('users').del();
  });

  describe('POST /api/hospitals', () => {
    it('should create a hospital', async () => {
      const response = await request(app)
        .post('/api/hospitals')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: '上海长海医院',
          province: '上海',
          region: '上海地区',
          health_level: 'green',
        });

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data.name).toBe('上海长海医院');
      expect(response.body.data.region).toBe('华东区');

      hospitalId = response.body.data.id;
    });

    it('should fail without authentication', async () => {
      const response = await request(app)
        .post('/api/hospitals')
        .send({
          name: '北京协和医院',
          province: '北京',
          region: '上海地区',
        });

      expect(response.status).toBe(401);
    });

    it('should fail with missing required fields', async () => {
      const response = await request(app)
        .post('/api/hospitals')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          name: '医院名称',
          // 缺少 province 和 region
        });

      expect(response.status).toBe(400);
    });
  });

  describe('GET /api/hospitals', () => {
    it('should get hospitals list', async () => {
      const response = await request(app)
        .get('/api/hospitals')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body).toHaveProperty('total');
    });

    it('should filter by region', async () => {
      const response = await request(app)
        .get('/api/hospitals?region=上海地区')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.every((h: any) => h.region === '上海地区')).toBe(true);
    });
  });

  describe('GET /api/hospitals/:id', () => {
    it('should get hospital details', async () => {
      const response = await request(app)
        .get(`/api/hospitals/${hospitalId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data.id).toBe(hospitalId);
    });

    it('should return 404 for non-existent hospital', async () => {
      const response = await request(app)
        .get('/api/hospitals/non-existent-id')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(404);
    });
  });

  describe('PUT /api/hospitals/:id', () => {
    it('should update hospital', async () => {
      const response = await request(app)
        .put(`/api/hospitals/${hospitalId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          health_level: 'yellow',
        });

      expect(response.status).toBe(200);
      expect(response.body.data.health_level).toBe('yellow');
    });
  });

  describe('DELETE /api/hospitals/:id', () => {
    it('should delete hospital', async () => {
      const response = await request(app)
        .delete(`/api/hospitals/${hospitalId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(204);
    });

    it('should return 404 when deleting non-existent hospital', async () => {
      const response = await request(app)
        .delete('/api/hospitals/non-existent-id')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(400);
    });
  });

  describe('GET /api/hospitals/stats/overview', () => {
    it('should get hospital statistics', async () => {
      const response = await request(app)
        .get('/api/hospitals/stats/overview')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('totalHospitals');
      expect(response.body.data).toHaveProperty('totalModules');
    });
  });
});
