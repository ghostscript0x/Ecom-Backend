import { registerAs } from '@nestjs/config';

export default registerAs('database', () => {
  const isNeon = !!process.env.DATABASE_URL;
  return {
    type: 'postgres' as const,
    url: process.env.DATABASE_URL,
    host: process.env.DB_HOST ?? 'localhost',
    port: parseInt(process.env.DB_PORT ?? '5432', 10),
    username: process.env.DB_USERNAME ?? 'postgres',
    password: process.env.DB_PASSWORD ?? 'postgres',
    database: process.env.DB_NAME ?? 'ecom_backend',
    schema: process.env.DB_SCHEMA ?? (isNeon ? 'ecom' : 'public'),
    autoLoadEntities: true,
    synchronize: process.env.NODE_ENV !== 'production',
  };
});
