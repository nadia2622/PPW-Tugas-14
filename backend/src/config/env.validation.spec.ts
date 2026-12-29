import { ConfigService } from '@nestjs/config';
import {
  getRequiredJwtSecret,
  normalizeOrigin,
  parseAllowedOrigins,
  validateEnv,
} from './env.validation';

describe('env.validation', () => {
  const originalNodeEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
  });

  it('normalizes origins by trimming whitespace and trailing slashes', () => {
    expect(normalizeOrigin('  https://playang.vercel.app///  ')).toBe(
      'https://playang.vercel.app',
    );
  });

  it('parses comma-separated FRONTEND_URL origins', () => {
    expect(
      parseAllowedOrigins('https://a.vercel.app/, https://b.netlify.app'),
    ).toEqual(['https://a.vercel.app', 'https://b.netlify.app']);
  });

  it('falls back to localhost only outside production', () => {
    process.env.NODE_ENV = 'development';
    expect(parseAllowedOrigins('')).toEqual(['http://localhost:5173']);

    process.env.NODE_ENV = 'production';
    expect(parseAllowedOrigins('')).toEqual([]);
  });

  it('throws when JWT_SECRET is missing', () => {
    const mockConfig = new ConfigService({});
    expect(() => getRequiredJwtSecret(mockConfig)).toThrow(/JWT_SECRET/);
    expect(() => validateEnv({ NODE_ENV: 'development' })).toThrow(/JWT_SECRET/);
  });

  it('rejects weak or placeholder JWT_SECRET in production', () => {
    expect(() =>
      validateEnv({
        NODE_ENV: 'production',
        JWT_SECRET: 'playang-super-secret-jwt-key-change-in-production',
        DATABASE_URL: 'postgresql://user:pass@host:5432/db',
      }),
    ).toThrow(/placeholder|minimal 16/i);
  });

  it('rejects missing database configuration in production', () => {
    expect(() =>
      validateEnv({
        NODE_ENV: 'production',
        JWT_SECRET: 'a-very-strong-random-production-secret-123',
      }),
    ).toThrow(/DATABASE_URL/);
  });

  it('accepts valid production configuration with DATABASE_URL', () => {
    const env = {
      NODE_ENV: 'production',
      JWT_SECRET: 'a-very-strong-random-production-secret-123',
      DATABASE_URL: 'postgresql://user:pass@host:5432/db?sslmode=require',
      FRONTEND_URL: 'https://playang.vercel.app',
      PORT: '10000',
    };
    expect(validateEnv(env)).toBe(env);
  });

  it('rejects invalid PORT values', () => {
    expect(() =>
      validateEnv({
        NODE_ENV: 'development',
        JWT_SECRET: 'dev-secret-key',
        PORT: 'abc',
      }),
    ).toThrow(/PORT/);
  });
});
