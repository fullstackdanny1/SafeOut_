// When the person taps "Stop sharing", the time is recorded: the contact's map then says
// sharing was stopped (instead of "the phone may be locked"), and later location updates
// for that incident are refused.
export const up = (pgm) => {
  pgm.sql('ALTER TABLE incidents ADD COLUMN IF NOT EXISTS sharing_stopped_at TIMESTAMPTZ;');
};

export const down = (pgm) => {
  pgm.sql('ALTER TABLE incidents DROP COLUMN IF EXISTS sharing_stopped_at;');
};
