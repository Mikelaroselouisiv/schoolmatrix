import { MigrationInterface, QueryRunner } from 'typeorm';
import { preschoolBulletinAlignSql } from '../subjects/preschool-bulletin.align';

export class PreschoolBulletinAlign1739000000043 implements MigrationInterface {
  name = 'PreschoolBulletinAlign1739000000043';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const sql of preschoolBulletinAlignSql()) {
      await queryRunner.query(sql);
    }
  }

  public async down(): Promise<void> {
    // Le catalogue précédent n'est pas restauré : les compétences du carnet restent.
  }
}
