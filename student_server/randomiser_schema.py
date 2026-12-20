"""Private class data; additive migration independent of login accounts."""


def migrate(c):
    statements = [
        "CREATE TABLE IF NOT EXISTS igcse_key(singleton INTEGER PRIMARY KEY CHECK(singleton=1),value BLOB NOT NULL)",
        "INSERT OR IGNORE INTO igcse_key VALUES(1,randomblob(32))",
        "CREATE TABLE IF NOT EXISTS picker_classes(code TEXT PRIMARY KEY,label TEXT NOT NULL,teachers TEXT NOT NULL DEFAULT '[]',version INTEGER NOT NULL DEFAULT 1,manual INTEGER NOT NULL DEFAULT 0)",
        "CREATE TABLE IF NOT EXISTS question_coverage(code TEXT NOT NULL REFERENCES picker_classes(code) ON DELETE CASCADE,year INTEGER NOT NULL,question TEXT NOT NULL,seen TEXT NOT NULL,PRIMARY KEY(code,year,question))",
        "CREATE TABLE IF NOT EXISTS picker_pupils(number TEXT PRIMARY KEY CHECK(length(number)=5 AND number NOT GLOB '*[^0-9]*'),preferred TEXT NOT NULL,initials TEXT NOT NULL,manual INTEGER NOT NULL DEFAULT 0)",
        "CREATE TABLE IF NOT EXISTS exam_surnames(number TEXT PRIMARY KEY REFERENCES picker_pupils(number) ON DELETE CASCADE,surname TEXT NOT NULL)",
        "CREATE TABLE IF NOT EXISTS picker_members(code TEXT NOT NULL REFERENCES picker_classes(code) ON DELETE CASCADE,number TEXT NOT NULL REFERENCES picker_pupils(number),PRIMARY KEY(code,number))",
        "CREATE TABLE IF NOT EXISTS picker_lessons(day INTEGER NOT NULL,period INTEGER NOT NULL,room TEXT NOT NULL,code TEXT NOT NULL REFERENCES picker_classes(code),teacher TEXT NOT NULL,PRIMARY KEY(day,period,room,code,teacher))",
        "CREATE TABLE IF NOT EXISTS picker_rounds(code TEXT PRIMARY KEY REFERENCES picker_classes(code) ON DELETE CASCADE,started REAL NOT NULL,used TEXT NOT NULL,version INTEGER NOT NULL,lesson TEXT NOT NULL)",
        "CREATE TABLE IF NOT EXISTS picker_drafts(token TEXT PRIMARY KEY,created REAL NOT NULL,kind TEXT NOT NULL,payload TEXT NOT NULL)",
        "CREATE TABLE IF NOT EXISTS picker_settings(singleton INTEGER PRIMARY KEY CHECK(singleton=1),summer_start TEXT NOT NULL,summer_end TEXT NOT NULL)",
    ]
    for statement in statements:
        c.execute(statement)
    c.execute("INSERT OR IGNORE INTO picker_settings VALUES(1,'2027-04-19','2027-08-31')")
