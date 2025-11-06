import Redis from 'ioredis';

// Use REDIS_URL from environment or fallback to default
// const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

// const redis = new Redis(redisUrl, {
//   retryDelayOnFailover: 100,
//   maxRetriesPerRequest: 3,
//   lazyConnect: false, // Connect immediately
//   keepAlive: 30000,
//   connectTimeout: 10000,
//   commandTimeout: 5000,
// });

// // Handle Redis events
// redis.on('connect', () => {
//   console.log('🏓 Redis connected successfully');
// });



// redis.on('error', (error) => {
//   console.error('❌ Redis connection error:', error);
// });

// redis.on('close', () => {
//   console.log('🔌 Redis connection closed');
// });

// redis.on('reconnecting', () => {
//   console.log('🔄 Redis reconnecting...');
// });

// // Test connection on startup
// redis.ping().then(() => {
//   console.log('🏓 Redis ping successful');
// }).catch((error) => {
//   console.error('❌ Redis ping failed:', error);
// });

// export default redis; 