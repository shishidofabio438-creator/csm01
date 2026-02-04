/**
 * Service Worker 脚本
 * 用于支持离线访问和缓存管理
 */

const CACHE_NAME = 'hospital-csm-v1';
const RUNTIME_CACHE = 'hospital-csm-runtime-v1';
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
];

/**
 * 安装事件 - 缓存静态资源
 */
self.addEventListener('install', (event: ExtendedInstallEvent) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[Service Worker] 缓存静态资源');
      return cache.addAll(STATIC_ASSETS);
    })
  );
  self.skipWaiting();
});

/**
 * 激活事件 - 清理旧缓存
 */
self.addEventListener('activate', (event: ExtendedActivateEvent) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME && cacheName !== RUNTIME_CACHE) {
            console.log('[Service Worker] 删除旧缓存:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

/**
 * 获取事件 - 实现缓存策略
 */
self.addEventListener('fetch', (event: ExtendedFetchEvent) => {
  const { request } = event;
  const url = new URL(request.url);

  // 跳过非 GET 请求
  if (request.method !== 'GET') {
    return;
  }

  // 跳过 API 请求（除了特定的可缓存 API）
  if (url.pathname.startsWith('/api/')) {
    // 缓存 GET API 响应
    if (request.method === 'GET') {
      event.respondWith(
        caches.open(RUNTIME_CACHE).then((cache) => {
          return fetch(request)
            .then((response) => {
              // 缓存成功的响应
              if (response.status === 200) {
                cache.put(request, response.clone());
              }
              return response;
            })
            .catch(() => {
              // 网络失败时返回缓存
              return cache.match(request).then((cachedResponse) => {
                if (cachedResponse) {
                  return cachedResponse;
                }
                // 返回离线页面
                return caches.match('/offline.html');
              });
            });
        })
      );
      return;
    }
  }

  // 对于静态资源，使用缓存优先策略
  event.respondWith(
    caches.match(request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(request)
        .then((response) => {
          // 缓存成功的响应
          if (response.status === 200) {
            const cache = caches.open(CACHE_NAME);
            cache.then((c) => c.put(request, response.clone()));
          }
          return response;
        })
        .catch(() => {
          // 返回离线页面
          return caches.match('/offline.html');
        });
    })
  );
});

/**
 * 处理消息事件 - 支持客户端通信
 */
self.addEventListener('message', (event: ExtendedMessageEvent) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }

  if (event.data && event.data.type === 'CLEAR_CACHE') {
    caches.delete(RUNTIME_CACHE).then(() => {
      console.log('[Service Worker] 已清除运行时缓存');
    });
  }
});

// TypeScript 类型定义
interface ExtendedInstallEvent extends ExtendEvent {
  waitUntil(promise: Promise<any>): void;
}

interface ExtendedActivateEvent extends ExtendEvent {
  waitUntil(promise: Promise<any>): void;
}

interface ExtendedFetchEvent extends FetchEvent {
  respondWith(response: Response | Promise<Response>): void;
}

interface ExtendedMessageEvent extends ExtendableMessageEvent {
  data: {
    type: string;
    [key: string]: any;
  };
}

interface ExtendEvent extends Event {
  waitUntil(promise: Promise<any>): void;
}

declare const self: ServiceWorkerGlobalScope;
