import { Module, Global, OnModuleInit, Logger, Inject } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CACHE_MANAGER, CacheModule } from '@nestjs/cache-manager';
import * as redisStore from 'cache-manager-ioredis-yet';
import { DataSource } from 'typeorm';
import type { Cache } from 'cache-manager';

@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),

    // PostgreSQL (TypeORM)
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres',
        host: config.get<string>('DB_HOST'),
        port: config.get<number>('DB_PORT'),
        username: config.get<string>('DB_USER'),
        password: config.get<string>('DB_PASS'),
        database: config.get<string>('DB_NAME'),
        autoLoadEntities: true,
        synchronize: true,
      }),
    }),

    // Redis
    CacheModule.registerAsync({
      isGlobal: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        store: redisStore,
        host: config.get<string>('REDIS_HOST'),
        port: config.get<number>('REDIS_PORT'),
      }),
    }),
  ],
  exports: [],
})
export class CommonModule implements OnModuleInit {
  private readonly logger = new Logger(CommonModule.name);

  constructor(
    private readonly dataSource: DataSource,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
  ) {}

  async onModuleInit() {
    try {
      this.logger.log('✅ Database connection should be established ');

      const testKey = 'redis:test';
      await this.cacheManager.set(testKey, 'ok', 10);
      const result = await this.cacheManager.get(testKey);
      if (result === 'ok') {
        this.logger.log('✅ Redis connected');
      } else {
        this.logger.error('❌ Redis connection failed');
      }
    } catch (error) {
      this.logger.error('❌ Connection error', error);
    }
  }
}
