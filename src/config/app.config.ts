import { registerAs } from '@nestjs/config';

export default registerAs('app', () => ({
  port: parseInt(process.env.PORT ?? '3000', 10),
  jwt: {
    secret: process.env.JWT_SECRET ?? 'super-secret-key-change-in-production',
    expiresIn: (process.env.JWT_EXPIRES_IN ?? '1d') as any,
  },
  paystack: {
    secretKey: process.env.PAYSTACK_SECRET_KEY,
    baseUrl: 'https://api.paystack.co',
  },
  uploads: {
    dest: process.env.UPLOAD_DEST ?? './uploads',
  },
}));
