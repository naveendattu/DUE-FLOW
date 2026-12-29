CREATE TABLE profiles (
 owner TEXT PRIMARY KEY,
 full_name TEXT NOT NULL,
 email TEXT NOT NULL,
 phone TEXT NOT NULL,
 salt TEXT NOT NULL,
 verifier TEXT NOT NULL,
 failures INTEGER NOT NULL DEFAULT 0,
 blocked_until INTEGER NOT NULL DEFAULT 0
);
--> statement-breakpoint
CREATE TABLE registration_checks (
 owner TEXT PRIMARY KEY,
 nonce TEXT NOT NULL,
 answer TEXT NOT NULL,
 expires INTEGER NOT NULL,
 attempts INTEGER NOT NULL,
 window_start INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE workspace_unlocks (
 digest TEXT PRIMARY KEY,
 owner TEXT NOT NULL,
 expires INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX unlock_expiry ON workspace_unlocks(expires);
