import { ConfigService } from '@nestjs/config';

const INSECURE_PLACEHOLDER_SECRETS = new Set([
  'playang-super-secret-jwt-key-change-in-production',
  'change-me',
  'secret',
]);

export function parseBoolean(value: unknown, defaultValue = false): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value !== 'string') return defaultValue;
  const normalized = value.trim().toLowerCase();
  if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
  if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
  return defaultValue;
}

export function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, '');
}

export function parseAllowedOrigins(raw?: string): string[] {
  const isProduction = process.env.NODE_ENV === 'production';
  const list = (raw || '')
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);

  if (list.length > 0) {
    return list;
  }

  return isProduction ? [] : ['http://localhost:5173'];
}

export function getRequiredJwtSecret(config: ConfigService): string {
  const secret = config.get<string>('JWT_SECRET')?.trim();
  if (!secret) {
    throw new Error(
      'JWT_SECRET wajib dikonfigurasi di environment variable (tidak boleh menggunakan nilai default hard-coded).',
    );
  }
  return secret;
}

export function validateEnv(env: Record<string, unknown>): Record<string, unknown> {
  const isProduction = env.NODE_ENV === 'production';
  const jwtSecret = typeof env.JWT_SECRET === 'string' ? env.JWT_SECRET.trim() : '';

  if (!jwtSecret) {
    throw new Error(
      'Konfigurasi tidak valid: JWT_SECRET wajib diisi di environment variable.',
    );
  }

  if (isProduction) {
    if (INSECURE_PLACEHOLDER_SECRETS.has(jwtSecret) || jwtSecret.length < 16) {
      throw new Error(
        'Konfigurasi production tidak aman: JWT_SECRET harus acak, minimal 16 karakter, dan bukan nilai placeholder.',
      );
    }

    const databaseUrl = typeof env.DATABASE_URL === 'string' ? env.DATABASE_URL.trim() : '';
    if (!databaseUrl) {
      const requiredDbKeys = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'];
      const missing = requiredDbKeys.filter((key) => {
        const val = env[key];
        return typeof val !== 'string' || !val.trim();
      });
      if (missing.length > 0) {
        throw new Error(
          `Konfigurasi database production tidak lengkap: isi DATABASE_URL atau variabel ${missing.join(', ')}.`,
        );
      }
    }

    const frontendUrl = typeof env.FRONTEND_URL === 'string' ? env.FRONTEND_URL.trim() : '';
    if (!frontendUrl) {
      console.warn(
        '[PERINGATAN] FRONTEND_URL belum diset di production. Request browser lintas origin akan ditolak oleh CORS.',
      );
    }
  }

  for (const portKey of ['PORT', 'DB_PORT']) {
    const rawPort = env[portKey];
    if (rawPort !== undefined && rawPort !== '') {
      const parsed = Number(rawPort);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
        throw new Error(`Konfigurasi tidak valid: ${portKey} harus berupa port integer (1-65535).`);
      }
    }
  }

  return env;
}
