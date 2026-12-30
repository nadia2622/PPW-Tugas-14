import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './bootstrap';

type ServerlessHandler = (req: unknown, res: unknown) => unknown;

let cachedHandlerPromise: Promise<ServerlessHandler> | null = null;

async function getServerlessHandler(): Promise<ServerlessHandler> {
  if (!cachedHandlerPromise) {
    cachedHandlerPromise = (async () => {
      const app = await NestFactory.create(AppModule);
      configureApp(app);
      await app.init();
      return app.getHttpAdapter().getInstance() as ServerlessHandler;
    })().catch((err) => {
      // Reset cache bila init gagal agar request berikutnya mencoba ulang
      cachedHandlerPromise = null;
      throw err;
    });
  }
  return cachedHandlerPromise;
}

export default async function handler(req: unknown, res: unknown) {
  const expressApp = await getServerlessHandler();
  return expressApp(req, res);
}
