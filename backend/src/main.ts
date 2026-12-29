import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { normalizeOrigin, parseAllowedOrigins } from './config/env.validation';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableShutdownHooks();

  // Security headers (X-Content-Type-Options, X-Frame-Options, CSP, etc.)
  app.use(helmet());

  // Strict CORS: token dikirim via Authorization header (bukan cookie), memitigasi CSRF
  const allowedOrigins = parseAllowedOrigins(process.env.FRONTEND_URL);
  app.enableCors({
    origin: (origin, callback) => {
      // Izinkan request tanpa header Origin (health check, curl, server-to-server)
      if (!origin) {
        return callback(null, true);
      }
      if (allowedOrigins.includes(normalizeOrigin(origin))) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: false,
  });

  app.setGlobalPrefix('api');

  // Validasi DTO global & strip field tak dikenal (mitigasi mass-assignment & injection)
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const port = Number(process.env.PORT) || 3000;
  const host = process.env.HOST || '0.0.0.0';
  await app.listen(port, host);
  console.log(`PLAYANG Backend listening on http://${host}:${port}/api`);
}

bootstrap();
