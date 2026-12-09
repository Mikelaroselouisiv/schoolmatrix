import { PRESCHOOL_BULLETIN_SUBJECTS } from './preschool-bulletin.seed';

function sqlStr(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

function stableUuid(expr: string): string {
  const m = `md5(${expr})`;
  return `(substr(${m}, 1, 8) || '-' || substr(${m}, 9, 4) || '-' || '4' || substr(${m}, 13, 3) || '-' || 'a' || substr(${m}, 17, 3) || '-' || substr(${m}, 21, 12))::uuid`;
}

/**
 * Aligne le catalogue préscolaire sur le carnet, retire les anciennes
 * affectations de ces classes, puis donne chaque compétence aux professeurs
 * déjà en poste (classe + salle). Idempotent.
 */
export function preschoolBulletinAlignSql(): string[] {
  const subjects = PRESCHOOL_BULLETIN_SUBJECTS;
  const ids = subjects.map((s) => s.id);
  if (new Set(ids).size !== ids.length) {
    throw new Error('Identifiants de compétences préscolaires en double');
  }
  const idArray = `ARRAY[${ids.map((id) => `${sqlStr(id)}::uuid`).join(', ')}]`;
  const retired = `s.audience = 'PRESCOLAIRE' AND NOT (s.id = ANY (${idArray}))`;

  const upserts = subjects.map(
    (s) => `
      INSERT INTO subject
        (id, name, code, active, preschool_eval, audience, section, preschool_group, created_at, updated_at)
      VALUES
        (${sqlStr(s.id)}::uuid, ${sqlStr(s.name)}, NULL, true, ${sqlStr(s.preschool_eval)}, 'PRESCOLAIRE', ${sqlStr(s.section)}, ${s.preschool_group ? sqlStr(s.preschool_group) : 'NULL'}, now(), now())
      ON CONFLICT (id) DO UPDATE SET
        name = EXCLUDED.name,
        code = NULL,
        active = true,
        preschool_eval = EXCLUDED.preschool_eval,
        audience = 'PRESCOLAIRE',
        section = EXCLUDED.section,
        preschool_group = EXCLUDED.preschool_group,
        updated_at = now()
    `,
  );

  return [
    `ALTER TABLE subject ADD COLUMN IF NOT EXISTS preschool_group varchar(255)`,
    `DROP TABLE IF EXISTS preschool_assign_pair`,
    `
      CREATE TEMP TABLE preschool_assign_pair AS
      SELECT DISTINCT tcs.teacher_id, tcs.class_id, tcs.room_id
      FROM teacher_class_subject tcs
      JOIN class c ON c.id = tcs.class_id
      WHERE c.level = 'PRESCOLAIRE'
        AND c.active = true
        AND tcs.room_id IS NOT NULL
    `,
    `
      INSERT INTO sync_tombstone (id, entity_name, entity_id, deleted_at, updated_at, created_at)
      SELECT gen_random_uuid(), 'TeacherClassSubject', tcs.id::text, now(), now(), now()
      FROM teacher_class_subject tcs
      JOIN class c ON c.id = tcs.class_id
      WHERE c.level = 'PRESCOLAIRE'
        AND NOT (tcs.subject_id = ANY (${idArray}))
      ON CONFLICT (entity_name, entity_id) DO UPDATE
        SET deleted_at = EXCLUDED.deleted_at, updated_at = EXCLUDED.updated_at
    `,
    `
      DELETE FROM teacher_class_subject tcs
      USING class c
      WHERE c.id = tcs.class_id
        AND c.level = 'PRESCOLAIRE'
        AND NOT (tcs.subject_id = ANY (${idArray}))
    `,
    `
      INSERT INTO sync_tombstone (id, entity_name, entity_id, deleted_at, updated_at, created_at)
      SELECT gen_random_uuid(), 'ClassSubject', cs.id::text, now(), now(), now()
      FROM class_subject cs
      JOIN class c ON c.id = cs.class_id
      WHERE c.level = 'PRESCOLAIRE'
        AND NOT (cs.subject_id = ANY (${idArray}))
      ON CONFLICT (entity_name, entity_id) DO UPDATE
        SET deleted_at = EXCLUDED.deleted_at, updated_at = EXCLUDED.updated_at
    `,
    `
      DELETE FROM class_subject cs
      USING class c
      WHERE c.id = cs.class_id
        AND c.level = 'PRESCOLAIRE'
        AND NOT (cs.subject_id = ANY (${idArray}))
    `,
    `
      UPDATE subject
      SET name = left('legacy-' || id::text, 240),
          updated_at = now()
      WHERE audience = 'PRESCOLAIRE'
        AND NOT (id = ANY (${idArray}))
    `,
    ...upserts,
    `
      INSERT INTO sync_tombstone (id, entity_name, entity_id, deleted_at, updated_at, created_at)
      SELECT gen_random_uuid(), 'TeacherSubject', ts.id::text, now(), now(), now()
      FROM teacher_subject ts
      JOIN subject s ON s.id = ts.subject_id
      WHERE ${retired}
      ON CONFLICT (entity_name, entity_id) DO UPDATE
        SET deleted_at = EXCLUDED.deleted_at, updated_at = EXCLUDED.updated_at
    `,
    `
      DELETE FROM teacher_subject ts
      USING subject s
      WHERE s.id = ts.subject_id AND ${retired}
    `,
    `
      INSERT INTO sync_tombstone (id, entity_name, entity_id, deleted_at, updated_at, created_at)
      SELECT gen_random_uuid(), 'ClassSubject', cs.id::text, now(), now(), now()
      FROM class_subject cs
      JOIN subject s ON s.id = cs.subject_id
      WHERE ${retired}
      ON CONFLICT (entity_name, entity_id) DO UPDATE
        SET deleted_at = EXCLUDED.deleted_at, updated_at = EXCLUDED.updated_at
    `,
    `
      DELETE FROM class_subject cs
      USING subject s
      WHERE s.id = cs.subject_id AND ${retired}
    `,
    `
      INSERT INTO sync_tombstone (id, entity_name, entity_id, deleted_at, updated_at, created_at)
      SELECT gen_random_uuid(), 'TeacherClassSubject', tcs.id::text, now(), now(), now()
      FROM teacher_class_subject tcs
      JOIN subject s ON s.id = tcs.subject_id
      WHERE ${retired}
      ON CONFLICT (entity_name, entity_id) DO UPDATE
        SET deleted_at = EXCLUDED.deleted_at, updated_at = EXCLUDED.updated_at
    `,
    `
      DELETE FROM teacher_class_subject tcs
      USING subject s
      WHERE s.id = tcs.subject_id AND ${retired}
    `,
    `
      INSERT INTO sync_tombstone (id, entity_name, entity_id, deleted_at, updated_at, created_at)
      SELECT gen_random_uuid(), 'Subject', s.id::text, now(), now(), now()
      FROM subject s
      WHERE ${retired}
        AND NOT EXISTS (SELECT 1 FROM grade g WHERE g.subject_id = s.id)
        AND NOT EXISTS (SELECT 1 FROM preschool_grade g WHERE g.subject_id = s.id)
        AND NOT EXISTS (SELECT 1 FROM schedule_slot ss WHERE ss.subject_id = s.id)
        AND NOT EXISTS (SELECT 1 FROM exam_schedule e WHERE e.subject_id = s.id)
        AND NOT EXISTS (SELECT 1 FROM homework_assignment h WHERE h.subject_id = s.id)
        AND NOT EXISTS (SELECT 1 FROM class_day_subject d WHERE d.subject_id = s.id)
        AND NOT EXISTS (SELECT 1 FROM class_subject_coefficient c WHERE c.subject_id = s.id)
        AND NOT EXISTS (SELECT 1 FROM school_material m WHERE m.subject_id = s.id)
      ON CONFLICT (entity_name, entity_id) DO UPDATE
        SET deleted_at = EXCLUDED.deleted_at, updated_at = EXCLUDED.updated_at
    `,
    `
      DELETE FROM subject s
      WHERE ${retired}
        AND NOT EXISTS (SELECT 1 FROM grade g WHERE g.subject_id = s.id)
        AND NOT EXISTS (SELECT 1 FROM preschool_grade g WHERE g.subject_id = s.id)
        AND NOT EXISTS (SELECT 1 FROM schedule_slot ss WHERE ss.subject_id = s.id)
        AND NOT EXISTS (SELECT 1 FROM exam_schedule e WHERE e.subject_id = s.id)
        AND NOT EXISTS (SELECT 1 FROM homework_assignment h WHERE h.subject_id = s.id)
        AND NOT EXISTS (SELECT 1 FROM class_day_subject d WHERE d.subject_id = s.id)
        AND NOT EXISTS (SELECT 1 FROM class_subject_coefficient c WHERE c.subject_id = s.id)
        AND NOT EXISTS (SELECT 1 FROM school_material m WHERE m.subject_id = s.id)
        AND NOT EXISTS (SELECT 1 FROM class_subject cs WHERE cs.subject_id = s.id)
        AND NOT EXISTS (SELECT 1 FROM teacher_class_subject tcs WHERE tcs.subject_id = s.id)
        AND NOT EXISTS (SELECT 1 FROM teacher_subject ts WHERE ts.subject_id = s.id)
    `,
    `
      INSERT INTO class_subject (id, class_id, subject_id, created_at)
      SELECT
        ${stableUuid(`'preschool-cs:' || c.id::text || ':' || s.id::text`)},
        c.id,
        s.id,
        now() + (
          (row_number() OVER (PARTITION BY c.id ORDER BY s.id) - 1) * interval '1 millisecond'
        )
      FROM class c
      JOIN subject s ON s.id = ANY (${idArray})
      WHERE c.level = 'PRESCOLAIRE'
        AND c.active = true
      ON CONFLICT ON CONSTRAINT "UQ_class_subject" DO NOTHING
    `,
    `
      INSERT INTO teacher_class_subject
        (id, teacher_id, class_id, subject_id, room_id, created_at, updated_at)
      SELECT
        ${stableUuid(`'preschool-tcs:' || p.teacher_id::text || ':' || p.class_id::text || ':' || p.room_id::text || ':' || s.id::text`)},
        p.teacher_id,
        p.class_id,
        s.id,
        p.room_id,
        now() + (
          (row_number() OVER (PARTITION BY p.teacher_id, p.class_id, p.room_id ORDER BY s.id) - 1) * interval '1 millisecond'
        ),
        now()
      FROM preschool_assign_pair p
      JOIN subject s ON s.id = ANY (${idArray})
      ON CONFLICT ON CONSTRAINT "UQ_teacher_class_subject_room" DO NOTHING
    `,
    `
      INSERT INTO teacher_subject (id, teacher_id, subject_id, created_at, updated_at)
      SELECT
        ${stableUuid(`'preschool-ts:' || p.teacher_id::text || ':' || s.id::text`)},
        p.teacher_id,
        s.id,
        now(),
        now()
      FROM (SELECT DISTINCT teacher_id FROM preschool_assign_pair) p
      JOIN subject s ON s.id = ANY (${idArray})
      ON CONFLICT ON CONSTRAINT "UQ_teacher_subject" DO NOTHING
    `,
    `DROP TABLE IF EXISTS preschool_assign_pair`,
  ];
}
