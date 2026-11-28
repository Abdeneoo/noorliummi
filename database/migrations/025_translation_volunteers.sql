-- «ساهم معنا في الترجمة»: volunteer applications and interface-translation suggestions. Nothing here is published without review.
CREATE TABLE IF NOT EXISTS translation_volunteers (
  id          bigserial PRIMARY KEY,
  name        text NOT NULL DEFAULT '' CHECK (char_length(name) <= 80),
  show_name   boolean NOT NULL DEFAULT false,
  contact     text NOT NULL CHECK (char_length(contact) BETWEEN 3 AND 160),
  native      text NOT NULL CHECK (char_length(native) BETWEEN 2 AND 40),
  langs       text[] NOT NULL DEFAULT '{}',
  role        text NOT NULL CHECK (role IN ('translate', 'review', 'both')),
  note        text NOT NULL DEFAULT '' CHECK (char_length(note) <= 2000),
  consent     boolean NOT NULL CHECK (consent),
  status      text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'active', 'declined')),
  created_at  timestamptz NOT NULL DEFAULT now()
);
