// Evidence files are stored as bytes (instead of client-supplied URLs/data-URLs) and
// the evidence table gets row-level security that follows the incident's city.
export const up = (pgm) => {
  pgm.sql(`
    ALTER TABLE evidence
      ADD COLUMN content    BYTEA,
      ADD COLUMN mime_type  TEXT,
      ADD COLUMN size_bytes INTEGER,
      ALTER COLUMN storage_url DROP NOT NULL,
      ADD CONSTRAINT evidence_has_payload CHECK (content IS NOT NULL OR storage_url IS NOT NULL);

    ALTER TABLE evidence ENABLE ROW LEVEL SECURITY;
    ALTER TABLE evidence FORCE ROW LEVEL SECURITY;

    -- The subquery is itself filtered by the incidents RLS policy, so a row of evidence
    -- is visible exactly when its incident is visible (own city, or super_admin).
    CREATE POLICY evidence_select_via_incident ON evidence
      FOR SELECT
      USING (EXISTS (SELECT 1 FROM incidents i WHERE i.id = evidence.incident_id));

    CREATE POLICY evidence_insert_via_incident ON evidence
      FOR INSERT
      WITH CHECK (EXISTS (SELECT 1 FROM incidents i WHERE i.id = evidence.incident_id));

    CREATE POLICY evidence_update_super_admin ON evidence
      FOR UPDATE
      USING (current_setting('app.current_role', true) = 'super_admin')
      WITH CHECK (current_setting('app.current_role', true) = 'super_admin');
  `);
};

export const down = (pgm) => {
  pgm.sql(`
    DROP POLICY IF EXISTS evidence_update_super_admin ON evidence;
    DROP POLICY IF EXISTS evidence_insert_via_incident ON evidence;
    DROP POLICY IF EXISTS evidence_select_via_incident ON evidence;
    ALTER TABLE evidence NO FORCE ROW LEVEL SECURITY;
    ALTER TABLE evidence DISABLE ROW LEVEL SECURITY;

    DELETE FROM evidence WHERE storage_url IS NULL;
    ALTER TABLE evidence
      DROP CONSTRAINT IF EXISTS evidence_has_payload,
      ALTER COLUMN storage_url SET NOT NULL,
      DROP COLUMN IF EXISTS size_bytes,
      DROP COLUMN IF EXISTS mime_type,
      DROP COLUMN IF EXISTS content;
  `);
};
