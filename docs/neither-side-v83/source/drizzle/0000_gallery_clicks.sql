CREATE TABLE gallery_click_counts (
  day TEXT NOT NULL,
  page TEXT NOT NULL,
  action TEXT NOT NULL,
  work TEXT NOT NULL,
  taps INTEGER NOT NULL CHECK (taps > 0),
  PRIMARY KEY (day, page, action, work)
);
