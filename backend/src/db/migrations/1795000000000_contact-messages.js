// Audit of alerts sent to trusted contacts through the messaging provider.
// Full phone numbers are never stored: only a masked form (e.g. +40*******678).
export const up = (pgm) => {
  pgm.sql(`
    CREATE TABLE contact_messages (
      id                  SERIAL PRIMARY KEY,
      incident_id         INTEGER NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
      channel             TEXT NOT NULL CHECK (channel IN ('sms', 'whatsapp')),
      recipient_masked    TEXT NOT NULL,
      provider            TEXT NOT NULL,
      status              TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'queued', 'failed')),
      provider_message_id TEXT,
      error_code          TEXT,
      created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE INDEX idx_contact_messages_incident_id ON contact_messages(incident_id);
    CREATE INDEX idx_contact_messages_created_at ON contact_messages(created_at);

    ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;
    ALTER TABLE contact_messages FORCE ROW LEVEL SECURITY;

    -- Visible exactly when the incident is visible (own city, or super_admin).
    CREATE POLICY contact_messages_select_via_incident ON contact_messages
      FOR SELECT
      USING (EXISTS (SELECT 1 FROM incidents i WHERE i.id = contact_messages.incident_id));

    CREATE POLICY contact_messages_insert_via_incident ON contact_messages
      FOR INSERT
      WITH CHECK (EXISTS (SELECT 1 FROM incidents i WHERE i.id = contact_messages.incident_id));

    CREATE POLICY contact_messages_update_super_admin ON contact_messages
      FOR UPDATE
      USING (current_setting('app.current_role', true) = 'super_admin')
      WITH CHECK (current_setting('app.current_role', true) = 'super_admin');
  `);
};

export const down = (pgm) => {
  pgm.sql('DROP TABLE IF EXISTS contact_messages;');
};
