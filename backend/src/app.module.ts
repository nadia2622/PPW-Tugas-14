import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { CharactersModule } from './characters/characters.module';
import { validateEnv } from './config/env.validation';
import { buildTypeOrmOptions } from './database/db-config';
import { HealthController } from './health/health.controller';
import { UsersModule } from './users/users.module';
import { AiModule } from './ai/ai.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        buildTypeOrmOptions({
          NODE_ENV: config.get<string>('NODE_ENV'),
          DATABASE_URL: config.get<string>('DATABASE_URL'),
          DB_HOST: config.get<string>('DB_HOST'),
          DB_PORT: config.get<string>('DB_PORT'),
          DB_USER: config.get<string>('DB_USER'),
          DB_PASSWORD: config.get<string>('DB_PASSWORD'),
          DB_NAME: config.get<string>('DB_NAME'),
          DB_SCHEMA: config.get<string>('DB_SCHEMA'),
          DB_SSL: config.get<string>('DB_SSL'),
          DB_SSL_REJECT_UNAUTHORIZED: config.get<string>('DB_SSL_REJECT_UNAUTHORIZED'),
          DB_SYNC: config.get<string>('DB_SYNC'),
        }),
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 60,
      },
    ]),
    UsersModule,
    AuthModule,
    CharactersModule,
    AiModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
