PRAGMA defer_foreign_keys=TRUE;
CREATE TABLE media_folders (id TEXT PRIMARY KEY, name TEXT NOT NULL);
INSERT INTO "media_folders" ("id","name") VALUES('f1','probe folder');
CREATE TABLE media (id TEXT PRIMARY KEY, folder_id TEXT REFERENCES media_folders(id), filename TEXT NOT NULL);
INSERT INTO "media" ("id","folder_id","filename") VALUES('m1','f1','probe.txt');
CREATE INDEX idx_media_folder ON media(folder_id);
