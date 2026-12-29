import { DataSourceOptions } from 'typeorm';
import { parseBoolean } from '../config/env.validation';
import { Character } from '../characters/character.entity';
import { User } from '../users/user.entity';

const SAFE_SCHEMA_NAME = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

export function getDbSchema(env: Record<string, string | undefined> = process.env): string {
  const schema = env.DB_SCHEMA?.trim() || 'public';
  if (!SAFE_SCHEMA_NAME.test(schema)) {
    throw new Error(`DB_SCHEMA tidak valid: "${schema}". Hanya huruf, angka, dan underscore yang diizinkan.`);
  }
  return schema;
}

export function buildTypeOrmOptions(
  env: Record<string, string | undefined> = process.env,
): DataSourceOptions {
  const isProduction = env.NODE_ENV === 'production';
  const databaseUrl = env.DATABASE_URL?.trim();
  const schema = getDbSchema(env);

  // Gunakan SSL bila DB_SSL=true, atau otomatis di production saat memakai DATABASE_URL
  const useSsl =
    env.DB_SSL !== undefined && env.DB_SSL !== ''
      ? parseBoolean(env.DB_SSL, false)
      : isProduction && Boolean(databaseUrl);

  const ssl = useSsl
    ? { rejectUnauthorized: parseBoolean(env.DB_SSL_REJECT_UNAUTHORIZED, false) }
    : false;

  // Jangan pernah aktifkan synchronize secara otomatis di production
  const synchronize = parseBoolean(env.DB_SYNC, false);
  if (isProduction && synchronize) {
    throw new Error('DB_SYNC=true tidak diizinkan di production. Gunakan TypeORM migrations.');
  }

  const baseOptions = {
    type: 'postgres' as const,
    entities: [User, Character],
    schema,
    ssl,
    synchronize,
    migrationsTableName: 'typeorm_migrations',
  };

  if (databaseUrl) {
    return {
      ...baseOptions,
      url: databaseUrl,
    };
  }

  return {
    ...baseOptions,
    host: env.DB_HOST?.trim() || 'localhost',
    port: Number(env.DB_PORT || '5432'),
    username: env.DB_USER?.trim() || 'postgres',
    password: env.DB_PASSWORD ?? (isProduction ? undefined : 'postgres'),
    database: env.DB_NAME?.trim() || 'playang_db',
  };
}
