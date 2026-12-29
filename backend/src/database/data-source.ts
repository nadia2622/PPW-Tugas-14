import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { buildTypeOrmOptions } from './db-config';

// Muat .env lokal saat menjalankan CLI TypeORM tanpa menambah dependency dotenv
const envPath = join(process.cwd(), '.env');
if (existsSync(envPath) && typeof process.loadEnvFile === 'function') {
  process.loadEnvFile(envPath);
}

const migrationsPattern = __filename.endsWith('.js')
  ? join(__dirname, 'migrations', '*.js')
  : join(__dirname, 'migrations', '[0-9]*.ts');

const AppDataSource = new DataSource({
  ...buildTypeOrmOptions(process.env),
  migrations: [migrationsPattern],
});

export default AppDataSource;
