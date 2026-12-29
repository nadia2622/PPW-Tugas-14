import { MigrationInterface, QueryRunner } from 'typeorm';
import { getDbSchema } from '../db-config';

export class InitialSchema1735450000000 implements MigrationInterface {
  name = 'InitialSchema1735450000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const schema = getDbSchema(process.env);
    const qualified = (table: string) => `"${schema}"."${table}"`;

    await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
    await queryRunner.query(`CREATE SCHEMA IF NOT EXISTS "${schema}"`);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS ${qualified('users')} (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "name" character varying(100) NOT NULL,
        "email" character varying(150) NOT NULL,
        "password" character varying NOT NULL,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_users_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_users_email" UNIQUE ("email")
      )
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS ${qualified('characters')} (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "nama" character varying(100) NOT NULL,
        "gelar" character varying(150) NOT NULL DEFAULT '',
        "sebutan" character varying(150) NOT NULL DEFAULT '',
        "peran" character varying(100) NOT NULL DEFAULT '',
        "kategori" character varying(100) NOT NULL,
        "watak" text NOT NULL DEFAULT '',
        "ciri_khas" text NOT NULL DEFAULT '',
        "falsafah" text NOT NULL DEFAULT '',
        "nilai_luhur" character varying(200) NOT NULL DEFAULT '',
        "daerah" character varying(100) NOT NULL DEFAULT 'Banyumas',
        "deskripsi" text NOT NULL DEFAULT '',
        "gambar" character varying(255) NOT NULL DEFAULT '/assets/bawor.png',
        "created_by" character varying,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_characters_id" PRIMARY KEY ("id")
      )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const schema = getDbSchema(process.env);
    await queryRunner.query(`DROP TABLE IF EXISTS "${schema}"."characters"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "${schema}"."users"`);
  }
}
