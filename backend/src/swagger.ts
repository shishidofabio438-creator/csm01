/**
 * Swagger/OpenAPI 文档配置
 */

export const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'Hospital CSM System API',
    version: '1.0.0',
    description: 'Hospital Customer Success Management System API Documentation',
    contact: {
      name: 'API Support',
      email: 'support@hospital.com',
    },
  },
  servers: [
    {
      url: 'http://localhost:3000',
      description: 'Development server',
    },
    {
      url: 'https://api.hospital.com',
      description: 'Production server',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          error: {
            type: 'string',
            description: 'Error message',
          },
          code: {
            type: 'string',
            description: 'Error code',
          },
          details: {
            type: 'object',
            description: 'Additional error details',
          },
        },
      },
      SuccessResponse: {
        type: 'object',
        properties: {
          success: {
            type: 'boolean',
            example: true,
          },
          data: {
            type: 'object',
            description: 'Response data',
          },
          message: {
            type: 'string',
            description: 'Success message',
          },
        },
      },
      PaginatedResponse: {
        type: 'object',
        properties: {
          data: {
            type: 'array',
            items: {
              type: 'object',
            },
          },
          pagination: {
            type: 'object',
            properties: {
              page: {
                type: 'integer',
              },
              limit: {
                type: 'integer',
              },
              total: {
                type: 'integer',
              },
              pages: {
                type: 'integer',
              },
            },
          },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
            description: 'User ID',
          },
          email: {
            type: 'string',
            format: 'email',
            description: 'User email',
          },
          name: {
            type: 'string',
            description: 'User name',
          },
          role: {
            type: 'string',
            enum: ['admin', 'manager', 'user'],
            description: 'User role',
          },
          createdAt: {
            type: 'string',
            format: 'date-time',
            description: 'Creation timestamp',
          },
        },
      },
      Hospital: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
            description: 'Hospital ID',
          },
          name: {
            type: 'string',
            description: 'Hospital name',
          },
          code: {
            type: 'string',
            description: 'Hospital code',
          },
          region: {
            type: 'string',
            description: 'Hospital region',
          },
          status: {
            type: 'string',
            enum: ['active', 'inactive'],
            description: 'Hospital status',
          },
        },
      },
    },
  },
  security: [
    {
      bearerAuth: [],
    },
  ],
  paths: {
    '/api/v1/health': {
      get: {
        tags: ['Health'],
        summary: 'Health check endpoint',
        description: 'Check if the API is running and healthy',
        responses: {
          '200': {
            description: 'API is healthy',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: {
                      type: 'string',
                      example: 'ok',
                    },
                    timestamp: {
                      type: 'string',
                      format: 'date-time',
                    },
                    version: {
                      type: 'string',
                      example: 'v1',
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/v1/auth/login': {
      post: {
        tags: ['Authentication'],
        summary: 'User login',
        description: 'Authenticate user and get JWT token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  email: {
                    type: 'string',
                    format: 'email',
                  },
                  password: {
                    type: 'string',
                    format: 'password',
                  },
                },
                required: ['email', 'password'],
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Login successful',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    token: {
                      type: 'string',
                      description: 'JWT token',
                    },
                    user: {
                      $ref: '#/components/schemas/User',
                    },
                  },
                },
              },
            },
          },
          '401': {
            description: 'Invalid credentials',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
          '429': {
            description: 'Too many login attempts',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/Error',
                },
              },
            },
          },
        },
      },
    },
    '/api/v1/hospitals': {
      get: {
        tags: ['Hospitals'],
        summary: 'Get all hospitals',
        description: 'Retrieve a list of all hospitals',
        parameters: [
          {
            name: 'page',
            in: 'query',
            schema: {
              type: 'integer',
              default: 1,
            },
          },
          {
            name: 'limit',
            in: 'query',
            schema: {
              type: 'integer',
              default: 10,
            },
          },
        ],
        responses: {
          '200': {
            description: 'List of hospitals',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/PaginatedResponse',
                },
              },
            },
          },
          '401': {
            description: 'Unauthorized',
          },
        },
        security: [
          {
            bearerAuth: [],
          },
        ],
      },
    },
  },
};

/**
 * API 端点文档
 */
export const apiEndpoints = [
  {
    method: 'GET',
    path: '/api/v1/health',
    description: '健康检查',
    auth: false,
  },
  {
    method: 'POST',
    path: '/api/v1/auth/login',
    description: '用户登录',
    auth: false,
    rateLimit: 'login',
  },
  {
    method: 'POST',
    path: '/api/v1/auth/register',
    description: '用户注册',
    auth: false,
    rateLimit: 'register',
  },
  {
    method: 'POST',
    path: '/api/v1/auth/logout',
    description: '用户登出',
    auth: true,
  },
  {
    method: 'GET',
    path: '/api/v1/hospitals',
    description: '获取医院列表',
    auth: true,
  },
  {
    method: 'GET',
    path: '/api/v1/hospitals/:id',
    description: '获取医院详情',
    auth: true,
  },
  {
    method: 'POST',
    path: '/api/v1/hospitals',
    description: '创建医院',
    auth: true,
  },
  {
    method: 'PUT',
    path: '/api/v1/hospitals/:id',
    description: '更新医院',
    auth: true,
  },
  {
    method: 'DELETE',
    path: '/api/v1/hospitals/:id',
    description: '删除医院',
    auth: true,
  },
  {
    method: 'GET',
    path: '/api/v1/modules',
    description: '获取模块列表',
    auth: true,
  },
  {
    method: 'GET',
    path: '/api/v1/operational-data',
    description: '获取运营数据',
    auth: true,
  },
  {
    method: 'POST',
    path: '/api/v1/operational-data',
    description: '创建运营数据',
    auth: true,
  },
  {
    method: 'GET',
    path: '/api/v1/users',
    description: '获取用户列表',
    auth: true,
  },
  {
    method: 'GET',
    path: '/api/v1/roles',
    description: '获取角色列表',
    auth: true,
  },
];
