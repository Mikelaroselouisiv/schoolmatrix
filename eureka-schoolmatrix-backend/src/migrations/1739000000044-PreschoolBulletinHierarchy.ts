import { MigrationInterface, QueryRunner } from 'typeorm';
import { preschoolBulletinAlignSql } from '../subjects/preschool-bulletin.align';

/** Découpe le carnet en bloc → compétence → élément, et réaffecte les classes. */
export class PreschoolBulletinHierarchy1739000000044 implements MigrationInterface {
  name = 'PreschoolBulletinHierarchy1739000000044';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const sql of preschoolBulletinAlignSql()) {
      await queryRunner.query(sql);
    }
  }

  public async down(): Promise<void> {}
}
