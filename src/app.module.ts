import { Module } from '@nestjs/common';
import { ConfigModule, ConfigType } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { APP_GUARD } from '@nestjs/core';
import { Pool } from 'pg';
import appConfig from './config/app.config';
import databaseConfig from './config/database.config';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { CategoriesModule } from './categories/categories.module';
import { ProductsModule } from './products/products.module';
import { CartModule } from './cart/cart.module';
import { OrdersModule } from './orders/orders.module';
import { PaymentsModule } from './payments/payments.module';
import { ReviewsModule } from './reviews/reviews.module';
import { UploadsModule } from './uploads/uploads.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, databaseConfig],
    }),
    TypeOrmModule.forRootAsync({
      inject: [databaseConfig.KEY],
      useFactory: async (dbConfig: ConfigType<typeof databaseConfig>) => {
        const isNeon = !!dbConfig.url;

        if (isNeon && dbConfig.schema !== 'public') {
          const pool = new Pool({ connectionString: dbConfig.url });
          await pool.query(`CREATE SCHEMA IF NOT EXISTS "${dbConfig.schema}"`);
          await pool.end();
        }

        const config: any = {
          type: dbConfig.type,
          autoLoadEntities: dbConfig.autoLoadEntities,
          synchronize: dbConfig.synchronize,
        };

        if (isNeon) {
          config.url = dbConfig.url;
        } else {
          config.host = dbConfig.host;
          config.port = dbConfig.port;
          config.username = dbConfig.username;
          config.password = dbConfig.password;
          config.database = dbConfig.database;
        }

        if (dbConfig.schema !== 'public') {
          config.schema = dbConfig.schema;
        }

        return config;
      },
    }),
    AuthModule,
    UsersModule,
    CategoriesModule,
    ProductsModule,
    CartModule,
    OrdersModule,
    PaymentsModule,
    ReviewsModule,
    UploadsModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AppModule {}
