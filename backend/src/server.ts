import { app, logger } from './app.js';
import db from './database/connection.js';

const PORT = parseInt(process.env.PORT || '3000', 10);

async function startServer() {
  try {
    // 测试数据库连接
    try {
      await db.raw('SELECT 1');
      logger.info('Database connection successful');
    } catch (dbError) {
      logger.warn('Database connection failed, continuing without database:', dbError);
    }

    // 启动服务器 - 监听所有网络接口以支持局域网访问
    app.listen(PORT, '0.0.0.0', () => {
      logger.info(`Server is running on port ${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
      logger.info(`Accessible at: http://0.0.0.0:${PORT}`);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
