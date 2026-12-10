import { MigrationInterface, QueryRunner } from 'typeorm';

export class StudentClassNullable1739000000045 implements MigrationInterface {
  name = 'StudentClassNullable1739000000045';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "student" ALTER COLUMN "class_id" DROP NOT NULL
    `);
    await queryRunner.query(`
      ALTER TABLE "student" DROP CONSTRAINT IF EXISTS "FK_student_class"
    `);
    await queryRunner.query(`
      ALTER TABLE "student"
      ADD CONSTRAINT "FK_student_class"
      FOREIGN KEY ("class_id") REFERENCES "class"("id") ON DELETE SET NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "student" DROP CONSTRAINT IF EXISTS "FK_student_class"
    `);
    await queryRunner.query(`
      ALTER TABLE "student"
      ADD CONSTRAINT "FK_student_class"
      FOREIGN KEY ("class_id") REFERENCES "class"("id")
    `);
    await queryRunner.query(`
      ALTER TABLE "student" ALTER COLUMN "class_id" SET NOT NULL
    `);
  }
}
