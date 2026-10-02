PRAGMA defer_foreign_keys=TRUE;
CREATE TABLE IF NOT EXISTS "_emdash_migrations" ("name" varchar(255) not null primary key, "timestamp" varchar(255) not null);
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('001_initial','2026-10-02T09:43:08.202Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('002_media_status','2026-10-02T09:43:08.216Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('003_schema_registry','2026-10-02T09:43:08.242Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('004_plugins','2026-10-02T09:43:08.271Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('005_menus','2026-10-02T09:43:08.300Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('006_taxonomy_defs','2026-10-02T09:43:08.316Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('007_widgets','2026-10-02T09:43:08.340Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('008_auth','2026-10-02T09:43:08.426Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('009_user_disabled','2026-10-02T09:43:08.448Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('011_sections','2026-10-02T09:43:08.482Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('012_search','2026-10-02T09:43:08.496Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('013_scheduled_publishing','2026-10-02T09:43:08.511Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('014_draft_revisions','2026-10-02T09:43:08.522Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('015_indexes','2026-10-02T09:43:08.557Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('016_api_tokens','2026-10-02T09:43:08.586Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('017_authorization_codes','2026-10-02T09:43:08.606Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('018_seo','2026-10-02T09:43:08.623Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('019_i18n','2026-10-02T09:43:08.639Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('020_collection_url_pattern','2026-10-02T09:43:08.649Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('021_remove_section_categories','2026-10-02T09:43:08.662Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('022_marketplace_plugin_state','2026-10-02T09:43:08.678Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('023_plugin_metadata','2026-10-02T09:43:08.688Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('024_media_placeholders','2026-10-02T09:43:08.701Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('025_oauth_clients','2026-10-02T09:43:08.707Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('026_cron_tasks','2026-10-02T09:43:08.720Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('027_comments','2026-10-02T09:43:08.763Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('028_drop_author_url','2026-10-02T09:43:08.770Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('029_redirects','2026-10-02T09:43:08.801Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('030_widen_scheduled_index','2026-10-02T09:43:08.810Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('031_bylines','2026-10-02T09:43:08.842Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('032_rate_limits','2026-10-02T09:43:08.858Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('033_optimize_content_indexes','2026-10-02T09:43:08.877Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('034_published_at_index','2026-10-02T09:43:08.888Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('035_bounded_404_log','2026-10-02T09:43:08.930Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('036_i18n_menus_and_taxonomies','2026-10-02T09:43:09.154Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('037_credential_algorithm','2026-10-02T09:43:09.165Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('038_registry_plugin_state','2026-10-02T09:43:09.190Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('039_fix_fts5_triggers','2026-10-02T09:43:09.196Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('040_byline_i18n','2026-10-02T09:43:09.278Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('041_content_locale_list_index','2026-10-02T09:43:09.288Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('042_byline_fields','2026-10-02T09:43:09.328Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('043_content_references','2026-10-02T09:43:09.370Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('044_comment_reactions','2026-10-02T09:43:09.386Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('045_taxonomy_parent_group','2026-10-02T09:43:09.394Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('046_media_usage_index','2026-10-02T09:43:09.435Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('047_restore_taxonomy_parent_index','2026-10-02T09:43:09.444Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('048_restore_content_taxonomies_term_index','2026-10-02T09:43:09.450Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('049_taxonomies_name_locale_index','2026-10-02T09:43:09.460Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('050_media_usage_index_status','2026-10-02T09:43:09.528Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('051_content_taxonomies_denorm','2026-10-02T09:43:09.599Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('052_media_usage_read_index','2026-10-02T09:43:09.612Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('053_plugin_mcp_tools','2026-10-02T09:43:09.632Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('054_media_upload_attempts','2026-10-02T09:43:09.647Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('055_content_translation_group_locale_index','2026-10-02T09:43:09.656Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('056_taxonomy_term_sort_order','2026-10-02T09:43:09.674Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('057_collection_hidden','2026-10-02T09:43:09.689Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('058_collection_sort_order','2026-10-02T09:43:09.700Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('059_revision_prune_queue','2026-10-02T09:43:09.725Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('060_collection_admin_config','2026-10-02T09:43:09.741Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('061_media_usage_cleanup','2026-10-02T09:43:09.776Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('062_media_usage_cleanup_fence','2026-10-02T09:43:09.806Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('063_media_usage_incremental_work','2026-10-02T09:43:09.966Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('064_fts_plain_text','2026-10-02T09:43:09.974Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('065_media_usage_collection_deletion','2026-10-02T09:43:10.000Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('066_media_usage_reconciliation','2026-10-02T09:43:10.030Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('067_indexed_content_fields','2026-10-02T09:43:10.043Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('068_content_taxonomy_entry_groups','2026-10-02T09:43:10.071Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('069_collection_title_date_fields','2026-10-02T09:43:10.092Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('070_collection_routable','2026-10-02T09:43:10.105Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('071_restore_content_bylines_table','2026-10-02T09:43:10.119Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('072_media_folders','2026-10-02T09:43:10.139Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('073_media_focal_point','2026-10-02T09:43:10.158Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('074_content_deleted_scheduled_index','2026-10-02T09:43:10.164Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('075_entry_edit_locks','2026-10-02T09:43:10.183Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('076_collection_nav_group','2026-10-02T09:43:10.193Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('077_plugin_storage_revisions','2026-10-02T09:43:10.225Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('078_menu_item_translation_groups','2026-10-02T09:43:10.234Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('079_datetime_normalization','2026-10-02T09:43:10.247Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('080_content_translation_locale_unique','2026-10-02T09:43:10.256Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('081_redirect_write_guards','2026-10-02T09:43:10.322Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('082_taxonomy_translation_locale_unique','2026-10-02T09:43:10.335Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('083_block_types','2026-10-02T09:43:10.350Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('084_site_transfer','2026-10-02T09:43:10.434Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('085_taxonomy_def_groups','2026-10-02T09:43:10.455Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('086_relations_structural','2026-10-02T09:43:10.504Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('087_reference_field_relations','2026-10-02T09:43:10.518Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('088_cron_oneshot_utc','2026-10-02T09:43:10.539Z');
INSERT INTO "_emdash_migrations" ("name","timestamp") VALUES('089_auto_seed_completion','2026-10-02T09:43:10.549Z');
CREATE TABLE IF NOT EXISTS "_emdash_migrations_lock" ("id" varchar(255) not null primary key, "is_locked" integer default 0 not null);
INSERT INTO "_emdash_migrations_lock" ("id","is_locked") VALUES('migration_lock',0);
CREATE TABLE IF NOT EXISTS "revisions" ("id" text primary key, "collection" text not null, "entry_id" text not null, "data" text not null, "author_id" text, "created_at" text default (datetime('now')));
INSERT INTO "revisions" ("id","collection","entry_id","data","author_id","created_at") VALUES('01M3XZYD6GPC0J7BJZ8CF85S8Y','pages','01M3XZYD5SXNEK2FYRW1NY9XXY','{"title":"Fixture Site","eyebrow":"Fixture eyebrow","heading":"Fixture Site heading","subheadline":"A fixture subheadline for the e2e run","body":"Fixture body copy.","cta_text":"See the sale","cta_href":"/spring-sale","media_path":{"provider":"local","id":"01M3XZYD5J9T4A8MEZ7V0F01ZJ","alt":"Fixture dice","width":800,"height":600,"mimeType":"image/png","filename":"dice.png","meta":{"storageKey":"01M3XZYD0SSG2XMH87JCDTGQ26.png"}},"media_path_alt":"Fixture dice","kind":"landing","blocks":[{"_type":"body_prose","_key":"bp-home-1","heading":"Fixture prose heading","body":"Fixture prose body.","blocks":[{"heading":"Fixture sub-block heading","content":"Fixture prose content.","shape":"paragraphs"}],"_version":1},{"_type":"faq","_key":"faq-home-1","heading":"Fixture FAQ","items":[{"question":"First fixture question?","answer":"First fixture answer."},{"question":"Second fixture question?","answer":"Second fixture answer."}],"_version":1},{"_type":"client_gallery","_key":"cg-home-1","images":[{"slot":"logo","media_path":{"provider":"local","id":"01M3XZYD5J9T4A8MEZ7V0F01ZJ","alt":"Fixture dice","width":800,"height":600,"mimeType":"image/png","filename":"dice.png","meta":{"storageKey":"01M3XZYD0SSG2XMH87JCDTGQ26.png"}},"media_path_alt":"Fixture dice"},{"slot":"card","media_path":{"provider":"local","id":"01M3XZYD5J9T4A8MEZ7V0F01ZJ","alt":"Fixture dice two","width":800,"height":600,"mimeType":"image/png","filename":"dice.png","meta":{"storageKey":"01M3XZYD0SSG2XMH87JCDTGQ26.png"}},"media_path_alt":"Fixture dice two"}],"items":[{"title":"Fixture clients","description":"Fixture client logos."}],"blocks":[{"content":"Fixture client gallery content.","shape":"cards"}],"disclaimer":"Fixture disclaimer.","_version":1}]}',NULL,'2026-10-02 09:43:21');
INSERT INTO "revisions" ("id","collection","entry_id","data","author_id","created_at") VALUES('01M3XZYD83AWMY03N1XJ6D61G4','pages','01M3XZYD7QMS2DARH2156AWF1H','{"title":"About the fixture","eyebrow":"About","heading":"About the fixture","subheadline":"Unrouted pages entry","kind":"standard","blocks":[{"_type":"body_prose","_key":"bp-about-1","heading":"About heading","body":"About body.","blocks":[{"content":"About content.","shape":"paragraphs"}],"_version":1}]}',NULL,'2026-10-02 09:43:21');
INSERT INTO "revisions" ("id","collection","entry_id","data","author_id","created_at") VALUES('01M3XZYDA146RD0R494Z15P3Q2','locations','01M3XZYD9H16RMG93J5SJHF8NG','{"title":"North Town","excerpt":"Fixture north town excerpt.","blocks":[{"_type":"faq","_key":"faq-north-1","heading":"North Town FAQ","items":[{"question":"Does the fixture serve north town?","answer":"Yes, at /locations/north-town."}],"_version":1}]}',NULL,'2026-10-02 09:43:21');
INSERT INTO "revisions" ("id","collection","entry_id","data","author_id","created_at") VALUES('01M3XZYDBBY5ZD84NKDSHBECY4','locations','01M3XZYDB2X5F56R8KR4Q4PKJC','{"title":"South Town","excerpt":"Fixture south town excerpt.","blocks":[{"_type":"body_prose","_key":"bp-south-1","heading":"South Town heading","body":"South Town body.","blocks":[{"content":"South Town content.","shape":"paragraphs"}],"_version":1}]}',NULL,'2026-10-02 09:43:21');
INSERT INTO "revisions" ("id","collection","entry_id","data","author_id","created_at") VALUES('01M3XZYDD4EGJRKBJ12JYM8FQQ','spring_sale','01M3XZYDCMAJA3VS48BPGGQ24D','{"title":"Spring Sale","eyebrow":"Offer","heading":"Spring Sale headline","subheadline":"Fixture offer subheadline","body":"Fixture offer body.","cta_text":"Claim the offer","cta_href":"/spring-sale","blocks":[{"_type":"cta","_key":"cta-offer-1","headline":"Sale ends soon","body":"Fixture offer CTA body.","cta_text":"Claim now","cta_href":"/spring-sale","_version":1}]}',NULL,'2026-10-02 09:43:21');
INSERT INTO "revisions" ("id","collection","entry_id","data","author_id","created_at") VALUES('01M3XZYDF4F9PZRWMVRJ825QCN','site','site:main','{"site_name":"Fixture Site","footer":{"tagline":"Fixture tagline"},"contact":{"email":"hello@fixture.example"}}',NULL,'2026-10-02 09:43:21');
CREATE TABLE IF NOT EXISTS "media" ("id" text primary key, "filename" text not null, "mime_type" text not null, "size" integer, "width" integer, "height" integer, "alt" text, "caption" text, "storage_key" text not null, "content_hash" text, "created_at" text default (datetime('now')), "author_id" text, "status" text default 'ready' not null, blurhash TEXT, dominant_color TEXT, "folder_id" text references "media_folders" ("id") on delete set null, "focal_x" real, "focal_y" real);
INSERT INTO "media" ("id","filename","mime_type","size","width","height","alt","caption","storage_key","content_hash","created_at","author_id","status","blurhash","dominant_color","folder_id","focal_x","focal_y") VALUES('01M3XZYD5J9T4A8MEZ7V0F01ZJ','dice.png','image/png',224566,800,600,'Fixture dice',NULL,'01M3XZYD0SSG2XMH87JCDTGQ26.png',NULL,'2026-10-02T09:43:21.522Z',NULL,'ready',NULL,NULL,NULL,NULL,NULL);
INSERT INTO "media" ("id","filename","mime_type","size","width","height","alt","caption","storage_key","content_hash","created_at","author_id","status","blurhash","dominant_color","folder_id","focal_x","focal_y") VALUES('01M3XZYM4T8WD7Q72G2FMSRVFR','logo.png','image/png',70,1,1,NULL,NULL,'01M3XZYM45T949D6S6VP5H86JQ.png','sha1:4a5eb7171b58e08a6881721e3b43d5a44419a2be','2026-10-02T09:43:28.666Z','01M3XZYDW7JME2A8VYE4M9E4NJ','ready','L~09dghVhVhVhVhVhVhVhVhVhVhV','rgb(0,0,0)','01M3XZYKYMZ9AMC25HCCVHT9Z1',NULL,NULL);
CREATE TABLE IF NOT EXISTS "options" ("name" text primary key, "value" text not null, "revision" text default '0' not null);
INSERT INTO "options" ("name","value","revision") VALUES('byline_fields_version','0','0');
INSERT INTO "options" ("name","value","revision") VALUES('site:title','"Fixture Site"','d469a15a-7f5a-4b3e-a18e-8aa4fe8f5553');
INSERT INTO "options" ("name","value","revision") VALUES('site:seo','{"titleSeparator":" | "}','f8beb83a-10ca-4498-adf8-536fdca885f3');
INSERT INTO "options" ("name","value","revision") VALUES('emdash:seed_complete','true','f6023b1d-e666-4654-83ff-d171fcff5e74');
INSERT INTO "options" ("name","value","revision") VALUES('emdash:site_title','"EmDash Dev Site"','95bb1d42-a9d3-479a-ac1c-d4bbfa16dca2');
INSERT INTO "options" ("name","value","revision") VALUES('emdash:site_url','"http://127.0.0.1:4391"','33410e9e-a449-4d71-ba35-dea1a0aa1a81');
INSERT INTO "options" ("name","value","revision") VALUES('emdash:setup_complete','true','523c26db-396c-45fc-8893-d748a861a4a1');
CREATE TABLE IF NOT EXISTS "audit_logs" ("id" text primary key, "timestamp" text default (datetime('now')), "actor_id" text, "actor_ip" text, "action" text not null, "resource_type" text, "resource_id" text, "details" text, "status" text);
CREATE TABLE IF NOT EXISTS "_emdash_collections" ("id" text primary key, "slug" text not null unique, "label" text not null, "label_singular" text, "description" text, "icon" text, "supports" text, "source" text, "created_at" text default (datetime('now')), "updated_at" text default (datetime('now')), "search_config" text, has_seo INTEGER NOT NULL DEFAULT 0, url_pattern TEXT, "comments_enabled" integer default 0, "comments_moderation" text default 'first_time', "comments_closed_after_days" integer default 90, "comments_auto_approve_users" integer default 1, "hidden" integer default 0 not null, "sort_order" integer, "admin_config" text, title_field TEXT, date_field TEXT, "routable" integer default 1 not null, "edit_locking" integer default 1 not null, "nav_group" text);
INSERT INTO "_emdash_collections" ("id","slug","label","label_singular","description","icon","supports","source","created_at","updated_at","search_config","has_seo","url_pattern","comments_enabled","comments_moderation","comments_closed_after_days","comments_auto_approve_users","hidden","sort_order","admin_config","title_field","date_field","routable","edit_locking","nav_group") VALUES('01M3XZY3EV13NXNY93HM7QE27R','pages','Pages','Page',NULL,NULL,'["seo"]','seed','2026-10-02 09:43:11','2026-10-02 09:43:11',NULL,1,'/{slug}',0,'first_time',90,1,0,NULL,NULL,NULL,NULL,1,1,NULL);
INSERT INTO "_emdash_collections" ("id","slug","label","label_singular","description","icon","supports","source","created_at","updated_at","search_config","has_seo","url_pattern","comments_enabled","comments_moderation","comments_closed_after_days","comments_auto_approve_users","hidden","sort_order","admin_config","title_field","date_field","routable","edit_locking","nav_group") VALUES('01M3XZY3MKGTT1KK88CWBRNMPS','locations','Locations','Location',NULL,NULL,'["seo"]','seed','2026-10-02 09:43:11','2026-10-02 09:43:11',NULL,1,'/locations/{slug}',0,'first_time',90,1,0,NULL,NULL,NULL,NULL,1,1,NULL);
INSERT INTO "_emdash_collections" ("id","slug","label","label_singular","description","icon","supports","source","created_at","updated_at","search_config","has_seo","url_pattern","comments_enabled","comments_moderation","comments_closed_after_days","comments_auto_approve_users","hidden","sort_order","admin_config","title_field","date_field","routable","edit_locking","nav_group") VALUES('01M3XZY3T0V3DSWB9HCHS3QS1Y','spring_sale','Spring Sale','Spring Sale Offer',NULL,NULL,'["seo"]','seed','2026-10-02 09:43:12','2026-10-02 09:43:12',NULL,1,'/{slug}',0,'first_time',90,1,0,NULL,NULL,NULL,NULL,1,1,NULL);
INSERT INTO "_emdash_collections" ("id","slug","label","label_singular","description","icon","supports","source","created_at","updated_at","search_config","has_seo","url_pattern","comments_enabled","comments_moderation","comments_closed_after_days","comments_auto_approve_users","hidden","sort_order","admin_config","title_field","date_field","routable","edit_locking","nav_group") VALUES('01M3XZY40AXWRHDJ71CM8DBF8S','blog','Blog','Post',NULL,NULL,'["seo"]','seed','2026-10-02 09:43:12','2026-10-02 09:43:12',NULL,1,'/blog/{slug}',0,'first_time',90,1,0,NULL,NULL,NULL,NULL,1,1,NULL);
INSERT INTO "_emdash_collections" ("id","slug","label","label_singular","description","icon","supports","source","created_at","updated_at","search_config","has_seo","url_pattern","comments_enabled","comments_moderation","comments_closed_after_days","comments_auto_approve_users","hidden","sort_order","admin_config","title_field","date_field","routable","edit_locking","nav_group") VALUES('01M3XZY45FN4XAARD49GAEMBMB','site','Site',NULL,NULL,NULL,'[]','seed','2026-10-02 09:43:12','2026-10-02 09:43:12',NULL,0,NULL,0,'first_time',90,1,0,NULL,'{"quickCreate":false}',NULL,NULL,0,1,NULL);
CREATE TABLE IF NOT EXISTS "_emdash_fields" ("id" text primary key, "collection_id" text not null, "slug" text not null, "label" text not null, "type" text not null, "column_type" text not null, "required" integer default 0, "unique" integer default 0, "default_value" text, "validation" text, "widget" text, "options" text, "sort_order" integer default 0, "created_at" text default (datetime('now')), "searchable" integer default 0, translatable INTEGER NOT NULL DEFAULT 1, "indexed" integer default 0 not null, constraint "fields_collection_fk" foreign key ("collection_id") references "_emdash_collections" ("id") on delete cascade);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY3EVCKBV4D1AC0H4E7Q2','01M3XZY3EV13NXNY93HM7QE27R','title','Title','string','TEXT',1,0,NULL,NULL,NULL,NULL,0,'2026-10-02 09:43:11',0,1,0);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY3EVK230E1W0MBXQKP2Y','01M3XZY3EV13NXNY93HM7QE27R','eyebrow','Eyebrow','text','TEXT',1,0,NULL,NULL,NULL,NULL,1,'2026-10-02 09:43:11',0,1,0);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY3EVNN9NJTSXWS2NMYVX','01M3XZY3EV13NXNY93HM7QE27R','heading','Heading','text','TEXT',1,0,NULL,NULL,NULL,NULL,2,'2026-10-02 09:43:11',0,1,0);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY3EV07HDTAJ5EZPYHVY0','01M3XZY3EV13NXNY93HM7QE27R','subheadline','Subheadline','text','TEXT',1,0,NULL,NULL,NULL,NULL,3,'2026-10-02 09:43:11',0,1,0);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY3EVVVTZT4M0B0SG0HQF','01M3XZY3EV13NXNY93HM7QE27R','body','Body','text','TEXT',0,0,NULL,NULL,NULL,NULL,4,'2026-10-02 09:43:11',0,1,0);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY3EV65PCH6WZKJPBQ0B3','01M3XZY3EV13NXNY93HM7QE27R','cta_text','CTA text','string','TEXT',0,0,NULL,NULL,NULL,NULL,5,'2026-10-02 09:43:11',0,1,0);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY3EWEHCCA3V13C39KMF8','01M3XZY3EV13NXNY93HM7QE27R','cta_href','CTA link','string','TEXT',0,0,NULL,NULL,NULL,NULL,6,'2026-10-02 09:43:11',0,1,0);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY3EW4YWVDC380CQK53RY','01M3XZY3EV13NXNY93HM7QE27R','media_path','Image','image','TEXT',0,0,NULL,NULL,NULL,NULL,7,'2026-10-02 09:43:11',0,1,0);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY3EWT3AA5ZKXJC2F8R6W','01M3XZY3EV13NXNY93HM7QE27R','media_path_alt','Image alt text','string','TEXT',0,0,NULL,NULL,NULL,NULL,8,'2026-10-02 09:43:11',0,1,0);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY3EWRJM75371QTN25RS3','01M3XZY3EV13NXNY93HM7QE27R','kind','Kind','select','TEXT',0,0,NULL,'{"options":["standard","landing"]}',NULL,NULL,9,'2026-10-02 09:43:11',0,1,0);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY3EWXWP1WXTA4D13ZAR5','01M3XZY3EV13NXNY93HM7QE27R','blocks','Blocks','blocks','JSON',0,0,NULL,'{"allowedTypes":["body_prose","cta","faq","client_gallery"],"retiredTypes":[],"minItems":0,"maxItems":100}',NULL,NULL,10,'2026-10-02 09:43:11',0,1,0);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY3MK10ZSXBNMNTRM37QQ','01M3XZY3MKGTT1KK88CWBRNMPS','title','Title','string','TEXT',1,0,NULL,NULL,NULL,NULL,0,'2026-10-02 09:43:11',0,1,0);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY3MKEXAKV8YFB366DX4P','01M3XZY3MKGTT1KK88CWBRNMPS','excerpt','Excerpt','text','TEXT',0,0,NULL,NULL,NULL,NULL,1,'2026-10-02 09:43:11',0,1,0);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY3MKXDDPXDP6J168KVD5','01M3XZY3MKGTT1KK88CWBRNMPS','blocks','Blocks','blocks','JSON',0,0,NULL,'{"allowedTypes":["body_prose","cta","faq","client_gallery"],"retiredTypes":[],"minItems":0,"maxItems":100}',NULL,NULL,2,'2026-10-02 09:43:11',0,1,0);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY3T0FZ514X48EXSZFKAW','01M3XZY3T0V3DSWB9HCHS3QS1Y','title','Title','string','TEXT',1,0,NULL,NULL,NULL,NULL,0,'2026-10-02 09:43:12',0,1,0);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY3T0TGHDVD3N40VB3KQN','01M3XZY3T0V3DSWB9HCHS3QS1Y','eyebrow','Eyebrow','text','TEXT',1,0,NULL,NULL,NULL,NULL,1,'2026-10-02 09:43:12',0,1,0);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY3T05RG6EK5F2N6XW24C','01M3XZY3T0V3DSWB9HCHS3QS1Y','heading','Heading','text','TEXT',1,0,NULL,NULL,NULL,NULL,2,'2026-10-02 09:43:12',0,1,0);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY3T08H7SJARRVM9CN9H7','01M3XZY3T0V3DSWB9HCHS3QS1Y','subheadline','Subheadline','text','TEXT',1,0,NULL,NULL,NULL,NULL,3,'2026-10-02 09:43:12',0,1,0);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY3T03WZA906SM6BXYHCN','01M3XZY3T0V3DSWB9HCHS3QS1Y','body','Body','text','TEXT',0,0,NULL,NULL,NULL,NULL,4,'2026-10-02 09:43:12',0,1,0);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY3T0FCNDQZBYNQ31VJMM','01M3XZY3T0V3DSWB9HCHS3QS1Y','cta_text','CTA text','string','TEXT',0,0,NULL,NULL,NULL,NULL,5,'2026-10-02 09:43:12',0,1,0);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY3T0ZHR4NKW1397J48Y4','01M3XZY3T0V3DSWB9HCHS3QS1Y','cta_href','CTA link','string','TEXT',0,0,NULL,NULL,NULL,NULL,6,'2026-10-02 09:43:12',0,1,0);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY3T0JZPNHA3QAEZPTA2H','01M3XZY3T0V3DSWB9HCHS3QS1Y','blocks','Blocks','blocks','JSON',0,0,NULL,'{"allowedTypes":["body_prose","cta","faq"],"retiredTypes":[],"minItems":0,"maxItems":100}',NULL,NULL,7,'2026-10-02 09:43:12',0,1,0);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY40A5G1MYXFCAQWF2KA1','01M3XZY40AXWRHDJ71CM8DBF8S','title','Title','string','TEXT',1,0,NULL,NULL,NULL,NULL,0,'2026-10-02 09:43:12',0,1,0);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY40AWH7ZXQBS65T2HX13','01M3XZY40AXWRHDJ71CM8DBF8S','excerpt','Excerpt','text','TEXT',0,0,NULL,NULL,NULL,NULL,1,'2026-10-02 09:43:12',0,1,0);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY40AM5MW2D00A4TS2ACE','01M3XZY40AXWRHDJ71CM8DBF8S','blocks','Blocks','blocks','JSON',0,0,NULL,'{"allowedTypes":["body_prose","cta","faq"],"retiredTypes":[],"minItems":0,"maxItems":100}',NULL,NULL,2,'2026-10-02 09:43:12',0,1,0);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY45F0MZZKWXKFK60E9DX','01M3XZY45FN4XAARD49GAEMBMB','site_name','Site name','string','TEXT',0,0,NULL,NULL,NULL,NULL,0,'2026-10-02 09:43:12',0,1,0);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY45FFDCYG6NEESHWQ8MT','01M3XZY45FN4XAARD49GAEMBMB','header','Header','json','JSON',0,0,NULL,NULL,NULL,NULL,1,'2026-10-02 09:43:12',0,1,0);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY45FAESV9X7Z9EW81CR3','01M3XZY45FN4XAARD49GAEMBMB','footer','Footer','json','JSON',0,0,NULL,NULL,NULL,NULL,2,'2026-10-02 09:43:12',0,1,0);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY45F5MXF40D74N44405W','01M3XZY45FN4XAARD49GAEMBMB','logo','Logo','json','JSON',0,0,NULL,NULL,NULL,NULL,3,'2026-10-02 09:43:12',0,1,0);
INSERT INTO "_emdash_fields" ("id","collection_id","slug","label","type","column_type","required","unique","default_value","validation","widget","options","sort_order","created_at","searchable","translatable","indexed") VALUES('01M3XZY45F6DRZAZXRE5NF06VT','01M3XZY45FN4XAARD49GAEMBMB','contact','Contact','json','JSON',0,0,NULL,NULL,NULL,NULL,4,'2026-10-02 09:43:12',0,1,0);
CREATE TABLE IF NOT EXISTS "_plugin_storage" ("plugin_id" text not null, "collection" text not null, "id" text not null, "data" text not null, "created_at" text default (datetime('now')), "updated_at" text default (datetime('now')), "revision" text default '0' not null, constraint "pk_plugin_storage" primary key ("plugin_id", "collection", "id"));
CREATE TABLE IF NOT EXISTS "_plugin_state" ("plugin_id" text primary key, "version" text not null, "status" text default 'installed' not null, "installed_at" text default (datetime('now')), "activated_at" text, "deactivated_at" text, "data" text, source TEXT NOT NULL DEFAULT 'config', marketplace_version TEXT, display_name TEXT, description TEXT, registry_publisher_did TEXT, registry_slug TEXT, "mcp_tools_enabled" integer default 0 not null, "mcp_tools_consent" text);
CREATE TABLE IF NOT EXISTS "_plugin_indexes" ("plugin_id" text not null, "collection" text not null, "index_name" text not null, "fields" text not null, "created_at" text default (datetime('now')), constraint "pk_plugin_indexes" primary key ("plugin_id", "collection", "index_name"));
CREATE TABLE IF NOT EXISTS "_emdash_widget_areas" ("id" text primary key, "name" text not null unique, "label" text not null, "description" text, "created_at" text default CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS "_emdash_widgets" ("id" text primary key, "area_id" text not null references "_emdash_widget_areas" ("id") on delete cascade, "sort_order" integer default 0 not null, "type" text not null, "title" text, "content" text, "menu_name" text, "component_id" text, "component_props" text, "created_at" text default CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS "users" ("id" text primary key, "email" text not null unique, "name" text, "avatar_url" text, "role" integer default 10 not null, "email_verified" integer default 0 not null, "data" text, "created_at" text default (datetime('now')), "updated_at" text default (datetime('now')), disabled INTEGER NOT NULL DEFAULT 0);
INSERT INTO "users" ("id","email","name","avatar_url","role","email_verified","data","created_at","updated_at","disabled") VALUES('01M3XZYDW7JME2A8VYE4M9E4NJ','dev@emdash.local','Dev Admin',NULL,50,1,NULL,'2026-10-02T09:43:22.246Z','2026-10-02T09:43:22.246Z',0);
CREATE TABLE IF NOT EXISTS "credentials" ("id" text primary key, "user_id" text not null, "public_key" blob not null, "counter" integer default 0 not null, "device_type" text not null, "backed_up" integer default 0 not null, "transports" text, "name" text, "created_at" text default (datetime('now')), "last_used_at" text default (datetime('now')), "algorithm" integer default -7 not null, constraint "credentials_user_fk" foreign key ("user_id") references "users" ("id") on delete cascade);
CREATE TABLE IF NOT EXISTS "auth_tokens" ("hash" text primary key, "user_id" text, "email" text, "type" text not null, "role" integer, "invited_by" text, "expires_at" text not null, "created_at" text default (datetime('now')), constraint "auth_tokens_user_fk" foreign key ("user_id") references "users" ("id") on delete cascade, constraint "auth_tokens_invited_by_fk" foreign key ("invited_by") references "users" ("id") on delete set null);
CREATE TABLE IF NOT EXISTS "oauth_accounts" ("provider" text not null, "provider_account_id" text not null, "user_id" text not null, "created_at" text default (datetime('now')), constraint "oauth_accounts_pk" primary key ("provider", "provider_account_id"), constraint "oauth_accounts_user_fk" foreign key ("user_id") references "users" ("id") on delete cascade);
CREATE TABLE IF NOT EXISTS "allowed_domains" ("domain" text primary key, "default_role" integer default 20 not null, "enabled" integer default 1 not null, "created_at" text default (datetime('now')));
CREATE TABLE IF NOT EXISTS "auth_challenges" ("challenge" text primary key, "type" text not null, "user_id" text, "data" text, "expires_at" text not null, "created_at" text default (datetime('now')));
CREATE TABLE IF NOT EXISTS "_emdash_sections" ("id" text primary key, "slug" text not null unique, "title" text not null, "description" text, "keywords" text, "content" text not null, "preview_media_id" text, "source" text default 'user' not null, "theme_id" text, "created_at" text default CURRENT_TIMESTAMP, "updated_at" text default CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS "_emdash_api_tokens" ("id" text primary key, "name" text not null, "token_hash" text not null unique, "prefix" text not null, "user_id" text not null, "scopes" text not null, "expires_at" text, "last_used_at" text, "created_at" text default (datetime('now')), constraint "api_tokens_user_fk" foreign key ("user_id") references "users" ("id") on delete cascade);
INSERT INTO "_emdash_api_tokens" ("id","name","token_hash","prefix","user_id","scopes","expires_at","last_used_at","created_at") VALUES('01M3XZYKPZC3D2KM4YXF0KRS56','dev-bypass-token','G1xy6qJK_vXVN_qxhVFYBtKEHVuisiXbvQKZ6PuL5n0','ec_pat_6KnQ','01M3XZYDW7JME2A8VYE4M9E4NJ','["content:read","content:write","media:read","media:write","schema:read","schema:write","admin"]',NULL,'2026-10-02T09:43:28.625Z','2026-10-02 09:43:28');
CREATE TABLE IF NOT EXISTS "_emdash_oauth_tokens" ("token_hash" text primary key, "token_type" text not null, "user_id" text not null, "scopes" text not null, "client_type" text default 'cli' not null, "expires_at" text not null, "refresh_token_hash" text, "created_at" text default (datetime('now')), "client_id" text, constraint "oauth_tokens_user_fk" foreign key ("user_id") references "users" ("id") on delete cascade);
CREATE TABLE IF NOT EXISTS "_emdash_device_codes" ("device_code" text primary key, "user_code" text not null unique, "scopes" text not null, "user_id" text, "status" text default 'pending' not null, "expires_at" text not null, "interval" integer default 5 not null, "created_at" text default (datetime('now')), "last_polled_at" text);
CREATE TABLE IF NOT EXISTS "_emdash_authorization_codes" ("code_hash" text primary key, "client_id" text not null, "redirect_uri" text not null, "user_id" text not null, "scopes" text not null, "code_challenge" text not null, "code_challenge_method" text default 'S256' not null, "resource" text, "expires_at" text not null, "created_at" text default (datetime('now')), constraint "auth_codes_user_fk" foreign key ("user_id") references "users" ("id") on delete cascade);
CREATE TABLE IF NOT EXISTS "_emdash_seo" ("collection" text not null, "content_id" text not null, "seo_title" text, "seo_description" text, "seo_image" text, "seo_canonical" text, "seo_no_index" integer default 0 not null, "created_at" text default (datetime('now')) not null, "updated_at" text default (datetime('now')) not null, constraint "_emdash_seo_pk" primary key ("collection", "content_id"));
CREATE TABLE IF NOT EXISTS "_emdash_oauth_clients" ("id" text primary key, "name" text not null, "redirect_uris" text not null, "scopes" text, "created_at" text default (datetime('now')), "updated_at" text default (datetime('now')));
CREATE TABLE IF NOT EXISTS "_emdash_cron_tasks" ("id" text primary key, "plugin_id" text not null, "task_name" text not null, "schedule" text not null, "is_oneshot" integer default 0 not null, "data" text, "next_run_at" text not null, "last_run_at" text, "status" text default 'idle' not null, "locked_at" text, "enabled" integer default 1 not null, "created_at" text default (datetime('now')), constraint "uq_cron_tasks_plugin_task" unique ("plugin_id", "task_name"));
CREATE TABLE IF NOT EXISTS "_emdash_comments" ("id" text primary key, "collection" text not null, "content_id" text not null, "parent_id" text references "_emdash_comments" ("id") on delete cascade, "author_name" text not null, "author_email" text not null, "author_user_id" text references "users" ("id") on delete set null, "body" text not null, "status" text default 'pending' not null, "ip_hash" text, "user_agent" text, "moderation_metadata" text, "created_at" text default (datetime('now')), "updated_at" text default (datetime('now')));
CREATE TABLE IF NOT EXISTS "_emdash_redirects" ("id" text primary key, "source" text not null, "destination" text not null, "type" integer default 301 not null, "is_pattern" integer default 0 not null, "enabled" integer default 1 not null, "hits" integer default 0 not null, "last_hit_at" text, "group_name" text, "auto" integer default 0 not null, "created_at" text default (datetime('now')), "updated_at" text default (datetime('now')), "config_revision" text default '0' not null, "source_guard" integer default 0 not null, "write_generation" integer default 0 not null);
INSERT INTO "_emdash_redirects" ("id","source","destination","type","is_pattern","enabled","hits","last_hit_at","group_name","auto","created_at","updated_at","config_revision","source_guard","write_generation") VALUES('01M3XZY4BQWMJ9KKN5DR7Y036J','/old-offer','/spring-sale',301,0,1,0,NULL,NULL,0,'2026-10-02T09:43:12.503Z','2026-10-02T09:43:12.503Z','01M3XZY4BQZFMKWWSA79NN850B',1,1);
CREATE TABLE IF NOT EXISTS "_emdash_404_log" ("id" text primary key, "path" text not null, "referrer" text, "user_agent" text, "ip" text, "created_at" text default (datetime('now')), "hits" integer default 1 not null, "last_seen_at" text);
CREATE TABLE IF NOT EXISTS "_emdash_rate_limits" ("key" text not null, "window" text not null, "count" integer default 1 not null, constraint "pk_rate_limits" primary key ("key", "window"));
CREATE TABLE IF NOT EXISTS "content_taxonomies" ("collection" text not null, "entry_id" text not null, "taxonomy_id" text not null, "status" TEXT, "scheduled_at" TEXT, "deleted_at" TEXT, "locale" TEXT, "published_at" TEXT, "created_at" TEXT, constraint "content_taxonomies_pk" primary key ("collection", "entry_id", "taxonomy_id"));
CREATE TABLE IF NOT EXISTS "_emdash_menu_items" ("id" text primary key, "menu_id" text not null, "parent_id" text, "sort_order" integer default 0 not null, "type" text not null, "reference_collection" text, "reference_id" text, "custom_url" text, "label" text not null, "title_attr" text, "target" text, "css_classes" text, "created_at" text default (datetime('now')), "locale" text default 'en' not null, "translation_group" text);
INSERT INTO "_emdash_menu_items" ("id","menu_id","parent_id","sort_order","type","reference_collection","reference_id","custom_url","label","title_attr","target","css_classes","created_at","locale","translation_group") VALUES('01M3XZYKK26PXKN0T5VYTETHZD','01M3XZY4A8K4EK49WCJNDX8QZ0',NULL,0,'custom',NULL,NULL,'/','Home',NULL,NULL,NULL,'2026-10-02T09:43:28.098Z','en','01M3XZYKK26PXKN0T5VYTETHZD');
INSERT INTO "_emdash_menu_items" ("id","menu_id","parent_id","sort_order","type","reference_collection","reference_id","custom_url","label","title_attr","target","css_classes","created_at","locale","translation_group") VALUES('01M3XZYKK7DZP621TB7WSYNFFF','01M3XZY4A8K4EK49WCJNDX8QZ0',NULL,1,'collection','locations','01M3XZYD9H16RMG93J5SJHF8NG',NULL,'North Town',NULL,NULL,NULL,'2026-10-02T09:43:28.103Z','en','01M3XZYKK7DZP621TB7WSYNFFF');
INSERT INTO "_emdash_menu_items" ("id","menu_id","parent_id","sort_order","type","reference_collection","reference_id","custom_url","label","title_attr","target","css_classes","created_at","locale","translation_group") VALUES('01M3XZYKKCQ34PA3QGSH1QBSS2','01M3XZY4A8K4EK49WCJNDX8QZ0',NULL,2,'custom',NULL,NULL,'#','Towns',NULL,NULL,NULL,'2026-10-02T09:43:28.108Z','en','01M3XZYKKCQ34PA3QGSH1QBSS2');
INSERT INTO "_emdash_menu_items" ("id","menu_id","parent_id","sort_order","type","reference_collection","reference_id","custom_url","label","title_attr","target","css_classes","created_at","locale","translation_group") VALUES('01M3XZYKKHF4V2VRXKK0H25T1E','01M3XZY4A8K4EK49WCJNDX8QZ0','01M3XZYKKCQ34PA3QGSH1QBSS2',0,'collection','locations','01M3XZYD9H16RMG93J5SJHF8NG',NULL,'North Town',NULL,NULL,NULL,'2026-10-02T09:43:28.113Z','en','01M3XZYKKHF4V2VRXKK0H25T1E');
INSERT INTO "_emdash_menu_items" ("id","menu_id","parent_id","sort_order","type","reference_collection","reference_id","custom_url","label","title_attr","target","css_classes","created_at","locale","translation_group") VALUES('01M3XZYKKVTBSY7E6W7714SGQC','01M3XZY4A8K4EK49WCJNDX8QZ0','01M3XZYKKCQ34PA3QGSH1QBSS2',1,'collection','locations','01M3XZYDB2X5F56R8KR4Q4PKJC',NULL,'South Town',NULL,NULL,NULL,'2026-10-02T09:43:28.123Z','en','01M3XZYKKVTBSY7E6W7714SGQC');
INSERT INTO "_emdash_menu_items" ("id","menu_id","parent_id","sort_order","type","reference_collection","reference_id","custom_url","label","title_attr","target","css_classes","created_at","locale","translation_group") VALUES('01M3XZYKKZJM8K43869F0SQ4H7','01M3XZY4A8K4EK49WCJNDX8QZ0',NULL,3,'custom',NULL,NULL,'/spring-sale','Spring Sale',NULL,NULL,NULL,'2026-10-02T09:43:28.127Z','en','01M3XZYKKZJM8K43869F0SQ4H7');
INSERT INTO "_emdash_menu_items" ("id","menu_id","parent_id","sort_order","type","reference_collection","reference_id","custom_url","label","title_attr","target","css_classes","created_at","locale","translation_group") VALUES('01M3XZYKME56H5BH83J4Y091KN','01M3XZY4B4A86DWKXQK7C8NSH3',NULL,0,'custom',NULL,NULL,'/','Home',NULL,NULL,NULL,'2026-10-02T09:43:28.142Z','en','01M3XZYKME56H5BH83J4Y091KN');
INSERT INTO "_emdash_menu_items" ("id","menu_id","parent_id","sort_order","type","reference_collection","reference_id","custom_url","label","title_attr","target","css_classes","created_at","locale","translation_group") VALUES('01M3XZYKMKPVM7JBAKF9V2MZCV','01M3XZY4B4A86DWKXQK7C8NSH3',NULL,1,'collection','locations','01M3XZYDB2X5F56R8KR4Q4PKJC',NULL,'South Town',NULL,NULL,NULL,'2026-10-02T09:43:28.147Z','en','01M3XZYKMKPVM7JBAKF9V2MZCV');
CREATE TABLE IF NOT EXISTS "_emdash_menus" ("id" text primary key, "name" text not null, "label" text not null, "created_at" text default (datetime('now')), "updated_at" text default (datetime('now')), "locale" text default 'en' not null, "translation_group" text, constraint "_emdash_menus_name_locale_unique" unique ("name", "locale"));
INSERT INTO "_emdash_menus" ("id","name","label","created_at","updated_at","locale","translation_group") VALUES('01M3XZY4A8K4EK49WCJNDX8QZ0','primary','Primary','2026-10-02T09:43:12.457Z','2026-10-02T09:43:12.457Z','en','01M3XZY4A8K4EK49WCJNDX8QZ0');
INSERT INTO "_emdash_menus" ("id","name","label","created_at","updated_at","locale","translation_group") VALUES('01M3XZY4B4A86DWKXQK7C8NSH3','footer','Footer','2026-10-02T09:43:12.484Z','2026-10-02T09:43:12.484Z','en','01M3XZY4B4A86DWKXQK7C8NSH3');
CREATE TABLE IF NOT EXISTS "taxonomies" ("id" text primary key, "name" text not null, "slug" text not null, "label" text not null, "parent_id" text, "data" text, "locale" text default 'en' not null, "translation_group" text, "sort_order" integer default 0 not null, constraint "taxonomies_name_slug_locale_unique" unique ("name", "slug", "locale"), constraint "taxonomies_parent_fk" foreign key ("parent_id") references "taxonomies" ("id") on delete set null);
CREATE TABLE IF NOT EXISTS "_emdash_taxonomy_defs" ("id" text primary key, "name" text not null, "label" text not null, "label_singular" text, "hierarchical" integer default 0, "collections" text, "created_at" text default (datetime('now')), "locale" text default 'en' not null, "translation_group" text, constraint "_emdash_taxonomy_defs_name_locale_unique" unique ("name", "locale"));
INSERT INTO "_emdash_taxonomy_defs" ("id","name","label","label_singular","hierarchical","collections","created_at","locale","translation_group") VALUES('taxdef_category','category','Categories','Category',1,'["posts"]','2026-10-02 09:43:08','en','taxdef_category');
INSERT INTO "_emdash_taxonomy_defs" ("id","name","label","label_singular","hierarchical","collections","created_at","locale","translation_group") VALUES('taxdef_tag','tag','Tags','Tag',0,'["posts"]','2026-10-02 09:43:08','en','taxdef_tag');
CREATE TABLE IF NOT EXISTS "_emdash_content_bylines" ("id" text primary key, "collection_slug" text not null, "content_id" text not null, "byline_id" text not null, "sort_order" integer default 0 not null, "role_label" text, "created_at" text default (datetime('now')), constraint "content_bylines_unique" unique ("collection_slug", "content_id", "byline_id"));
CREATE TABLE IF NOT EXISTS "_emdash_bylines" ("id" text primary key, "slug" text not null, "display_name" text not null, "bio" text, "avatar_media_id" text references "media" ("id") on delete set null, "website_url" text, "user_id" text references "users" ("id") on delete set null, "is_guest" integer default 0 not null, "created_at" text default (datetime('now')), "updated_at" text default (datetime('now')), "locale" text default 'en' not null, "translation_group" text, constraint "_emdash_bylines_slug_locale_unique" unique ("slug", "locale"));
CREATE TABLE IF NOT EXISTS "_emdash_byline_fields" ("id" text primary key, "slug" text not null unique, "label" text not null, "type" text not null, "required" integer default 0 not null, "translatable" integer default 1 not null, "validation" text, "sort_order" integer default 0 not null, "created_at" text default (datetime('now')), "updated_at" text default (datetime('now')));
CREATE TABLE IF NOT EXISTS "_emdash_byline_field_values" ("byline_id" text not null references "_emdash_bylines" ("id") on delete cascade, "field_id" text not null references "_emdash_byline_fields" ("id") on delete cascade, "value" text, "created_at" text default (datetime('now')), "updated_at" text default (datetime('now')), constraint "_emdash_byline_field_values_pk" primary key ("byline_id", "field_id"));
CREATE TABLE IF NOT EXISTS "_emdash_byline_field_group_values" ("translation_group" text not null, "field_id" text not null references "_emdash_byline_fields" ("id") on delete cascade, "value" text, "created_at" text default (datetime('now')), "updated_at" text default (datetime('now')), constraint "_emdash_byline_field_group_values_pk" primary key ("translation_group", "field_id"));
CREATE TABLE IF NOT EXISTS "_emdash_content_references" ("id" text primary key, "relation_id" text not null, "parent_group" text not null, "child_group" text not null, "sort_order" integer default 0 not null, "created_at" text default (datetime('now')), constraint "content_references_unique" unique ("relation_id", "parent_group", "child_group"));
CREATE TABLE IF NOT EXISTS "_emdash_comment_reactions" ("id" text primary key, "comment_id" text not null references "_emdash_comments" ("id") on delete cascade, "reaction" text default 'like' not null, "voter_hash" text not null, "created_at" text default (datetime('now')));
CREATE TABLE IF NOT EXISTS "_emdash_media_usage_sources" ("source_key" text primary key, "source_type" text not null, "collection_slug" text, "content_id" text, "source_variant" text not null, "locale" text, "translation_group" text, "content_slug" text, "content_title" text, "content_status" text, "content_scheduled_at" text, "content_deleted_at" text, "revision_id" text, "current_generation" text not null, "schema_version" integer default 1 not null, "indexed_at" text default (datetime('now')) not null, "created_at" text default (datetime('now')), "updated_at" text default (datetime('now')), "source_updated_at" text, "source_version" integer, "source_fingerprint" text, "source_completeness" text default 'unknown' not null, "last_attempted_at" text, "last_error_code" text, "collection_id" text, "identity_version" integer);
INSERT INTO "_emdash_media_usage_sources" ("source_key","source_type","collection_slug","content_id","source_variant","locale","translation_group","content_slug","content_title","content_status","content_scheduled_at","content_deleted_at","revision_id","current_generation","schema_version","indexed_at","created_at","updated_at","source_updated_at","source_version","source_fingerprint","source_completeness","last_attempted_at","last_error_code","collection_id","identity_version") VALUES('content:01M3XZY3EV13NXNY93HM7QE27R:01M3XZYD5SXNEK2FYRW1NY9XXY:columns','content','pages','01M3XZYD5SXNEK2FYRW1NY9XXY','columns','en','01M3XZYD5SXNEK2FYRW1NY9XXY','home','Fixture Site','published',NULL,NULL,'01M3XZYD6GPC0J7BJZ8CF85S8Y','01M3XZYDKEG5Z1BH8EE10S0VAA',2,'2026-10-02T09:43:21.966Z','2026-10-02 09:43:21','2026-10-02T09:43:21.966Z','2026-10-02T09:43:21.548Z',2,'media-usage-projection:v1:sha256:3cfd9d5ca3607873f200c83d7abb9d8d3324d97f19801f43e2f535a191ff3e8b','complete','2026-10-02T09:43:21.966Z',NULL,'01M3XZY3EV13NXNY93HM7QE27R',1);
INSERT INTO "_emdash_media_usage_sources" ("source_key","source_type","collection_slug","content_id","source_variant","locale","translation_group","content_slug","content_title","content_status","content_scheduled_at","content_deleted_at","revision_id","current_generation","schema_version","indexed_at","created_at","updated_at","source_updated_at","source_version","source_fingerprint","source_completeness","last_attempted_at","last_error_code","collection_id","identity_version") VALUES('content:01M3XZY3EV13NXNY93HM7QE27R:01M3XZYD7QMS2DARH2156AWF1H:columns','content','pages','01M3XZYD7QMS2DARH2156AWF1H','columns','en','01M3XZYD7QMS2DARH2156AWF1H','about','About the fixture','published',NULL,NULL,'01M3XZYD83AWMY03N1XJ6D61G4','01M3XZYDM0KK4JHJGMK7F2JAGP',2,'2026-10-02T09:43:21.984Z','2026-10-02 09:43:21','2026-10-02T09:43:21.984Z','2026-10-02T09:43:21.600Z',2,'media-usage-projection:v1:sha256:ab4da57e438a305253f3030cf81dc5886a95741365c84bbdfffb3497852705ed','complete','2026-10-02T09:43:21.984Z',NULL,'01M3XZY3EV13NXNY93HM7QE27R',1);
INSERT INTO "_emdash_media_usage_sources" ("source_key","source_type","collection_slug","content_id","source_variant","locale","translation_group","content_slug","content_title","content_status","content_scheduled_at","content_deleted_at","revision_id","current_generation","schema_version","indexed_at","created_at","updated_at","source_updated_at","source_version","source_fingerprint","source_completeness","last_attempted_at","last_error_code","collection_id","identity_version") VALUES('content:01M3XZY3MKGTT1KK88CWBRNMPS:01M3XZYD9H16RMG93J5SJHF8NG:columns','content','locations','01M3XZYD9H16RMG93J5SJHF8NG','columns','en','01M3XZYD9H16RMG93J5SJHF8NG','north-town','North Town','published',NULL,NULL,'01M3XZYDA146RD0R494Z15P3Q2','01M3XZYDP8G4JRSRV65T9GZ3QM',2,'2026-10-02T09:43:22.056Z','2026-10-02 09:43:22','2026-10-02T09:43:22.056Z','2026-10-02T09:43:21.662Z',2,'media-usage-projection:v1:sha256:771c5d8df64b4d94a26f72d98bbf6e17c486493d4675d474d538432181e376d0','complete','2026-10-02T09:43:22.056Z',NULL,'01M3XZY3MKGTT1KK88CWBRNMPS',1);
INSERT INTO "_emdash_media_usage_sources" ("source_key","source_type","collection_slug","content_id","source_variant","locale","translation_group","content_slug","content_title","content_status","content_scheduled_at","content_deleted_at","revision_id","current_generation","schema_version","indexed_at","created_at","updated_at","source_updated_at","source_version","source_fingerprint","source_completeness","last_attempted_at","last_error_code","collection_id","identity_version") VALUES('content:01M3XZY3MKGTT1KK88CWBRNMPS:01M3XZYDB2X5F56R8KR4Q4PKJC:columns','content','locations','01M3XZYDB2X5F56R8KR4Q4PKJC','columns','en','01M3XZYDB2X5F56R8KR4Q4PKJC','south-town','South Town','published',NULL,NULL,'01M3XZYDBBY5ZD84NKDSHBECY4','01M3XZYDPVV6QFMFPTPB7GGDWJ',2,'2026-10-02T09:43:22.076Z','2026-10-02 09:43:22','2026-10-02T09:43:22.076Z','2026-10-02T09:43:21.704Z',2,'media-usage-projection:v1:sha256:bc270f6116d257166c28f788478ae2de59b95f43f385df37b34b56a0dbd1278a','complete','2026-10-02T09:43:22.076Z',NULL,'01M3XZY3MKGTT1KK88CWBRNMPS',1);
INSERT INTO "_emdash_media_usage_sources" ("source_key","source_type","collection_slug","content_id","source_variant","locale","translation_group","content_slug","content_title","content_status","content_scheduled_at","content_deleted_at","revision_id","current_generation","schema_version","indexed_at","created_at","updated_at","source_updated_at","source_version","source_fingerprint","source_completeness","last_attempted_at","last_error_code","collection_id","identity_version") VALUES('content:01M3XZY3T0V3DSWB9HCHS3QS1Y:01M3XZYDCMAJA3VS48BPGGQ24D:columns','content','spring_sale','01M3XZYDCMAJA3VS48BPGGQ24D','columns','en','01M3XZYDCMAJA3VS48BPGGQ24D','spring-sale','Spring Sale','published',NULL,NULL,'01M3XZYDD4EGJRKBJ12JYM8FQQ','01M3XZYDS3NVHBXN929QS44WT3',2,'2026-10-02T09:43:22.147Z','2026-10-02 09:43:22','2026-10-02T09:43:22.147Z','2026-10-02T09:43:21.761Z',2,'media-usage-projection:v1:sha256:c4b44b627c5bfe57c990c7cbd599a33e296e3c75deccdef0ea5c8ee9a8fc0cd2','complete','2026-10-02T09:43:22.147Z',NULL,'01M3XZY3T0V3DSWB9HCHS3QS1Y',1);
INSERT INTO "_emdash_media_usage_sources" ("source_key","source_type","collection_slug","content_id","source_variant","locale","translation_group","content_slug","content_title","content_status","content_scheduled_at","content_deleted_at","revision_id","current_generation","schema_version","indexed_at","created_at","updated_at","source_updated_at","source_version","source_fingerprint","source_completeness","last_attempted_at","last_error_code","collection_id","identity_version") VALUES('content:01M3XZY45FN4XAARD49GAEMBMB:site:main:columns','content','site','site:main','columns','en','site:main',NULL,'site:main','published',NULL,NULL,'01M3XZYDF4F9PZRWMVRJ825QCN','01M3XZYDTZHMD97MYAXZCAHSHS',2,'2026-10-02T09:43:22.208Z','2026-10-02 09:43:22','2026-10-02T09:43:22.208Z','2026-10-02T09:43:21.825Z',2,'media-usage-projection:v1:sha256:74f9c8b1e82b2db69a99fcdef2f6b20e721acbe3da62d6c094fc893b7efd0274','complete','2026-10-02T09:43:22.208Z',NULL,'01M3XZY45FN4XAARD49GAEMBMB',1);
CREATE TABLE IF NOT EXISTS "_emdash_media_usage" ("id" text primary key, "source_key" text not null, "generation" text not null, "field_slug" text not null, "field_path" text not null, "occurrence_index" integer default 0 not null, "reference_type" text not null, "media_id" text, "provider" text default 'local' not null, "provider_asset_id" text not null, "media_kind" text, "mime_type" text, "created_at" text default (datetime('now')), "cleanup_lease_token" text);
INSERT INTO "_emdash_media_usage" ("id","source_key","generation","field_slug","field_path","occurrence_index","reference_type","media_id","provider","provider_asset_id","media_kind","mime_type","created_at","cleanup_lease_token") VALUES('01M3XZYDKHHT7TC3WZZBVJB9MR','content:01M3XZY3EV13NXNY93HM7QE27R:01M3XZYD5SXNEK2FYRW1NY9XXY:columns','01M3XZYDKEG5Z1BH8EE10S0VAA','blocks','blocks.cg-home-1.images[0].media_path',0,'image_field','01M3XZYD5J9T4A8MEZ7V0F01ZJ','local','01M3XZYD5J9T4A8MEZ7V0F01ZJ','image','image/png','2026-10-02T09:43:21.966Z',NULL);
INSERT INTO "_emdash_media_usage" ("id","source_key","generation","field_slug","field_path","occurrence_index","reference_type","media_id","provider","provider_asset_id","media_kind","mime_type","created_at","cleanup_lease_token") VALUES('01M3XZYDKHMX27AZEK5337QPPW','content:01M3XZY3EV13NXNY93HM7QE27R:01M3XZYD5SXNEK2FYRW1NY9XXY:columns','01M3XZYDKEG5Z1BH8EE10S0VAA','blocks','blocks.cg-home-1.images[1].media_path',0,'image_field','01M3XZYD5J9T4A8MEZ7V0F01ZJ','local','01M3XZYD5J9T4A8MEZ7V0F01ZJ','image','image/png','2026-10-02T09:43:21.966Z',NULL);
INSERT INTO "_emdash_media_usage" ("id","source_key","generation","field_slug","field_path","occurrence_index","reference_type","media_id","provider","provider_asset_id","media_kind","mime_type","created_at","cleanup_lease_token") VALUES('01M3XZYDKH9TVN0E3NZWSN3AMX','content:01M3XZY3EV13NXNY93HM7QE27R:01M3XZYD5SXNEK2FYRW1NY9XXY:columns','01M3XZYDKEG5Z1BH8EE10S0VAA','media_path','media_path',0,'image_field','01M3XZYD5J9T4A8MEZ7V0F01ZJ','local','01M3XZYD5J9T4A8MEZ7V0F01ZJ','image','image/png','2026-10-02T09:43:21.966Z',NULL);
CREATE TABLE IF NOT EXISTS "_emdash_media_usage_index_status" ("adapter_id" text not null, "scope_type" text not null, "scope_key" text not null, "status" text not null, "schema_version" integer default 1 not null, "started_at" text, "completed_at" text, "cursor" text, "indexed_source_count" integer default 0 not null, "failed_source_count" integer default 0 not null, "last_error_code" text, "updated_at" text default (datetime('now')) not null, "collection_id" text, "change_epoch" bigint default 0 not null, "reconciliation_required" integer default 0 not null, "last_incremental_success_at" text, "capture_state" text, constraint "_emdash_media_usage_index_status_pk" primary key ("adapter_id", "scope_type", "scope_key"));
INSERT INTO "_emdash_media_usage_index_status" ("adapter_id","scope_type","scope_key","status","schema_version","started_at","completed_at","cursor","indexed_source_count","failed_source_count","last_error_code","updated_at","collection_id","change_epoch","reconciliation_required","last_incremental_success_at","capture_state") VALUES('content-media','collection','pages','complete',2,'2026-10-02T09:43:21.938Z','2026-10-02T09:43:22.015Z',NULL,2,0,NULL,'2026-10-02T09:43:22.015Z','01M3XZY3EV13NXNY93HM7QE27R',4,0,NULL,'active');
INSERT INTO "_emdash_media_usage_index_status" ("adapter_id","scope_type","scope_key","status","schema_version","started_at","completed_at","cursor","indexed_source_count","failed_source_count","last_error_code","updated_at","collection_id","change_epoch","reconciliation_required","last_incremental_success_at","capture_state") VALUES('content-media','collection','locations','complete',2,'2026-10-02T09:43:22.027Z','2026-10-02T09:43:22.105Z',NULL,2,0,NULL,'2026-10-02T09:43:22.105Z','01M3XZY3MKGTT1KK88CWBRNMPS',4,0,NULL,'active');
INSERT INTO "_emdash_media_usage_index_status" ("adapter_id","scope_type","scope_key","status","schema_version","started_at","completed_at","cursor","indexed_source_count","failed_source_count","last_error_code","updated_at","collection_id","change_epoch","reconciliation_required","last_incremental_success_at","capture_state") VALUES('content-media','collection','spring_sale','complete',2,'2026-10-02T09:43:22.120Z','2026-10-02T09:43:22.174Z',NULL,1,0,NULL,'2026-10-02T09:43:22.174Z','01M3XZY3T0V3DSWB9HCHS3QS1Y',2,0,NULL,'active');
INSERT INTO "_emdash_media_usage_index_status" ("adapter_id","scope_type","scope_key","status","schema_version","started_at","completed_at","cursor","indexed_source_count","failed_source_count","last_error_code","updated_at","collection_id","change_epoch","reconciliation_required","last_incremental_success_at","capture_state") VALUES('content-media','collection','blog','stale',1,NULL,NULL,NULL,0,0,'CONTENT_USAGE_STALE','2026-10-02T09:43:12.273Z','01M3XZY40AXWRHDJ71CM8DBF8S',0,1,NULL,'active');
INSERT INTO "_emdash_media_usage_index_status" ("adapter_id","scope_type","scope_key","status","schema_version","started_at","completed_at","cursor","indexed_source_count","failed_source_count","last_error_code","updated_at","collection_id","change_epoch","reconciliation_required","last_incremental_success_at","capture_state") VALUES('content-media','collection','site','complete',2,'2026-10-02T09:43:22.189Z','2026-10-02T09:43:22.238Z',NULL,1,0,NULL,'2026-10-02T09:43:22.238Z','01M3XZY45FN4XAARD49GAEMBMB',2,0,NULL,'active');
CREATE TABLE IF NOT EXISTS "_emdash_media_upload_attempts" ("storage_key" text primary key, "media_id" text not null, "status" text default 'active' not null, "created_at" text default (datetime('now')) not null, "updated_at" text default (datetime('now')) not null);
CREATE TABLE IF NOT EXISTS "_emdash_revision_prune_queue" ("collection" text not null, "entry_id" text not null, "revision_id" text not null, constraint "revision_prune_queue_pk" primary key ("collection", "entry_id"));
INSERT INTO "_emdash_revision_prune_queue" ("collection","entry_id","revision_id") VALUES('pages','01M3XZYD5SXNEK2FYRW1NY9XXY','01M3XZYD6GPC0J7BJZ8CF85S8Y');
INSERT INTO "_emdash_revision_prune_queue" ("collection","entry_id","revision_id") VALUES('pages','01M3XZYD7QMS2DARH2156AWF1H','01M3XZYD83AWMY03N1XJ6D61G4');
INSERT INTO "_emdash_revision_prune_queue" ("collection","entry_id","revision_id") VALUES('locations','01M3XZYD9H16RMG93J5SJHF8NG','01M3XZYDA146RD0R494Z15P3Q2');
INSERT INTO "_emdash_revision_prune_queue" ("collection","entry_id","revision_id") VALUES('locations','01M3XZYDB2X5F56R8KR4Q4PKJC','01M3XZYDBBY5ZD84NKDSHBECY4');
INSERT INTO "_emdash_revision_prune_queue" ("collection","entry_id","revision_id") VALUES('spring_sale','01M3XZYDCMAJA3VS48BPGGQ24D','01M3XZYDD4EGJRKBJ12JYM8FQQ');
INSERT INTO "_emdash_revision_prune_queue" ("collection","entry_id","revision_id") VALUES('site','site:main','01M3XZYDF4F9PZRWMVRJ825QCN');
CREATE TABLE IF NOT EXISTS "_emdash_media_usage_cleanup" ("task_key" text primary key, "lease_token" text, "lease_expires_at" text, "next_eligible_at" text not null, "cursor_created_at" text, "cursor_id" text, "scan_before_at" text, "consecutive_failures" integer default 0 not null, "last_started_at" text, "last_completed_at" text, "last_candidate_count" integer default 0 not null, "last_deleted_orphans" integer default 0 not null, "last_deleted_stale" integer default 0 not null, "last_deleted_abandoned" integer default 0 not null, "last_deleted_write_leases" integer default 0 not null, "last_backlog_lower_bound" integer default 0 not null, "last_scan_has_more" integer default 0 not null, "last_duration_ms" integer default 0 not null, "last_error_code" text, "updated_at" text default (datetime('now')) not null);
INSERT INTO "_emdash_media_usage_cleanup" ("task_key","lease_token","lease_expires_at","next_eligible_at","cursor_created_at","cursor_id","scan_before_at","consecutive_failures","last_started_at","last_completed_at","last_candidate_count","last_deleted_orphans","last_deleted_stale","last_deleted_abandoned","last_deleted_write_leases","last_backlog_lower_bound","last_scan_has_more","last_duration_ms","last_error_code","updated_at") VALUES('projection_gc',NULL,NULL,'1970-01-01T00:00:00.000Z',NULL,NULL,NULL,0,NULL,NULL,0,0,0,0,0,0,0,0,NULL,'2026-10-02 09:43:09');
CREATE TABLE IF NOT EXISTS "_emdash_media_usage_generation_writes" ("source_key" text not null, "generation" text not null, "lease_token" text primary key, "expires_at" text not null, "created_at" text default (datetime('now')) not null, constraint "_emdash_media_usage_generation_writes_source_generation" unique ("source_key", "generation"));
CREATE TABLE IF NOT EXISTS "_emdash_media_usage_cleanup_fence" ("task_key" text primary key, "generation_floor" text not null, "updated_at" text default (datetime('now')) not null);
CREATE TABLE IF NOT EXISTS "_emdash_media_usage_activation" ("task_key" text primary key, "state" text default 'expanded' not null, "runtime_generation" integer default 1 not null, "collection_cursor" text, "drain_confirmed_at" text, "lease_token" text, "lease_expires_at" text, "attempt_count" integer default 0 not null, "last_attempted_at" text, "last_error_code" text, "activated_at" text, "created_at" text default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) not null, "updated_at" text default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) not null, "media_usage_maintenance_turn" integer default 2 not null);
INSERT INTO "_emdash_media_usage_activation" ("task_key","state","runtime_generation","collection_cursor","drain_confirmed_at","lease_token","lease_expires_at","attempt_count","last_attempted_at","last_error_code","activated_at","created_at","updated_at","media_usage_maintenance_turn") VALUES('incremental_capture','active',1,NULL,'2026-10-02T09:43:10.581Z',NULL,NULL,1,'2026-10-02T09:43:10.581Z',NULL,'2026-10-02T09:43:10.595Z','2026-10-02T09:43:09.816Z','2026-10-02T09:43:10.595Z',2);
CREATE TABLE IF NOT EXISTS "_emdash_media_usage_work" ("collection_id" text not null, "collection_slug" text not null, "content_id" text not null, "change_epoch" bigint not null, "work_version" bigint default 1 not null, "state" text default 'pending' not null, "attempt_count" integer default 0 not null, "next_attempt_at" text not null, "lease_token" text, "lease_expires_at" text, "last_attempted_at" text, "last_error_code" text, "created_at" text default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) not null, "updated_at" text default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) not null, constraint "_emdash_media_usage_work_pk" primary key ("collection_id", "content_id"));
CREATE TABLE IF NOT EXISTS "_emdash_media_usage_collection_deletions" ("collection_id" text not null primary key, "collection_slug" text not null unique, "force_delete" integer not null, "state" text default 'pending' not null, "phase" text default 'fence' not null, "work_cursor" text, "source_key" text, "occurrence_cursor" text, "attempt_count" integer default 0 not null, "next_attempt_at" text not null, "lease_token" text, "lease_expires_at" text, "last_error_code" text, "created_at" text default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) not null, "updated_at" text default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) not null);
CREATE TABLE IF NOT EXISTS "_emdash_media_usage_reconciliations" ("collection_id" text not null primary key, "collection_slug" text not null, "run_token" text not null, "target_epoch" bigint, "field_fingerprint" text, "state" text default 'pending' not null, "phase" text default 'scan' not null, "scan_cursor" text, "scan_upper_id" text, "source_cursor" text, "source_upper_key" text, "attempt_count" integer default 0 not null, "next_attempt_at" text not null, "lease_token" text, "lease_expires_at" text, "last_error_code" text, "created_at" text default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) not null, "updated_at" text default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) not null);
CREATE TABLE IF NOT EXISTS "media_folders" ("id" text primary key, "name" text not null, "name_key" text not null unique);
INSERT INTO "media_folders" ("id","name","name_key") VALUES('01M3XZYKYMZ9AMC25HCCVHT9Z1','Brand','brand');
CREATE TABLE IF NOT EXISTS "_emdash_entry_locks" ("collection" text not null, "entry_id" text not null, "user_id" text not null references "users" ("id") on delete cascade, "token" text not null, "acquired_at" text not null, "expires_at" text not null, constraint "pk_emdash_entry_locks" primary key ("collection", "entry_id"));
CREATE TABLE IF NOT EXISTS "_emdash_redirect_write_lock" ("id" integer primary key, "token" text not null, "expires_at" integer not null, "generation" integer not null);
INSERT INTO "_emdash_redirect_write_lock" ("id","token","expires_at","generation") VALUES(1,'',0,1);
CREATE TABLE IF NOT EXISTS "_emdash_block_types" ("id" text primary key, "slug" text not null unique, "label" text not null, "description" text, "icon" text, "category" text, "current_version" integer default 1 not null, "source" text default 'user' not null, "created_at" text default (datetime('now')) not null, "updated_at" text default (datetime('now')) not null);
INSERT INTO "_emdash_block_types" ("id","slug","label","description","icon","category","current_version","source","created_at","updated_at") VALUES('01M3XZY3AF46FS43Z85PBDX4RA','body_prose','Body prose',NULL,NULL,NULL,1,'seed','2026-10-02 09:43:11','2026-10-02 09:43:11');
INSERT INTO "_emdash_block_types" ("id","slug","label","description","icon","category","current_version","source","created_at","updated_at") VALUES('01M3XZY3BB0NGE06XAGRCXMPH2','cta','Call to action',NULL,NULL,NULL,1,'seed','2026-10-02 09:43:11','2026-10-02 09:43:11');
INSERT INTO "_emdash_block_types" ("id","slug","label","description","icon","category","current_version","source","created_at","updated_at") VALUES('01M3XZY3C9TVXQDCGQYZZTXBXD','faq','FAQ',NULL,NULL,NULL,1,'seed','2026-10-02 09:43:11','2026-10-02 09:43:11');
INSERT INTO "_emdash_block_types" ("id","slug","label","description","icon","category","current_version","source","created_at","updated_at") VALUES('01M3XZY3D8DXD5043XH6619J4S','client_gallery','Client gallery',NULL,NULL,NULL,1,'seed','2026-10-02 09:43:11','2026-10-02 09:43:11');
CREATE TABLE IF NOT EXISTS "_emdash_block_type_versions" ("id" text primary key, "block_type_id" text not null, "version" integer not null, "fields" text not null, "fingerprint" text not null, "created_at" text default (datetime('now')) not null, "updated_at" text default (datetime('now')) not null, constraint "block_type_versions_type_fk" foreign key ("block_type_id") references "_emdash_block_types" ("id") on delete cascade);
INSERT INTO "_emdash_block_type_versions" ("id","block_type_id","version","fields","fingerprint","created_at","updated_at") VALUES('01M3XZY3AFCG54VWRAMAD3JVQ7','01M3XZY3AF46FS43Z85PBDX4RA',1,'[{"slug":"heading","label":"Heading","type":"text"},{"slug":"body","label":"Body","type":"text"},{"slug":"blocks","label":"Blocks","type":"repeater","validation":{"subFields":[{"slug":"heading","label":"Heading","type":"text"},{"slug":"content","label":"Content","type":"text"},{"slug":"shape","label":"Shape","type":"string"}]}}]','block-type:v1:sha256:36b2352232dcc2cdf0a25044b8dce6093c5adae181b65ea1ed2a91337ad78bab','2026-10-02 09:43:11','2026-10-02 09:43:11');
INSERT INTO "_emdash_block_type_versions" ("id","block_type_id","version","fields","fingerprint","created_at","updated_at") VALUES('01M3XZY3BBE8ATGJMC6RP4E2V5','01M3XZY3BB0NGE06XAGRCXMPH2',1,'[{"slug":"headline","label":"Headline","type":"string"},{"slug":"body","label":"Body","type":"text"},{"slug":"cta_text","label":"CTA text","type":"string"},{"slug":"cta_href","label":"CTA link","type":"string"}]','block-type:v1:sha256:5afcda1e3f324987c6c29df6a23ca201a0aa84ba4dbc523af3abd49923b2580b','2026-10-02 09:43:11','2026-10-02 09:43:11');
INSERT INTO "_emdash_block_type_versions" ("id","block_type_id","version","fields","fingerprint","created_at","updated_at") VALUES('01M3XZY3CAE06Q7Y759ZXF48VN','01M3XZY3C9TVXQDCGQYZZTXBXD',1,'[{"slug":"heading","label":"Heading","type":"text"},{"slug":"items","label":"Items","type":"repeater","validation":{"subFields":[{"slug":"question","label":"Question","type":"string"},{"slug":"answer","label":"Answer","type":"text"}]}}]','block-type:v1:sha256:d10165474c682d53c32233f2750b891b556a0c365f00d74d93c6e1511c04e567','2026-10-02 09:43:11','2026-10-02 09:43:11');
INSERT INTO "_emdash_block_type_versions" ("id","block_type_id","version","fields","fingerprint","created_at","updated_at") VALUES('01M3XZY3D8P2ZESQ86QEHBVS48','01M3XZY3D8DXD5043XH6619J4S',1,'[{"slug":"images","label":"Images","type":"repeater","validation":{"subFields":[{"slug":"slot","label":"Slot","type":"string"},{"slug":"media_path","label":"Image","type":"image"},{"slug":"media_path_alt","label":"Image alt text","type":"string"}]}},{"slug":"items","label":"Items","type":"repeater","validation":{"subFields":[{"slug":"title","label":"Title","type":"string"},{"slug":"description","label":"Description","type":"text"}]}},{"slug":"blocks","label":"Blocks","type":"repeater","validation":{"subFields":[{"slug":"content","label":"Content","type":"text"},{"slug":"shape","label":"Shape","type":"string"}]}},{"slug":"disclaimer","label":"Disclaimer","type":"text"}]','block-type:v1:sha256:6b7392b4b4f71bdaf13304e8bbe0342d5b0d548785e5ed08e602f8e5580649b5','2026-10-02 09:43:11','2026-10-02 09:43:11');
CREATE TABLE IF NOT EXISTS "_emdash_transfer_operations" ("id" text primary key, "kind" text not null, "state" text not null, "stage" text, "cursor" text, "progress" text, "options" text, "idempotency_key" text, "package_digest" text, "plan_digest" text, "origin_site_id" text, "staging_secret" text not null, "receipt" text, "error_code" text, "error_detail" text, "write_epoch" integer default 0 not null, "attempt_count" integer default 0 not null, "lease_token" text, "lease_expires_at" text, "runtime_generation" integer default 1 not null, "cancel_requested_at" text, "mutation_started_at" text, "created_by" text not null, "created_at" text default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) not null, "updated_at" text default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) not null, "completed_at" text, "expires_at" text, "staging_collected_at" text);
CREATE TABLE IF NOT EXISTS "_emdash_transfer_identity_map" ("origin_site_id" text not null, "entity_kind" text not null, "portable_id" text not null, "target_id" text not null, "operation_id" text not null, "created_at" text default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) not null, constraint "_emdash_transfer_identity_map_pk" primary key ("operation_id", "entity_kind", "portable_id"));
CREATE TABLE IF NOT EXISTS "_emdash_transfer_staged_files" ("operation_id" text not null references "_emdash_transfer_operations" ("id") on delete cascade, "path" text not null, "bytes" bigint not null, "sha256" text not null, "state" text default 'declared' not null, "verified_at" text, "logical_sha256" text, constraint "_emdash_transfer_staged_files_pk" primary key ("operation_id", "path"));
CREATE TABLE IF NOT EXISTS "_emdash_transfer_package_index" ("operation_id" text not null references "_emdash_transfer_operations" ("id") on delete cascade, "kind" text not null, "id" text not null, "group_id" text, "parent_id" text, "name_key" text, "depth" integer default 0 not null, constraint "_emdash_transfer_package_index_pk" primary key ("operation_id", "kind", "id"));
CREATE TABLE IF NOT EXISTS "_emdash_transfer_media_blobs" ("operation_id" text not null references "_emdash_transfer_operations" ("id") on delete cascade, "media_id" text not null, "sha256" text not null, "bytes" bigint not null, constraint "_emdash_transfer_media_blobs_pk" primary key ("operation_id", "media_id"));
CREATE TABLE IF NOT EXISTS "_emdash_transfer_approvals" ("id" text primary key, "status" text default 'pending' not null, "action" text not null, "user_id" text not null, "requested_by_token_id" text, "approved_by" text, "operation_id" text, "params_digest" text, "package_digest" text, "plan_digest" text, "expires_at" text not null, "created_at" text default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) not null, "decided_at" text, "consumed_at" text);
CREATE TABLE IF NOT EXISTS "_emdash_taxonomy_def_groups" ("id" text primary key, "name" text not null, "hierarchical" integer default 0 not null, "collections" text default '[]' not null, "created_at" text default (datetime('now')), constraint "_emdash_taxonomy_def_groups_name_unique" unique ("name"));
INSERT INTO "_emdash_taxonomy_def_groups" ("id","name","hierarchical","collections","created_at") VALUES('taxdef_category','category',1,'["posts"]','2026-10-02 09:43:10');
INSERT INTO "_emdash_taxonomy_def_groups" ("id","name","hierarchical","collections","created_at") VALUES('taxdef_tag','tag',0,'["posts"]','2026-10-02 09:43:10');
CREATE TABLE IF NOT EXISTS "_emdash_relations" ("id" text primary key, "slug" text not null, "parent_collection" text not null, "child_collection" text not null, "parent_label" text not null, "child_label" text not null, "parent_label_singular" text, "child_label_singular" text, "max_children_per_parent" integer, "max_parents_per_child" integer, "created_at" text default (datetime('now')), "updated_at" text default (datetime('now')), constraint "_emdash_relations_slug_unique" unique ("slug"));
CREATE TABLE IF NOT EXISTS "ec_pages" ("id" text primary key, "slug" text, "status" text default 'draft', "author_id" text, "primary_byline_id" text, "created_at" text default (datetime('now')), "updated_at" text default (datetime('now')), "published_at" text, "scheduled_at" text, "deleted_at" text, "version" integer default 1, "live_revision_id" text references "revisions" ("id"), "draft_revision_id" text references "revisions" ("id"), "locale" text default 'en' not null, "translation_group" text, "title" text default '' not null, "eyebrow" text default '' not null, "heading" text default '' not null, "subheadline" text default '' not null, "body" text, "cta_text" text, "cta_href" text, "media_path" text, "media_path_alt" text, "kind" text, "blocks" json default '[]' not null, constraint "ec_pages_slug_locale_unique" unique ("slug", "locale"));
INSERT INTO "ec_pages" ("id","slug","status","author_id","primary_byline_id","created_at","updated_at","published_at","scheduled_at","deleted_at","version","live_revision_id","draft_revision_id","locale","translation_group","title","eyebrow","heading","subheadline","body","cta_text","cta_href","media_path","media_path_alt","kind","blocks") VALUES('01M3XZYD5SXNEK2FYRW1NY9XXY','home','published',NULL,NULL,'2026-10-02T09:43:21.529Z','2026-10-02T09:43:21.548Z','2026-10-02T09:43:21.529Z',NULL,NULL,2,'01M3XZYD6GPC0J7BJZ8CF85S8Y',NULL,'en','01M3XZYD5SXNEK2FYRW1NY9XXY','Fixture Site','Fixture eyebrow','Fixture Site heading','A fixture subheadline for the e2e run','Fixture body copy.','See the sale','/spring-sale','{"provider":"local","id":"01M3XZYD5J9T4A8MEZ7V0F01ZJ","alt":"Fixture dice","width":800,"height":600,"mimeType":"image/png","filename":"dice.png","meta":{"storageKey":"01M3XZYD0SSG2XMH87JCDTGQ26.png"}}','Fixture dice','landing','[{"_type":"body_prose","_key":"bp-home-1","heading":"Fixture prose heading","body":"Fixture prose body.","blocks":[{"heading":"Fixture sub-block heading","content":"Fixture prose content.","shape":"paragraphs"}],"_version":1},{"_type":"faq","_key":"faq-home-1","heading":"Fixture FAQ","items":[{"question":"First fixture question?","answer":"First fixture answer."},{"question":"Second fixture question?","answer":"Second fixture answer."}],"_version":1},{"_type":"client_gallery","_key":"cg-home-1","images":[{"slot":"logo","media_path":{"provider":"local","id":"01M3XZYD5J9T4A8MEZ7V0F01ZJ","alt":"Fixture dice","width":800,"height":600,"mimeType":"image/png","filename":"dice.png","meta":{"storageKey":"01M3XZYD0SSG2XMH87JCDTGQ26.png"}},"media_path_alt":"Fixture dice"},{"slot":"card","media_path":{"provider":"local","id":"01M3XZYD5J9T4A8MEZ7V0F01ZJ","alt":"Fixture dice two","width":800,"height":600,"mimeType":"image/png","filename":"dice.png","meta":{"storageKey":"01M3XZYD0SSG2XMH87JCDTGQ26.png"}},"media_path_alt":"Fixture dice two"}],"items":[{"title":"Fixture clients","description":"Fixture client logos."}],"blocks":[{"content":"Fixture client gallery content.","shape":"cards"}],"disclaimer":"Fixture disclaimer.","_version":1}]');
INSERT INTO "ec_pages" ("id","slug","status","author_id","primary_byline_id","created_at","updated_at","published_at","scheduled_at","deleted_at","version","live_revision_id","draft_revision_id","locale","translation_group","title","eyebrow","heading","subheadline","body","cta_text","cta_href","media_path","media_path_alt","kind","blocks") VALUES('01M3XZYD7QMS2DARH2156AWF1H','about','published',NULL,NULL,'2026-10-02T09:43:21.591Z','2026-10-02T09:43:21.600Z','2026-10-02T09:43:21.591Z',NULL,NULL,2,'01M3XZYD83AWMY03N1XJ6D61G4',NULL,'en','01M3XZYD7QMS2DARH2156AWF1H','About the fixture','About','About the fixture','Unrouted pages entry',NULL,NULL,NULL,NULL,NULL,'standard','[{"_type":"body_prose","_key":"bp-about-1","heading":"About heading","body":"About body.","blocks":[{"content":"About content.","shape":"paragraphs"}],"_version":1}]');
CREATE TABLE IF NOT EXISTS "ec_locations" ("id" text primary key, "slug" text, "status" text default 'draft', "author_id" text, "primary_byline_id" text, "created_at" text default (datetime('now')), "updated_at" text default (datetime('now')), "published_at" text, "scheduled_at" text, "deleted_at" text, "version" integer default 1, "live_revision_id" text references "revisions" ("id"), "draft_revision_id" text references "revisions" ("id"), "locale" text default 'en' not null, "translation_group" text, "title" text default '' not null, "excerpt" text, "blocks" json default '[]' not null, constraint "ec_locations_slug_locale_unique" unique ("slug", "locale"));
INSERT INTO "ec_locations" ("id","slug","status","author_id","primary_byline_id","created_at","updated_at","published_at","scheduled_at","deleted_at","version","live_revision_id","draft_revision_id","locale","translation_group","title","excerpt","blocks") VALUES('01M3XZYD9H16RMG93J5SJHF8NG','north-town','published',NULL,NULL,'2026-10-02T09:43:21.649Z','2026-10-02T09:43:21.662Z','2026-10-02T09:43:21.649Z',NULL,NULL,2,'01M3XZYDA146RD0R494Z15P3Q2',NULL,'en','01M3XZYD9H16RMG93J5SJHF8NG','North Town','Fixture north town excerpt.','[{"_type":"faq","_key":"faq-north-1","heading":"North Town FAQ","items":[{"question":"Does the fixture serve north town?","answer":"Yes, at /locations/north-town."}],"_version":1}]');
INSERT INTO "ec_locations" ("id","slug","status","author_id","primary_byline_id","created_at","updated_at","published_at","scheduled_at","deleted_at","version","live_revision_id","draft_revision_id","locale","translation_group","title","excerpt","blocks") VALUES('01M3XZYDB2X5F56R8KR4Q4PKJC','south-town','published',NULL,NULL,'2026-10-02T09:43:21.698Z','2026-10-02T09:43:21.704Z','2026-10-02T09:43:21.698Z',NULL,NULL,2,'01M3XZYDBBY5ZD84NKDSHBECY4',NULL,'en','01M3XZYDB2X5F56R8KR4Q4PKJC','South Town','Fixture south town excerpt.','[{"_type":"body_prose","_key":"bp-south-1","heading":"South Town heading","body":"South Town body.","blocks":[{"content":"South Town content.","shape":"paragraphs"}],"_version":1}]');
CREATE TABLE IF NOT EXISTS "ec_spring_sale" ("id" text primary key, "slug" text, "status" text default 'draft', "author_id" text, "primary_byline_id" text, "created_at" text default (datetime('now')), "updated_at" text default (datetime('now')), "published_at" text, "scheduled_at" text, "deleted_at" text, "version" integer default 1, "live_revision_id" text references "revisions" ("id"), "draft_revision_id" text references "revisions" ("id"), "locale" text default 'en' not null, "translation_group" text, "title" text default '' not null, "eyebrow" text default '' not null, "heading" text default '' not null, "subheadline" text default '' not null, "body" text, "cta_text" text, "cta_href" text, "blocks" json default '[]' not null, constraint "ec_spring_sale_slug_locale_unique" unique ("slug", "locale"));
INSERT INTO "ec_spring_sale" ("id","slug","status","author_id","primary_byline_id","created_at","updated_at","published_at","scheduled_at","deleted_at","version","live_revision_id","draft_revision_id","locale","translation_group","title","eyebrow","heading","subheadline","body","cta_text","cta_href","blocks") VALUES('01M3XZYDCMAJA3VS48BPGGQ24D','spring-sale','published',NULL,NULL,'2026-10-02T09:43:21.748Z','2026-10-02T09:43:21.761Z','2026-10-02T09:43:21.748Z',NULL,NULL,2,'01M3XZYDD4EGJRKBJ12JYM8FQQ',NULL,'en','01M3XZYDCMAJA3VS48BPGGQ24D','Spring Sale','Offer','Spring Sale headline','Fixture offer subheadline','Fixture offer body.','Claim the offer','/spring-sale','[{"_type":"cta","_key":"cta-offer-1","headline":"Sale ends soon","body":"Fixture offer CTA body.","cta_text":"Claim now","cta_href":"/spring-sale","_version":1}]');
CREATE TABLE IF NOT EXISTS "ec_blog" ("id" text primary key, "slug" text, "status" text default 'draft', "author_id" text, "primary_byline_id" text, "created_at" text default (datetime('now')), "updated_at" text default (datetime('now')), "published_at" text, "scheduled_at" text, "deleted_at" text, "version" integer default 1, "live_revision_id" text references "revisions" ("id"), "draft_revision_id" text references "revisions" ("id"), "locale" text default 'en' not null, "translation_group" text, "title" text default '' not null, "excerpt" text, "blocks" json default '[]' not null, constraint "ec_blog_slug_locale_unique" unique ("slug", "locale"));
CREATE TABLE IF NOT EXISTS "ec_site" ("id" text primary key, "slug" text, "status" text default 'draft', "author_id" text, "primary_byline_id" text, "created_at" text default (datetime('now')), "updated_at" text default (datetime('now')), "published_at" text, "scheduled_at" text, "deleted_at" text, "version" integer default 1, "live_revision_id" text references "revisions" ("id"), "draft_revision_id" text references "revisions" ("id"), "locale" text default 'en' not null, "translation_group" text, "site_name" text, "header" json, "footer" json, "logo" json, "contact" json, constraint "ec_site_slug_locale_unique" unique ("slug", "locale"));
INSERT INTO "ec_site" ("id","slug","status","author_id","primary_byline_id","created_at","updated_at","published_at","scheduled_at","deleted_at","version","live_revision_id","draft_revision_id","locale","translation_group","site_name","header","footer","logo","contact") VALUES('site:main',NULL,'published',NULL,NULL,'2026-10-02T09:43:21.810Z','2026-10-02T09:43:21.825Z','2026-10-02T09:43:21.810Z',NULL,NULL,2,'01M3XZYDF4F9PZRWMVRJ825QCN',NULL,'en','site:main','Fixture Site',NULL,'{"tagline":"Fixture tagline"}',NULL,'{"email":"hello@fixture.example"}');
CREATE INDEX "idx_revisions_entry" on "revisions" ("collection", "entry_id");
CREATE INDEX "idx_media_content_hash" on "media" ("content_hash");
CREATE INDEX "idx_audit_actor" on "audit_logs" ("actor_id");
CREATE INDEX "idx_audit_action" on "audit_logs" ("action");
CREATE INDEX "idx_audit_timestamp" on "audit_logs" ("timestamp");
CREATE INDEX "idx_media_status" on "media" ("status");
CREATE UNIQUE INDEX "idx_fields_collection_slug" on "_emdash_fields" ("collection_id", "slug");
CREATE INDEX "idx_fields_collection" on "_emdash_fields" ("collection_id");
CREATE INDEX "idx_fields_sort" on "_emdash_fields" ("collection_id", "sort_order");
CREATE INDEX "idx_plugin_storage_list" on "_plugin_storage" ("plugin_id", "collection", "created_at");
CREATE INDEX "idx_widgets_area" on "_emdash_widgets" ("area_id", "sort_order");
CREATE INDEX "idx_users_email" on "users" ("email");
CREATE INDEX "idx_credentials_user" on "credentials" ("user_id");
CREATE INDEX "idx_auth_tokens_email" on "auth_tokens" ("email");
CREATE INDEX "idx_oauth_accounts_user" on "oauth_accounts" ("user_id");
CREATE INDEX "idx_auth_challenges_expires" on "auth_challenges" ("expires_at");
CREATE INDEX "idx_users_disabled" on "users" ("disabled");
CREATE INDEX "idx_sections_source" on "_emdash_sections" ("source");
CREATE INDEX "idx_media_mime_type" on "media" ("mime_type");
CREATE INDEX "idx_media_filename" on "media" ("filename");
CREATE INDEX "idx_media_created_at" on "media" ("created_at");
CREATE INDEX "idx_audit_resource" on "audit_logs" ("resource_type", "resource_id");
CREATE INDEX "idx_api_tokens_token_hash" on "_emdash_api_tokens" ("token_hash");
CREATE INDEX "idx_api_tokens_user_id" on "_emdash_api_tokens" ("user_id");
CREATE INDEX "idx_oauth_tokens_user_id" on "_emdash_oauth_tokens" ("user_id");
CREATE INDEX "idx_oauth_tokens_expires" on "_emdash_oauth_tokens" ("expires_at");
CREATE INDEX "idx_auth_codes_expires" on "_emdash_authorization_codes" ("expires_at");
CREATE INDEX idx_emdash_seo_collection
		ON _emdash_seo (collection)
	;
CREATE INDEX idx_plugin_state_source
		ON _plugin_state (source)
		WHERE source = 'marketplace'
	;
CREATE INDEX "idx_cron_tasks_due" on "_emdash_cron_tasks" ("enabled", "status", "next_run_at");
CREATE INDEX "idx_cron_tasks_plugin" on "_emdash_cron_tasks" ("plugin_id");
CREATE INDEX "idx_comments_content" on "_emdash_comments" ("collection", "content_id", "status");
CREATE INDEX "idx_comments_parent" on "_emdash_comments" ("parent_id");
CREATE INDEX "idx_comments_status" on "_emdash_comments" ("status", "created_at");
CREATE INDEX "idx_comments_author_email" on "_emdash_comments" ("author_email");
CREATE INDEX "idx_comments_author_user" on "_emdash_comments" ("author_user_id");
CREATE INDEX "idx_redirects_source" on "_emdash_redirects" ("source");
CREATE INDEX "idx_redirects_enabled" on "_emdash_redirects" ("enabled");
CREATE INDEX "idx_redirects_group" on "_emdash_redirects" ("group_name");
CREATE INDEX "idx_404_log_created" on "_emdash_404_log" ("created_at");
CREATE INDEX "idx_rate_limits_window" on "_emdash_rate_limits" ("window");
CREATE INDEX idx_comments_pending
		ON _emdash_comments (id)
		WHERE status = 'pending'
	;
CREATE INDEX idx_comments_approved
		ON _emdash_comments (id)
		WHERE status = 'approved'
	;
CREATE INDEX idx_comments_spam
		ON _emdash_comments (id)
		WHERE status = 'spam'
	;
CREATE INDEX idx_comments_trash
		ON _emdash_comments (id)
		WHERE status = 'trash'
	;
CREATE UNIQUE INDEX "idx_404_log_path_unique" on "_emdash_404_log" ("path");
CREATE INDEX "idx_404_log_last_seen" on "_emdash_404_log" ("last_seen_at");
CREATE INDEX idx_content_taxonomies_term ON content_taxonomies(taxonomy_id);
CREATE INDEX "idx_menu_items_menu" on "_emdash_menu_items" ("menu_id", "sort_order");
CREATE INDEX "idx_menu_items_parent" on "_emdash_menu_items" ("parent_id");
CREATE INDEX "idx__emdash_menu_items_locale" on "_emdash_menu_items" ("locale");
CREATE INDEX "idx__emdash_menu_items_translation_group" on "_emdash_menu_items" ("translation_group");
CREATE INDEX "idx__emdash_menus_locale" on "_emdash_menus" ("locale");
CREATE INDEX "idx__emdash_menus_translation_group" on "_emdash_menus" ("translation_group");
CREATE INDEX "idx_taxonomies_locale" on "taxonomies" ("locale");
CREATE INDEX "idx_taxonomies_translation_group" on "taxonomies" ("translation_group");
CREATE INDEX "idx_taxonomies_parent" on "taxonomies" ("parent_id");
CREATE INDEX "idx__emdash_taxonomy_defs_locale" on "_emdash_taxonomy_defs" ("locale");
CREATE INDEX "idx__emdash_taxonomy_defs_translation_group" on "_emdash_taxonomy_defs" ("translation_group");
CREATE INDEX idx_plugin_state_registry
			ON _plugin_state (source)
			WHERE source = 'registry'
		;
CREATE INDEX "idx_content_bylines_content" on "_emdash_content_bylines" ("collection_slug", "content_id", "sort_order");
CREATE INDEX "idx_content_bylines_byline" on "_emdash_content_bylines" ("byline_id");
CREATE INDEX "idx_bylines_slug" on "_emdash_bylines" ("slug");
CREATE INDEX "idx_bylines_display_name" on "_emdash_bylines" ("display_name");
CREATE UNIQUE INDEX "idx_bylines_user_id_locale_unique"
		ON "_emdash_bylines" (user_id, locale)
		WHERE user_id IS NOT NULL
	;
CREATE INDEX "idx__emdash_bylines_locale" on "_emdash_bylines" ("locale");
CREATE INDEX "idx__emdash_bylines_translation_group" on "_emdash_bylines" ("translation_group");
CREATE UNIQUE INDEX "idx_bylines_group_locale_unique"
		ON "_emdash_bylines" (translation_group, locale)
		WHERE translation_group IS NOT NULL
	;
CREATE INDEX "idx__emdash_byline_fields_sort_order" on "_emdash_byline_fields" ("sort_order");
CREATE INDEX "idx__emdash_byline_field_values_byline" on "_emdash_byline_field_values" ("byline_id");
CREATE INDEX "idx__emdash_byline_field_values_field" on "_emdash_byline_field_values" ("field_id");
CREATE INDEX "idx__emdash_byline_field_group_values_group" on "_emdash_byline_field_group_values" ("translation_group");
CREATE INDEX "idx__emdash_byline_field_group_values_field" on "_emdash_byline_field_group_values" ("field_id");
CREATE INDEX "idx__emdash_content_references_parent" on "_emdash_content_references" ("parent_group", "relation_id", "sort_order");
CREATE INDEX "idx__emdash_content_references_child" on "_emdash_content_references" ("child_group", "relation_id");
CREATE INDEX "idx__emdash_content_references_relation" on "_emdash_content_references" ("relation_id");
CREATE UNIQUE INDEX "idx_comment_reactions_unique" on "_emdash_comment_reactions" ("comment_id", "voter_hash", "reaction");
CREATE INDEX "idx_comment_reactions_comment" on "_emdash_comment_reactions" ("comment_id");
CREATE INDEX "idx_comment_reactions_voter" on "_emdash_comment_reactions" ("voter_hash", "created_at");
CREATE INDEX "idx__emdash_media_usage_sources_content" on "_emdash_media_usage_sources" ("source_type", "collection_slug", "content_id");
CREATE INDEX "idx__emdash_media_usage_sources_variant" on "_emdash_media_usage_sources" ("source_type", "source_variant");
CREATE INDEX "idx__emdash_media_usage_sources_locale" on "_emdash_media_usage_sources" ("collection_slug", "locale");
CREATE INDEX "idx__emdash_media_usage_sources_deleted" on "_emdash_media_usage_sources" ("content_deleted_at");
CREATE INDEX "idx__emdash_media_usage_sources_translation_group" on "_emdash_media_usage_sources" ("collection_slug", "translation_group");
CREATE UNIQUE INDEX "idx__emdash_media_usage_unique_occurrence" on "_emdash_media_usage" ("source_key", "generation", "field_path", "occurrence_index");
CREATE INDEX "idx__emdash_media_usage_provider_asset" on "_emdash_media_usage" ("provider", "provider_asset_id");
CREATE INDEX "idx__emdash_media_usage_source_generation" on "_emdash_media_usage" ("source_key", "generation");
CREATE INDEX "idx_taxonomies_name_locale" on "taxonomies" ("name", "locale");
CREATE INDEX "idx__emdash_media_usage_sources_completeness" on "_emdash_media_usage_sources" ("source_type", "collection_slug", "source_completeness");
CREATE INDEX "idx__emdash_media_usage_sources_fingerprint" on "_emdash_media_usage_sources" ("source_fingerprint");
CREATE INDEX "idx__emdash_media_usage_index_status_status" on "_emdash_media_usage_index_status" ("adapter_id", "status");
CREATE INDEX "idx__emdash_media_usage_media_source_generation" on "_emdash_media_usage" ("media_id", "source_key", "generation");
CREATE INDEX "idx_media_upload_attempts_media_id" on "_emdash_media_upload_attempts" ("media_id");
CREATE INDEX "idx_media_upload_attempts_status_created_at" on "_emdash_media_upload_attempts" ("status", "created_at");
CREATE INDEX "idx_media_storage_key" on "media" ("storage_key");
CREATE INDEX "idx_revision_prune_queue_revision_id" on "_emdash_revision_prune_queue" ("revision_id");
CREATE INDEX "idx__emdash_media_usage_cleanup_scan" on "_emdash_media_usage" ("created_at", "id", "source_key", "generation");
CREATE INDEX "idx__emdash_media_usage_generation_writes_expiry" on "_emdash_media_usage_generation_writes" ("expires_at", "lease_token");
CREATE INDEX "idx__emdash_media_usage_work_due" on "_emdash_media_usage_work" ("state", "next_attempt_at", "updated_at", "collection_id", "content_id");
CREATE INDEX "idx__emdash_media_usage_work_lease" on "_emdash_media_usage_work" ("state", "lease_expires_at", "collection_id", "content_id");
CREATE INDEX "idx__emdash_media_usage_work_operator" on "_emdash_media_usage_work" ("collection_id", "state", "updated_at", "content_id");
CREATE UNIQUE INDEX "idx__emdash_media_usage_status_collection" on "_emdash_media_usage_index_status" ("adapter_id", "scope_type", "collection_id");
CREATE INDEX "idx__emdash_media_usage_sources_identity" on "_emdash_media_usage_sources" ("source_type", "collection_id", "content_id", "source_variant");
CREATE INDEX "idx__emdash_media_usage_collection_deletions_due" on "_emdash_media_usage_collection_deletions" ("state", "next_attempt_at", "updated_at", "collection_id");
CREATE INDEX "idx__emdash_media_usage_collection_deletions_lease" on "_emdash_media_usage_collection_deletions" ("state", "lease_expires_at", "updated_at", "collection_id");
CREATE INDEX "idx__emdash_media_usage_collection_deletions_operator" on "_emdash_media_usage_collection_deletions" ("state", "updated_at", "collection_id");
CREATE INDEX "idx__emdash_media_usage_sources_collection_cursor" on "_emdash_media_usage_sources" ("source_type", "collection_id", "source_key");
CREATE INDEX "idx__emdash_media_usage_source_cursor" on "_emdash_media_usage" ("source_key", "id");
CREATE INDEX "idx__emdash_media_usage_reconciliations_due" on "_emdash_media_usage_reconciliations" ("state", "next_attempt_at", "updated_at", "collection_id");
CREATE INDEX "idx__emdash_media_usage_reconciliations_lease" on "_emdash_media_usage_reconciliations" ("state", "lease_expires_at", "updated_at", "collection_id");
CREATE INDEX "idx__emdash_media_usage_reconciliations_failed" on "_emdash_media_usage_reconciliations" ("state", "updated_at", "collection_id");
CREATE INDEX "idx__emdash_media_usage_status_reconciliation" on "_emdash_media_usage_index_status" ("adapter_id", "scope_type", "capture_state", "reconciliation_required", "collection_id");
CREATE INDEX "idx_content_taxonomies_group_lookup" on "content_taxonomies" ("taxonomy_id", "collection", "entry_id");
CREATE INDEX "idx_media_folder_id" on "media" ("folder_id");
CREATE INDEX "idx_emdash_entry_locks_user_id" on "_emdash_entry_locks" ("user_id");
CREATE UNIQUE INDEX idx_redirects_managed_source
		ON _emdash_redirects (source)
		WHERE source_guard = 1
	;
CREATE UNIQUE INDEX "idx_taxonomies_translation_group_locale_unique"
		ON taxonomies (translation_group, locale)
		WHERE translation_group IS NOT NULL
	;
CREATE UNIQUE INDEX "idx_block_type_versions_type_version" on "_emdash_block_type_versions" ("block_type_id", "version");
CREATE INDEX "idx_block_type_versions_type" on "_emdash_block_type_versions" ("block_type_id");
CREATE UNIQUE INDEX "idx__emdash_transfer_operations_idempotency" on "_emdash_transfer_operations" ("created_by", "kind", "idempotency_key");
CREATE UNIQUE INDEX idx__emdash_transfer_operations_active_import
		ON _emdash_transfer_operations (kind)
		WHERE kind = 'import'
			AND (
				state IN ('uploading', 'analyzing', 'planned', 'running', 'verifying')
				OR (state IN ('failed', 'cancelled') AND mutation_started_at IS NOT NULL)
			)
	;
CREATE INDEX "idx__emdash_transfer_operations_kind_state" on "_emdash_transfer_operations" ("kind", "state", "created_at");
CREATE INDEX "idx__emdash_transfer_operations_expires" on "_emdash_transfer_operations" ("state", "expires_at");
CREATE INDEX "idx__emdash_transfer_operations_uncollected" on "_emdash_transfer_operations" ("staging_collected_at", "state", "updated_at");
CREATE INDEX "idx__emdash_transfer_operations_created_by" on "_emdash_transfer_operations" ("created_by");
CREATE INDEX "idx__emdash_transfer_identity_map_target" on "_emdash_transfer_identity_map" ("operation_id", "entity_kind", "target_id");
CREATE INDEX "idx__emdash_transfer_identity_map_origin" on "_emdash_transfer_identity_map" ("origin_site_id", "entity_kind", "portable_id");
CREATE INDEX "idx__emdash_transfer_staged_files_state" on "_emdash_transfer_staged_files" ("operation_id", "state", "path");
CREATE INDEX "idx__emdash_transfer_package_index_group" on "_emdash_transfer_package_index" ("operation_id", "kind", "group_id");
CREATE INDEX "idx__emdash_transfer_package_index_name" on "_emdash_transfer_package_index" ("operation_id", "kind", "name_key");
CREATE INDEX "idx__emdash_transfer_package_index_parent" on "_emdash_transfer_package_index" ("operation_id", "kind", "parent_id");
CREATE INDEX "idx__emdash_transfer_media_blobs_sha256" on "_emdash_transfer_media_blobs" ("operation_id", "sha256");
CREATE INDEX "idx__emdash_transfer_approvals_user_status" on "_emdash_transfer_approvals" ("user_id", "status", "created_at");
CREATE INDEX "idx__emdash_transfer_approvals_status_created" on "_emdash_transfer_approvals" ("status", "created_at", "id");
CREATE INDEX "idx__emdash_transfer_approvals_operation" on "_emdash_transfer_approvals" ("operation_id");
CREATE INDEX "idx__emdash_relations_parent_collection" on "_emdash_relations" ("parent_collection");
CREATE INDEX "idx__emdash_relations_child_collection" on "_emdash_relations" ("child_collection");
CREATE INDEX "idx_ec_pages_slug"
			ON "ec_pages" (slug)
		;
CREATE INDEX "idx_ec_pages_del_sched"
			ON "ec_pages" (deleted_at, scheduled_at)
			WHERE scheduled_at IS NOT NULL
		;
CREATE INDEX "idx_ec_pages_live_revision"
			ON "ec_pages" (live_revision_id)
		;
CREATE INDEX "idx_ec_pages_draft_revision"
			ON "ec_pages" (draft_revision_id)
		;
CREATE INDEX "idx_ec_pages_author"
			ON "ec_pages" (author_id)
		;
CREATE INDEX "idx_ec_pages_primary_byline"
			ON "ec_pages" (primary_byline_id)
		;
CREATE INDEX "idx_ec_pages_locale"
			ON "ec_pages" (locale)
		;
CREATE INDEX "idx_ec_pages_tg_locale"
			ON "ec_pages" (translation_group, locale)
		;
CREATE INDEX "idx_ec_pages_del_tg_locale"
			ON "ec_pages" (deleted_at, translation_group, locale)
		;
CREATE UNIQUE INDEX "uidx_ec_pages_active_tg_locale"
			ON "ec_pages" (translation_group, lower(locale))
			WHERE deleted_at IS NULL AND translation_group IS NOT NULL
		;
CREATE INDEX "idx_ec_pages_deleted_updated_id"
			ON "ec_pages" (deleted_at, updated_at DESC, id DESC)
		;
CREATE INDEX "idx_ec_pages_deleted_status"
			ON "ec_pages" (deleted_at, status)
		;
CREATE INDEX "idx_ec_pages_deleted_created_id"
			ON "ec_pages" (deleted_at, created_at DESC, id DESC)
		;
CREATE INDEX "idx_ec_pages_deleted_published_id"
			ON "ec_pages" (deleted_at, published_at DESC, id DESC)
		;
CREATE INDEX "idx_ec_pages_loc_upd"
			ON "ec_pages" (deleted_at, locale, updated_at DESC, id DESC)
		;
CREATE INDEX "idx_ec_pages_loc_crt"
			ON "ec_pages" (deleted_at, locale, created_at DESC, id DESC)
		;
CREATE INDEX "idx_ec_locations_slug"
			ON "ec_locations" (slug)
		;
CREATE INDEX "idx_ec_locations_del_sched"
			ON "ec_locations" (deleted_at, scheduled_at)
			WHERE scheduled_at IS NOT NULL
		;
CREATE INDEX "idx_ec_locations_live_revision"
			ON "ec_locations" (live_revision_id)
		;
CREATE INDEX "idx_ec_locations_draft_revision"
			ON "ec_locations" (draft_revision_id)
		;
CREATE INDEX "idx_ec_locations_author"
			ON "ec_locations" (author_id)
		;
CREATE INDEX "idx_ec_locations_primary_byline"
			ON "ec_locations" (primary_byline_id)
		;
CREATE INDEX "idx_ec_locations_locale"
			ON "ec_locations" (locale)
		;
CREATE INDEX "idx_ec_locations_tg_locale"
			ON "ec_locations" (translation_group, locale)
		;
CREATE INDEX "idx_ec_locations_del_tg_locale"
			ON "ec_locations" (deleted_at, translation_group, locale)
		;
CREATE UNIQUE INDEX "uidx_ec_locations_active_tg_locale"
			ON "ec_locations" (translation_group, lower(locale))
			WHERE deleted_at IS NULL AND translation_group IS NOT NULL
		;
CREATE INDEX "idx_ec_locations_deleted_updated_id"
			ON "ec_locations" (deleted_at, updated_at DESC, id DESC)
		;
CREATE INDEX "idx_ec_locations_deleted_status"
			ON "ec_locations" (deleted_at, status)
		;
CREATE INDEX "idx_ec_locations_deleted_created_id"
			ON "ec_locations" (deleted_at, created_at DESC, id DESC)
		;
CREATE INDEX "idx_ec_locations_deleted_published_id"
			ON "ec_locations" (deleted_at, published_at DESC, id DESC)
		;
CREATE INDEX "idx_ec_locations_loc_upd"
			ON "ec_locations" (deleted_at, locale, updated_at DESC, id DESC)
		;
CREATE INDEX "idx_ec_locations_loc_crt"
			ON "ec_locations" (deleted_at, locale, created_at DESC, id DESC)
		;
CREATE INDEX "idx_ec_spring_sale_slug"
			ON "ec_spring_sale" (slug)
		;
CREATE INDEX "idx_ec_spring_sale_del_sched"
			ON "ec_spring_sale" (deleted_at, scheduled_at)
			WHERE scheduled_at IS NOT NULL
		;
CREATE INDEX "idx_ec_spring_sale_live_revision"
			ON "ec_spring_sale" (live_revision_id)
		;
CREATE INDEX "idx_ec_spring_sale_draft_revision"
			ON "ec_spring_sale" (draft_revision_id)
		;
CREATE INDEX "idx_ec_spring_sale_author"
			ON "ec_spring_sale" (author_id)
		;
CREATE INDEX "idx_ec_spring_sale_primary_byline"
			ON "ec_spring_sale" (primary_byline_id)
		;
CREATE INDEX "idx_ec_spring_sale_locale"
			ON "ec_spring_sale" (locale)
		;
CREATE INDEX "idx_ec_spring_sale_tg_locale"
			ON "ec_spring_sale" (translation_group, locale)
		;
CREATE INDEX "idx_ec_spring_sale_del_tg_locale"
			ON "ec_spring_sale" (deleted_at, translation_group, locale)
		;
CREATE UNIQUE INDEX "uidx_ec_spring_sale_active_tg_locale"
			ON "ec_spring_sale" (translation_group, lower(locale))
			WHERE deleted_at IS NULL AND translation_group IS NOT NULL
		;
CREATE INDEX "idx_ec_spring_sale_deleted_updated_id"
			ON "ec_spring_sale" (deleted_at, updated_at DESC, id DESC)
		;
CREATE INDEX "idx_ec_spring_sale_deleted_status"
			ON "ec_spring_sale" (deleted_at, status)
		;
CREATE INDEX "idx_ec_spring_sale_deleted_created_id"
			ON "ec_spring_sale" (deleted_at, created_at DESC, id DESC)
		;
CREATE INDEX "idx_ec_spring_sale_deleted_published_id"
			ON "ec_spring_sale" (deleted_at, published_at DESC, id DESC)
		;
CREATE INDEX "idx_ec_spring_sale_loc_upd"
			ON "ec_spring_sale" (deleted_at, locale, updated_at DESC, id DESC)
		;
CREATE INDEX "idx_ec_spring_sale_loc_crt"
			ON "ec_spring_sale" (deleted_at, locale, created_at DESC, id DESC)
		;
CREATE INDEX "idx_ec_blog_slug"
			ON "ec_blog" (slug)
		;
CREATE INDEX "idx_ec_blog_del_sched"
			ON "ec_blog" (deleted_at, scheduled_at)
			WHERE scheduled_at IS NOT NULL
		;
CREATE INDEX "idx_ec_blog_live_revision"
			ON "ec_blog" (live_revision_id)
		;
CREATE INDEX "idx_ec_blog_draft_revision"
			ON "ec_blog" (draft_revision_id)
		;
CREATE INDEX "idx_ec_blog_author"
			ON "ec_blog" (author_id)
		;
CREATE INDEX "idx_ec_blog_primary_byline"
			ON "ec_blog" (primary_byline_id)
		;
CREATE INDEX "idx_ec_blog_locale"
			ON "ec_blog" (locale)
		;
CREATE INDEX "idx_ec_blog_tg_locale"
			ON "ec_blog" (translation_group, locale)
		;
CREATE INDEX "idx_ec_blog_del_tg_locale"
			ON "ec_blog" (deleted_at, translation_group, locale)
		;
CREATE UNIQUE INDEX "uidx_ec_blog_active_tg_locale"
			ON "ec_blog" (translation_group, lower(locale))
			WHERE deleted_at IS NULL AND translation_group IS NOT NULL
		;
CREATE INDEX "idx_ec_blog_deleted_updated_id"
			ON "ec_blog" (deleted_at, updated_at DESC, id DESC)
		;
CREATE INDEX "idx_ec_blog_deleted_status"
			ON "ec_blog" (deleted_at, status)
		;
CREATE INDEX "idx_ec_blog_deleted_created_id"
			ON "ec_blog" (deleted_at, created_at DESC, id DESC)
		;
CREATE INDEX "idx_ec_blog_deleted_published_id"
			ON "ec_blog" (deleted_at, published_at DESC, id DESC)
		;
CREATE INDEX "idx_ec_blog_loc_upd"
			ON "ec_blog" (deleted_at, locale, updated_at DESC, id DESC)
		;
CREATE INDEX "idx_ec_blog_loc_crt"
			ON "ec_blog" (deleted_at, locale, created_at DESC, id DESC)
		;
CREATE INDEX "idx_ec_site_slug"
			ON "ec_site" (slug)
		;
CREATE INDEX "idx_ec_site_del_sched"
			ON "ec_site" (deleted_at, scheduled_at)
			WHERE scheduled_at IS NOT NULL
		;
CREATE INDEX "idx_ec_site_live_revision"
			ON "ec_site" (live_revision_id)
		;
CREATE INDEX "idx_ec_site_draft_revision"
			ON "ec_site" (draft_revision_id)
		;
CREATE INDEX "idx_ec_site_author"
			ON "ec_site" (author_id)
		;
CREATE INDEX "idx_ec_site_primary_byline"
			ON "ec_site" (primary_byline_id)
		;
CREATE INDEX "idx_ec_site_locale"
			ON "ec_site" (locale)
		;
CREATE INDEX "idx_ec_site_tg_locale"
			ON "ec_site" (translation_group, locale)
		;
CREATE INDEX "idx_ec_site_del_tg_locale"
			ON "ec_site" (deleted_at, translation_group, locale)
		;
CREATE UNIQUE INDEX "uidx_ec_site_active_tg_locale"
			ON "ec_site" (translation_group, lower(locale))
			WHERE deleted_at IS NULL AND translation_group IS NOT NULL
		;
CREATE INDEX "idx_ec_site_deleted_updated_id"
			ON "ec_site" (deleted_at, updated_at DESC, id DESC)
		;
CREATE INDEX "idx_ec_site_deleted_status"
			ON "ec_site" (deleted_at, status)
		;
CREATE INDEX "idx_ec_site_deleted_created_id"
			ON "ec_site" (deleted_at, created_at DESC, id DESC)
		;
CREATE INDEX "idx_ec_site_deleted_published_id"
			ON "ec_site" (deleted_at, published_at DESC, id DESC)
		;
CREATE INDEX "idx_ec_site_loc_upd"
			ON "ec_site" (deleted_at, locale, updated_at DESC, id DESC)
		;
CREATE INDEX "idx_ec_site_loc_crt"
			ON "ec_site" (deleted_at, locale, created_at DESC, id DESC)
		;
CREATE TRIGGER emdash_media_usage_fence_source_generation_insert
		BEFORE INSERT ON _emdash_media_usage_sources
		WHEN EXISTS (
			SELECT 1
			FROM _emdash_media_usage_cleanup_fence AS fence
			WHERE fence.task_key = 'projection_gc'
				AND NEW.current_generation <= fence.generation_floor
		) AND NOT EXISTS (
			SELECT 1
			FROM _emdash_media_usage_generation_writes AS writer
			WHERE writer.source_key = NEW.source_key
				AND writer.generation = NEW.current_generation
				AND writer.expires_at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
		)
		BEGIN
			SELECT RAISE(IGNORE);
		END;
CREATE TRIGGER emdash_media_usage_fence_source_generation_update
		BEFORE UPDATE OF current_generation ON _emdash_media_usage_sources
		WHEN NEW.current_generation <> OLD.current_generation
			AND EXISTS (
				SELECT 1
				FROM _emdash_media_usage_cleanup_fence AS fence
				WHERE fence.task_key = 'projection_gc'
					AND NEW.current_generation <= fence.generation_floor
			) AND NOT EXISTS (
				SELECT 1
				FROM _emdash_media_usage_generation_writes AS writer
				WHERE writer.source_key = NEW.source_key
					AND writer.generation = NEW.current_generation
					AND writer.expires_at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			)
		BEGIN
			SELECT RAISE(IGNORE);
		END;
CREATE TRIGGER emdash_media_usage_record_cleanup_fence
		BEFORE DELETE ON _emdash_media_usage
		WHEN OLD.cleanup_lease_token IS NOT NULL AND EXISTS (
			SELECT 1
			FROM _emdash_media_usage_cleanup AS cleanup
			WHERE cleanup.task_key = 'projection_gc'
				AND cleanup.lease_token = OLD.cleanup_lease_token
		)
		BEGIN
			INSERT INTO _emdash_media_usage_cleanup_fence (
				task_key,
				generation_floor,
				updated_at
			)
			VALUES ('projection_gc', OLD.generation, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
			ON CONFLICT (task_key) DO UPDATE SET
				generation_floor = CASE
					WHEN excluded.generation_floor > _emdash_media_usage_cleanup_fence.generation_floor
					THEN excluded.generation_floor
					ELSE _emdash_media_usage_cleanup_fence.generation_floor
				END,
				updated_at = excluded.updated_at;
		END;
CREATE TRIGGER "emdash_options_revision_insert"
				AFTER INSERT ON "options"
				WHEN NEW.revision = '0'
				BEGIN
					UPDATE "options" SET revision = lower(hex(randomblob(16)))
					WHERE "name" = "NEW"."name" AND revision = NEW.revision;
				END;
CREATE TRIGGER "emdash_options_revision_update"
				AFTER UPDATE ON "options"
				WHEN NEW.revision = '0' OR NEW.revision = OLD.revision
				BEGIN
					UPDATE "options" SET revision = lower(hex(randomblob(16)))
					WHERE "name" = "NEW"."name" AND revision = NEW.revision;
				END;
CREATE TRIGGER "emdash__plugin_storage_revision_insert"
				AFTER INSERT ON "_plugin_storage"
				WHEN NEW.revision = '0'
				BEGIN
					UPDATE "_plugin_storage" SET revision = lower(hex(randomblob(16)))
					WHERE "plugin_id" = "NEW"."plugin_id" AND "collection" = "NEW"."collection" AND "id" = "NEW"."id" AND revision = NEW.revision;
				END;
CREATE TRIGGER "emdash__plugin_storage_revision_update"
				AFTER UPDATE ON "_plugin_storage"
				WHEN NEW.revision = '0' OR NEW.revision = OLD.revision
				BEGIN
					UPDATE "_plugin_storage" SET revision = lower(hex(randomblob(16)))
					WHERE "plugin_id" = "NEW"."plugin_id" AND "collection" = "NEW"."collection" AND "id" = "NEW"."id" AND revision = NEW.revision;
				END;
CREATE TRIGGER emdash_redirect_fence_insert
			BEFORE INSERT ON _emdash_redirects
			WHEN NEW.write_generation <> 0 AND NOT EXISTS (
				SELECT 1 FROM _emdash_redirect_write_lock
				WHERE id = 1 AND token <> '' AND generation = NEW.write_generation
			)
			BEGIN
				SELECT RAISE(ABORT, 'redirect write lease expired');
			END;
CREATE TRIGGER emdash_redirect_fence_update
			BEFORE UPDATE OF source, destination, enabled, is_pattern, type, group_name ON _emdash_redirects
			WHEN NEW.write_generation <> OLD.write_generation
			AND NEW.write_generation <> 0 AND NOT EXISTS (
				SELECT 1 FROM _emdash_redirect_write_lock
				WHERE id = 1 AND token <> '' AND generation = NEW.write_generation
			)
			BEGIN
				SELECT RAISE(ABORT, 'redirect write lease expired');
			END;
CREATE TRIGGER emdash_redirect_loop_insert
			BEFORE INSERT ON _emdash_redirects
			WHEN NEW.enabled = 1 AND NEW.destination <> ''
			BEGIN
				SELECT RAISE(ABORT, 'redirect loop') WHERE EXISTS (
					WITH RECURSIVE chain(source, destination) AS (
						SELECT source, destination FROM _emdash_redirects
						WHERE source = NEW.destination AND enabled = 1
						UNION
						SELECT redirect.source, redirect.destination
						FROM _emdash_redirects AS redirect
						JOIN chain ON redirect.source = chain.destination
						WHERE redirect.enabled = 1
					)
					SELECT 1 FROM chain WHERE destination = NEW.source
				);
			END;
CREATE TRIGGER emdash_redirect_loop_update
			BEFORE UPDATE OF source, destination ON _emdash_redirects
			WHEN NEW.enabled = 1 AND NEW.destination <> ''
			BEGIN
				SELECT RAISE(ABORT, 'redirect loop') WHERE EXISTS (
					WITH RECURSIVE chain(source, destination) AS (
						SELECT source, destination FROM _emdash_redirects
						WHERE source = NEW.destination AND enabled = 1 AND id <> NEW.id
						UNION
						SELECT redirect.source, redirect.destination
						FROM _emdash_redirects AS redirect
						JOIN chain ON redirect.source = chain.destination
						WHERE redirect.enabled = 1 AND redirect.id <> NEW.id
					)
					SELECT 1 FROM chain WHERE destination = NEW.source
				);
			END;
CREATE TRIGGER emdash_redirect_guard_insert
			AFTER INSERT ON _emdash_redirects
			WHEN NEW.source_guard = 0
			BEGIN
				UPDATE _emdash_redirects SET source_guard = 1 WHERE id = NEW.id;
			END;
CREATE TRIGGER emdash_redirect_guard_update
			AFTER UPDATE OF source ON _emdash_redirects
			WHEN NEW.source_guard = 0 AND NEW.source <> OLD.source
			BEGIN
				UPDATE _emdash_redirects SET source_guard = 1 WHERE id = NEW.id;
			END;
CREATE TRIGGER emdash_redirect_revision_update
			AFTER UPDATE OF source, destination, enabled, is_pattern, type, group_name ON _emdash_redirects
			WHEN NEW.config_revision = OLD.config_revision AND (
				NEW.source IS NOT OLD.source OR
				NEW.destination IS NOT OLD.destination OR
				NEW.enabled IS NOT OLD.enabled OR
				NEW.is_pattern IS NOT OLD.is_pattern OR
				NEW.type IS NOT OLD.type OR
				NEW.group_name IS NOT OLD.group_name
			)
			BEGIN
				UPDATE _emdash_redirects
				SET config_revision = lower(hex(randomblob(16)))
				WHERE id = NEW.id;
			END;
CREATE TRIGGER "emdash_mu_755da99312f7264bd0f1d0bd94e28f14_ai"
		AFTER INSERT ON "ec_pages"
		FOR EACH ROW
		BEGIN
			UPDATE _emdash_media_usage_index_status
			SET change_epoch = change_epoch + 1,
				status = CASE WHEN status = 'complete' THEN 'stale' ELSE status END,
				completed_at = CASE WHEN status = 'complete' THEN NULL ELSE completed_at END,
				updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'pages'
				AND collection_id = '01M3XZY3EV13NXNY93HM7QE27R'
				AND capture_state = 'active'
				AND EXISTS (
					SELECT 1
					FROM _emdash_collections AS collection
					WHERE collection.id = '01M3XZY3EV13NXNY93HM7QE27R'
						AND collection.slug = 'pages'
				);

			SELECT CASE
				WHEN changes() <> 1 THEN RAISE(ABORT, 'media usage capture inactive')
			END;

			INSERT INTO _emdash_media_usage_work (
				collection_id,
				collection_slug,
				content_id,
				change_epoch,
				work_version,
				state,
				attempt_count,
				next_attempt_at,
				lease_token,
				lease_expires_at,
				last_attempted_at,
				last_error_code,
				created_at,
				updated_at
			)
			SELECT
				'01M3XZY3EV13NXNY93HM7QE27R',
				'pages',
				NEW.id,
				change_epoch,
				1,
				'pending',
				0,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				NULL,
				NULL,
				NULL,
				NULL,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			FROM _emdash_media_usage_index_status
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'pages'
				AND collection_id = '01M3XZY3EV13NXNY93HM7QE27R'
				AND capture_state = 'active'
			ON CONFLICT (collection_id, content_id) DO UPDATE SET
				collection_slug = excluded.collection_slug,
				change_epoch = excluded.change_epoch,
				work_version = _emdash_media_usage_work.work_version + 1,
				state = 'pending',
				attempt_count = 0,
				next_attempt_at = excluded.next_attempt_at,
				lease_token = NULL,
				lease_expires_at = NULL,
				last_attempted_at = NULL,
				last_error_code = NULL,
				updated_at = excluded.updated_at;
		END;
CREATE TRIGGER "emdash_mu_755da99312f7264bd0f1d0bd94e28f14_au"
		AFTER UPDATE ON "ec_pages"
		FOR EACH ROW
		BEGIN
			UPDATE _emdash_media_usage_index_status
			SET change_epoch = change_epoch + 1,
				status = CASE WHEN status = 'complete' THEN 'stale' ELSE status END,
				completed_at = CASE WHEN status = 'complete' THEN NULL ELSE completed_at END,
				updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'pages'
				AND collection_id = '01M3XZY3EV13NXNY93HM7QE27R'
				AND capture_state = 'active'
				AND EXISTS (
					SELECT 1
					FROM _emdash_collections AS collection
					WHERE collection.id = '01M3XZY3EV13NXNY93HM7QE27R'
						AND collection.slug = 'pages'
				);

			SELECT CASE
				WHEN changes() <> 1 THEN RAISE(ABORT, 'media usage capture inactive')
			END;

			INSERT INTO _emdash_media_usage_work (
				collection_id,
				collection_slug,
				content_id,
				change_epoch,
				work_version,
				state,
				attempt_count,
				next_attempt_at,
				lease_token,
				lease_expires_at,
				last_attempted_at,
				last_error_code,
				created_at,
				updated_at
			)
			SELECT
				'01M3XZY3EV13NXNY93HM7QE27R',
				'pages',
				NEW.id,
				change_epoch,
				1,
				'pending',
				0,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				NULL,
				NULL,
				NULL,
				NULL,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			FROM _emdash_media_usage_index_status
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'pages'
				AND collection_id = '01M3XZY3EV13NXNY93HM7QE27R'
				AND capture_state = 'active'
			ON CONFLICT (collection_id, content_id) DO UPDATE SET
				collection_slug = excluded.collection_slug,
				change_epoch = excluded.change_epoch,
				work_version = _emdash_media_usage_work.work_version + 1,
				state = 'pending',
				attempt_count = 0,
				next_attempt_at = excluded.next_attempt_at,
				lease_token = NULL,
				lease_expires_at = NULL,
				last_attempted_at = NULL,
				last_error_code = NULL,
				updated_at = excluded.updated_at;
		END;
CREATE TRIGGER "emdash_mu_755da99312f7264bd0f1d0bd94e28f14_ad"
		AFTER DELETE ON "ec_pages"
		FOR EACH ROW
		BEGIN
			UPDATE _emdash_media_usage_index_status
			SET change_epoch = change_epoch + 1,
				status = CASE WHEN status = 'complete' THEN 'stale' ELSE status END,
				completed_at = CASE WHEN status = 'complete' THEN NULL ELSE completed_at END,
				updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'pages'
				AND collection_id = '01M3XZY3EV13NXNY93HM7QE27R'
				AND capture_state = 'active'
				AND EXISTS (
					SELECT 1
					FROM _emdash_collections AS collection
					WHERE collection.id = '01M3XZY3EV13NXNY93HM7QE27R'
						AND collection.slug = 'pages'
				);

			SELECT CASE
				WHEN changes() <> 1 THEN RAISE(ABORT, 'media usage capture inactive')
			END;

			INSERT INTO _emdash_media_usage_work (
				collection_id,
				collection_slug,
				content_id,
				change_epoch,
				work_version,
				state,
				attempt_count,
				next_attempt_at,
				lease_token,
				lease_expires_at,
				last_attempted_at,
				last_error_code,
				created_at,
				updated_at
			)
			SELECT
				'01M3XZY3EV13NXNY93HM7QE27R',
				'pages',
				OLD.id,
				change_epoch,
				1,
				'pending',
				0,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				NULL,
				NULL,
				NULL,
				NULL,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			FROM _emdash_media_usage_index_status
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'pages'
				AND collection_id = '01M3XZY3EV13NXNY93HM7QE27R'
				AND capture_state = 'active'
			ON CONFLICT (collection_id, content_id) DO UPDATE SET
				collection_slug = excluded.collection_slug,
				change_epoch = excluded.change_epoch,
				work_version = _emdash_media_usage_work.work_version + 1,
				state = 'pending',
				attempt_count = 0,
				next_attempt_at = excluded.next_attempt_at,
				lease_token = NULL,
				lease_expires_at = NULL,
				last_attempted_at = NULL,
				last_error_code = NULL,
				updated_at = excluded.updated_at;
		END;
CREATE TRIGGER "emdash_mu_6debb4823e4160da25c1d5ea71a3ba8e_ai"
		AFTER INSERT ON "ec_locations"
		FOR EACH ROW
		BEGIN
			UPDATE _emdash_media_usage_index_status
			SET change_epoch = change_epoch + 1,
				status = CASE WHEN status = 'complete' THEN 'stale' ELSE status END,
				completed_at = CASE WHEN status = 'complete' THEN NULL ELSE completed_at END,
				updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'locations'
				AND collection_id = '01M3XZY3MKGTT1KK88CWBRNMPS'
				AND capture_state = 'active'
				AND EXISTS (
					SELECT 1
					FROM _emdash_collections AS collection
					WHERE collection.id = '01M3XZY3MKGTT1KK88CWBRNMPS'
						AND collection.slug = 'locations'
				);

			SELECT CASE
				WHEN changes() <> 1 THEN RAISE(ABORT, 'media usage capture inactive')
			END;

			INSERT INTO _emdash_media_usage_work (
				collection_id,
				collection_slug,
				content_id,
				change_epoch,
				work_version,
				state,
				attempt_count,
				next_attempt_at,
				lease_token,
				lease_expires_at,
				last_attempted_at,
				last_error_code,
				created_at,
				updated_at
			)
			SELECT
				'01M3XZY3MKGTT1KK88CWBRNMPS',
				'locations',
				NEW.id,
				change_epoch,
				1,
				'pending',
				0,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				NULL,
				NULL,
				NULL,
				NULL,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			FROM _emdash_media_usage_index_status
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'locations'
				AND collection_id = '01M3XZY3MKGTT1KK88CWBRNMPS'
				AND capture_state = 'active'
			ON CONFLICT (collection_id, content_id) DO UPDATE SET
				collection_slug = excluded.collection_slug,
				change_epoch = excluded.change_epoch,
				work_version = _emdash_media_usage_work.work_version + 1,
				state = 'pending',
				attempt_count = 0,
				next_attempt_at = excluded.next_attempt_at,
				lease_token = NULL,
				lease_expires_at = NULL,
				last_attempted_at = NULL,
				last_error_code = NULL,
				updated_at = excluded.updated_at;
		END;
CREATE TRIGGER "emdash_mu_6debb4823e4160da25c1d5ea71a3ba8e_au"
		AFTER UPDATE ON "ec_locations"
		FOR EACH ROW
		BEGIN
			UPDATE _emdash_media_usage_index_status
			SET change_epoch = change_epoch + 1,
				status = CASE WHEN status = 'complete' THEN 'stale' ELSE status END,
				completed_at = CASE WHEN status = 'complete' THEN NULL ELSE completed_at END,
				updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'locations'
				AND collection_id = '01M3XZY3MKGTT1KK88CWBRNMPS'
				AND capture_state = 'active'
				AND EXISTS (
					SELECT 1
					FROM _emdash_collections AS collection
					WHERE collection.id = '01M3XZY3MKGTT1KK88CWBRNMPS'
						AND collection.slug = 'locations'
				);

			SELECT CASE
				WHEN changes() <> 1 THEN RAISE(ABORT, 'media usage capture inactive')
			END;

			INSERT INTO _emdash_media_usage_work (
				collection_id,
				collection_slug,
				content_id,
				change_epoch,
				work_version,
				state,
				attempt_count,
				next_attempt_at,
				lease_token,
				lease_expires_at,
				last_attempted_at,
				last_error_code,
				created_at,
				updated_at
			)
			SELECT
				'01M3XZY3MKGTT1KK88CWBRNMPS',
				'locations',
				NEW.id,
				change_epoch,
				1,
				'pending',
				0,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				NULL,
				NULL,
				NULL,
				NULL,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			FROM _emdash_media_usage_index_status
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'locations'
				AND collection_id = '01M3XZY3MKGTT1KK88CWBRNMPS'
				AND capture_state = 'active'
			ON CONFLICT (collection_id, content_id) DO UPDATE SET
				collection_slug = excluded.collection_slug,
				change_epoch = excluded.change_epoch,
				work_version = _emdash_media_usage_work.work_version + 1,
				state = 'pending',
				attempt_count = 0,
				next_attempt_at = excluded.next_attempt_at,
				lease_token = NULL,
				lease_expires_at = NULL,
				last_attempted_at = NULL,
				last_error_code = NULL,
				updated_at = excluded.updated_at;
		END;
CREATE TRIGGER "emdash_mu_6debb4823e4160da25c1d5ea71a3ba8e_ad"
		AFTER DELETE ON "ec_locations"
		FOR EACH ROW
		BEGIN
			UPDATE _emdash_media_usage_index_status
			SET change_epoch = change_epoch + 1,
				status = CASE WHEN status = 'complete' THEN 'stale' ELSE status END,
				completed_at = CASE WHEN status = 'complete' THEN NULL ELSE completed_at END,
				updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'locations'
				AND collection_id = '01M3XZY3MKGTT1KK88CWBRNMPS'
				AND capture_state = 'active'
				AND EXISTS (
					SELECT 1
					FROM _emdash_collections AS collection
					WHERE collection.id = '01M3XZY3MKGTT1KK88CWBRNMPS'
						AND collection.slug = 'locations'
				);

			SELECT CASE
				WHEN changes() <> 1 THEN RAISE(ABORT, 'media usage capture inactive')
			END;

			INSERT INTO _emdash_media_usage_work (
				collection_id,
				collection_slug,
				content_id,
				change_epoch,
				work_version,
				state,
				attempt_count,
				next_attempt_at,
				lease_token,
				lease_expires_at,
				last_attempted_at,
				last_error_code,
				created_at,
				updated_at
			)
			SELECT
				'01M3XZY3MKGTT1KK88CWBRNMPS',
				'locations',
				OLD.id,
				change_epoch,
				1,
				'pending',
				0,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				NULL,
				NULL,
				NULL,
				NULL,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			FROM _emdash_media_usage_index_status
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'locations'
				AND collection_id = '01M3XZY3MKGTT1KK88CWBRNMPS'
				AND capture_state = 'active'
			ON CONFLICT (collection_id, content_id) DO UPDATE SET
				collection_slug = excluded.collection_slug,
				change_epoch = excluded.change_epoch,
				work_version = _emdash_media_usage_work.work_version + 1,
				state = 'pending',
				attempt_count = 0,
				next_attempt_at = excluded.next_attempt_at,
				lease_token = NULL,
				lease_expires_at = NULL,
				last_attempted_at = NULL,
				last_error_code = NULL,
				updated_at = excluded.updated_at;
		END;
CREATE TRIGGER "emdash_mu_242f973cacc9155e6c6e212c1494db38_ai"
		AFTER INSERT ON "ec_spring_sale"
		FOR EACH ROW
		BEGIN
			UPDATE _emdash_media_usage_index_status
			SET change_epoch = change_epoch + 1,
				status = CASE WHEN status = 'complete' THEN 'stale' ELSE status END,
				completed_at = CASE WHEN status = 'complete' THEN NULL ELSE completed_at END,
				updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'spring_sale'
				AND collection_id = '01M3XZY3T0V3DSWB9HCHS3QS1Y'
				AND capture_state = 'active'
				AND EXISTS (
					SELECT 1
					FROM _emdash_collections AS collection
					WHERE collection.id = '01M3XZY3T0V3DSWB9HCHS3QS1Y'
						AND collection.slug = 'spring_sale'
				);

			SELECT CASE
				WHEN changes() <> 1 THEN RAISE(ABORT, 'media usage capture inactive')
			END;

			INSERT INTO _emdash_media_usage_work (
				collection_id,
				collection_slug,
				content_id,
				change_epoch,
				work_version,
				state,
				attempt_count,
				next_attempt_at,
				lease_token,
				lease_expires_at,
				last_attempted_at,
				last_error_code,
				created_at,
				updated_at
			)
			SELECT
				'01M3XZY3T0V3DSWB9HCHS3QS1Y',
				'spring_sale',
				NEW.id,
				change_epoch,
				1,
				'pending',
				0,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				NULL,
				NULL,
				NULL,
				NULL,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			FROM _emdash_media_usage_index_status
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'spring_sale'
				AND collection_id = '01M3XZY3T0V3DSWB9HCHS3QS1Y'
				AND capture_state = 'active'
			ON CONFLICT (collection_id, content_id) DO UPDATE SET
				collection_slug = excluded.collection_slug,
				change_epoch = excluded.change_epoch,
				work_version = _emdash_media_usage_work.work_version + 1,
				state = 'pending',
				attempt_count = 0,
				next_attempt_at = excluded.next_attempt_at,
				lease_token = NULL,
				lease_expires_at = NULL,
				last_attempted_at = NULL,
				last_error_code = NULL,
				updated_at = excluded.updated_at;
		END;
CREATE TRIGGER "emdash_mu_242f973cacc9155e6c6e212c1494db38_au"
		AFTER UPDATE ON "ec_spring_sale"
		FOR EACH ROW
		BEGIN
			UPDATE _emdash_media_usage_index_status
			SET change_epoch = change_epoch + 1,
				status = CASE WHEN status = 'complete' THEN 'stale' ELSE status END,
				completed_at = CASE WHEN status = 'complete' THEN NULL ELSE completed_at END,
				updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'spring_sale'
				AND collection_id = '01M3XZY3T0V3DSWB9HCHS3QS1Y'
				AND capture_state = 'active'
				AND EXISTS (
					SELECT 1
					FROM _emdash_collections AS collection
					WHERE collection.id = '01M3XZY3T0V3DSWB9HCHS3QS1Y'
						AND collection.slug = 'spring_sale'
				);

			SELECT CASE
				WHEN changes() <> 1 THEN RAISE(ABORT, 'media usage capture inactive')
			END;

			INSERT INTO _emdash_media_usage_work (
				collection_id,
				collection_slug,
				content_id,
				change_epoch,
				work_version,
				state,
				attempt_count,
				next_attempt_at,
				lease_token,
				lease_expires_at,
				last_attempted_at,
				last_error_code,
				created_at,
				updated_at
			)
			SELECT
				'01M3XZY3T0V3DSWB9HCHS3QS1Y',
				'spring_sale',
				NEW.id,
				change_epoch,
				1,
				'pending',
				0,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				NULL,
				NULL,
				NULL,
				NULL,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			FROM _emdash_media_usage_index_status
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'spring_sale'
				AND collection_id = '01M3XZY3T0V3DSWB9HCHS3QS1Y'
				AND capture_state = 'active'
			ON CONFLICT (collection_id, content_id) DO UPDATE SET
				collection_slug = excluded.collection_slug,
				change_epoch = excluded.change_epoch,
				work_version = _emdash_media_usage_work.work_version + 1,
				state = 'pending',
				attempt_count = 0,
				next_attempt_at = excluded.next_attempt_at,
				lease_token = NULL,
				lease_expires_at = NULL,
				last_attempted_at = NULL,
				last_error_code = NULL,
				updated_at = excluded.updated_at;
		END;
CREATE TRIGGER "emdash_mu_242f973cacc9155e6c6e212c1494db38_ad"
		AFTER DELETE ON "ec_spring_sale"
		FOR EACH ROW
		BEGIN
			UPDATE _emdash_media_usage_index_status
			SET change_epoch = change_epoch + 1,
				status = CASE WHEN status = 'complete' THEN 'stale' ELSE status END,
				completed_at = CASE WHEN status = 'complete' THEN NULL ELSE completed_at END,
				updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'spring_sale'
				AND collection_id = '01M3XZY3T0V3DSWB9HCHS3QS1Y'
				AND capture_state = 'active'
				AND EXISTS (
					SELECT 1
					FROM _emdash_collections AS collection
					WHERE collection.id = '01M3XZY3T0V3DSWB9HCHS3QS1Y'
						AND collection.slug = 'spring_sale'
				);

			SELECT CASE
				WHEN changes() <> 1 THEN RAISE(ABORT, 'media usage capture inactive')
			END;

			INSERT INTO _emdash_media_usage_work (
				collection_id,
				collection_slug,
				content_id,
				change_epoch,
				work_version,
				state,
				attempt_count,
				next_attempt_at,
				lease_token,
				lease_expires_at,
				last_attempted_at,
				last_error_code,
				created_at,
				updated_at
			)
			SELECT
				'01M3XZY3T0V3DSWB9HCHS3QS1Y',
				'spring_sale',
				OLD.id,
				change_epoch,
				1,
				'pending',
				0,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				NULL,
				NULL,
				NULL,
				NULL,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			FROM _emdash_media_usage_index_status
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'spring_sale'
				AND collection_id = '01M3XZY3T0V3DSWB9HCHS3QS1Y'
				AND capture_state = 'active'
			ON CONFLICT (collection_id, content_id) DO UPDATE SET
				collection_slug = excluded.collection_slug,
				change_epoch = excluded.change_epoch,
				work_version = _emdash_media_usage_work.work_version + 1,
				state = 'pending',
				attempt_count = 0,
				next_attempt_at = excluded.next_attempt_at,
				lease_token = NULL,
				lease_expires_at = NULL,
				last_attempted_at = NULL,
				last_error_code = NULL,
				updated_at = excluded.updated_at;
		END;
CREATE TRIGGER "emdash_mu_a0d430b1c8cf00f18366324732f6298a_ai"
		AFTER INSERT ON "ec_blog"
		FOR EACH ROW
		BEGIN
			UPDATE _emdash_media_usage_index_status
			SET change_epoch = change_epoch + 1,
				status = CASE WHEN status = 'complete' THEN 'stale' ELSE status END,
				completed_at = CASE WHEN status = 'complete' THEN NULL ELSE completed_at END,
				updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'blog'
				AND collection_id = '01M3XZY40AXWRHDJ71CM8DBF8S'
				AND capture_state = 'active'
				AND EXISTS (
					SELECT 1
					FROM _emdash_collections AS collection
					WHERE collection.id = '01M3XZY40AXWRHDJ71CM8DBF8S'
						AND collection.slug = 'blog'
				);

			SELECT CASE
				WHEN changes() <> 1 THEN RAISE(ABORT, 'media usage capture inactive')
			END;

			INSERT INTO _emdash_media_usage_work (
				collection_id,
				collection_slug,
				content_id,
				change_epoch,
				work_version,
				state,
				attempt_count,
				next_attempt_at,
				lease_token,
				lease_expires_at,
				last_attempted_at,
				last_error_code,
				created_at,
				updated_at
			)
			SELECT
				'01M3XZY40AXWRHDJ71CM8DBF8S',
				'blog',
				NEW.id,
				change_epoch,
				1,
				'pending',
				0,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				NULL,
				NULL,
				NULL,
				NULL,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			FROM _emdash_media_usage_index_status
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'blog'
				AND collection_id = '01M3XZY40AXWRHDJ71CM8DBF8S'
				AND capture_state = 'active'
			ON CONFLICT (collection_id, content_id) DO UPDATE SET
				collection_slug = excluded.collection_slug,
				change_epoch = excluded.change_epoch,
				work_version = _emdash_media_usage_work.work_version + 1,
				state = 'pending',
				attempt_count = 0,
				next_attempt_at = excluded.next_attempt_at,
				lease_token = NULL,
				lease_expires_at = NULL,
				last_attempted_at = NULL,
				last_error_code = NULL,
				updated_at = excluded.updated_at;
		END;
CREATE TRIGGER "emdash_mu_a0d430b1c8cf00f18366324732f6298a_au"
		AFTER UPDATE ON "ec_blog"
		FOR EACH ROW
		BEGIN
			UPDATE _emdash_media_usage_index_status
			SET change_epoch = change_epoch + 1,
				status = CASE WHEN status = 'complete' THEN 'stale' ELSE status END,
				completed_at = CASE WHEN status = 'complete' THEN NULL ELSE completed_at END,
				updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'blog'
				AND collection_id = '01M3XZY40AXWRHDJ71CM8DBF8S'
				AND capture_state = 'active'
				AND EXISTS (
					SELECT 1
					FROM _emdash_collections AS collection
					WHERE collection.id = '01M3XZY40AXWRHDJ71CM8DBF8S'
						AND collection.slug = 'blog'
				);

			SELECT CASE
				WHEN changes() <> 1 THEN RAISE(ABORT, 'media usage capture inactive')
			END;

			INSERT INTO _emdash_media_usage_work (
				collection_id,
				collection_slug,
				content_id,
				change_epoch,
				work_version,
				state,
				attempt_count,
				next_attempt_at,
				lease_token,
				lease_expires_at,
				last_attempted_at,
				last_error_code,
				created_at,
				updated_at
			)
			SELECT
				'01M3XZY40AXWRHDJ71CM8DBF8S',
				'blog',
				NEW.id,
				change_epoch,
				1,
				'pending',
				0,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				NULL,
				NULL,
				NULL,
				NULL,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			FROM _emdash_media_usage_index_status
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'blog'
				AND collection_id = '01M3XZY40AXWRHDJ71CM8DBF8S'
				AND capture_state = 'active'
			ON CONFLICT (collection_id, content_id) DO UPDATE SET
				collection_slug = excluded.collection_slug,
				change_epoch = excluded.change_epoch,
				work_version = _emdash_media_usage_work.work_version + 1,
				state = 'pending',
				attempt_count = 0,
				next_attempt_at = excluded.next_attempt_at,
				lease_token = NULL,
				lease_expires_at = NULL,
				last_attempted_at = NULL,
				last_error_code = NULL,
				updated_at = excluded.updated_at;
		END;
CREATE TRIGGER "emdash_mu_a0d430b1c8cf00f18366324732f6298a_ad"
		AFTER DELETE ON "ec_blog"
		FOR EACH ROW
		BEGIN
			UPDATE _emdash_media_usage_index_status
			SET change_epoch = change_epoch + 1,
				status = CASE WHEN status = 'complete' THEN 'stale' ELSE status END,
				completed_at = CASE WHEN status = 'complete' THEN NULL ELSE completed_at END,
				updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'blog'
				AND collection_id = '01M3XZY40AXWRHDJ71CM8DBF8S'
				AND capture_state = 'active'
				AND EXISTS (
					SELECT 1
					FROM _emdash_collections AS collection
					WHERE collection.id = '01M3XZY40AXWRHDJ71CM8DBF8S'
						AND collection.slug = 'blog'
				);

			SELECT CASE
				WHEN changes() <> 1 THEN RAISE(ABORT, 'media usage capture inactive')
			END;

			INSERT INTO _emdash_media_usage_work (
				collection_id,
				collection_slug,
				content_id,
				change_epoch,
				work_version,
				state,
				attempt_count,
				next_attempt_at,
				lease_token,
				lease_expires_at,
				last_attempted_at,
				last_error_code,
				created_at,
				updated_at
			)
			SELECT
				'01M3XZY40AXWRHDJ71CM8DBF8S',
				'blog',
				OLD.id,
				change_epoch,
				1,
				'pending',
				0,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				NULL,
				NULL,
				NULL,
				NULL,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			FROM _emdash_media_usage_index_status
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'blog'
				AND collection_id = '01M3XZY40AXWRHDJ71CM8DBF8S'
				AND capture_state = 'active'
			ON CONFLICT (collection_id, content_id) DO UPDATE SET
				collection_slug = excluded.collection_slug,
				change_epoch = excluded.change_epoch,
				work_version = _emdash_media_usage_work.work_version + 1,
				state = 'pending',
				attempt_count = 0,
				next_attempt_at = excluded.next_attempt_at,
				lease_token = NULL,
				lease_expires_at = NULL,
				last_attempted_at = NULL,
				last_error_code = NULL,
				updated_at = excluded.updated_at;
		END;
CREATE TRIGGER "emdash_mu_f7588ba642e2d9b6a99a42089a0a1172_ai"
		AFTER INSERT ON "ec_site"
		FOR EACH ROW
		BEGIN
			UPDATE _emdash_media_usage_index_status
			SET change_epoch = change_epoch + 1,
				status = CASE WHEN status = 'complete' THEN 'stale' ELSE status END,
				completed_at = CASE WHEN status = 'complete' THEN NULL ELSE completed_at END,
				updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'site'
				AND collection_id = '01M3XZY45FN4XAARD49GAEMBMB'
				AND capture_state = 'active'
				AND EXISTS (
					SELECT 1
					FROM _emdash_collections AS collection
					WHERE collection.id = '01M3XZY45FN4XAARD49GAEMBMB'
						AND collection.slug = 'site'
				);

			SELECT CASE
				WHEN changes() <> 1 THEN RAISE(ABORT, 'media usage capture inactive')
			END;

			INSERT INTO _emdash_media_usage_work (
				collection_id,
				collection_slug,
				content_id,
				change_epoch,
				work_version,
				state,
				attempt_count,
				next_attempt_at,
				lease_token,
				lease_expires_at,
				last_attempted_at,
				last_error_code,
				created_at,
				updated_at
			)
			SELECT
				'01M3XZY45FN4XAARD49GAEMBMB',
				'site',
				NEW.id,
				change_epoch,
				1,
				'pending',
				0,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				NULL,
				NULL,
				NULL,
				NULL,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			FROM _emdash_media_usage_index_status
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'site'
				AND collection_id = '01M3XZY45FN4XAARD49GAEMBMB'
				AND capture_state = 'active'
			ON CONFLICT (collection_id, content_id) DO UPDATE SET
				collection_slug = excluded.collection_slug,
				change_epoch = excluded.change_epoch,
				work_version = _emdash_media_usage_work.work_version + 1,
				state = 'pending',
				attempt_count = 0,
				next_attempt_at = excluded.next_attempt_at,
				lease_token = NULL,
				lease_expires_at = NULL,
				last_attempted_at = NULL,
				last_error_code = NULL,
				updated_at = excluded.updated_at;
		END;
CREATE TRIGGER "emdash_mu_f7588ba642e2d9b6a99a42089a0a1172_au"
		AFTER UPDATE ON "ec_site"
		FOR EACH ROW
		BEGIN
			UPDATE _emdash_media_usage_index_status
			SET change_epoch = change_epoch + 1,
				status = CASE WHEN status = 'complete' THEN 'stale' ELSE status END,
				completed_at = CASE WHEN status = 'complete' THEN NULL ELSE completed_at END,
				updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'site'
				AND collection_id = '01M3XZY45FN4XAARD49GAEMBMB'
				AND capture_state = 'active'
				AND EXISTS (
					SELECT 1
					FROM _emdash_collections AS collection
					WHERE collection.id = '01M3XZY45FN4XAARD49GAEMBMB'
						AND collection.slug = 'site'
				);

			SELECT CASE
				WHEN changes() <> 1 THEN RAISE(ABORT, 'media usage capture inactive')
			END;

			INSERT INTO _emdash_media_usage_work (
				collection_id,
				collection_slug,
				content_id,
				change_epoch,
				work_version,
				state,
				attempt_count,
				next_attempt_at,
				lease_token,
				lease_expires_at,
				last_attempted_at,
				last_error_code,
				created_at,
				updated_at
			)
			SELECT
				'01M3XZY45FN4XAARD49GAEMBMB',
				'site',
				NEW.id,
				change_epoch,
				1,
				'pending',
				0,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				NULL,
				NULL,
				NULL,
				NULL,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			FROM _emdash_media_usage_index_status
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'site'
				AND collection_id = '01M3XZY45FN4XAARD49GAEMBMB'
				AND capture_state = 'active'
			ON CONFLICT (collection_id, content_id) DO UPDATE SET
				collection_slug = excluded.collection_slug,
				change_epoch = excluded.change_epoch,
				work_version = _emdash_media_usage_work.work_version + 1,
				state = 'pending',
				attempt_count = 0,
				next_attempt_at = excluded.next_attempt_at,
				lease_token = NULL,
				lease_expires_at = NULL,
				last_attempted_at = NULL,
				last_error_code = NULL,
				updated_at = excluded.updated_at;
		END;
CREATE TRIGGER "emdash_mu_f7588ba642e2d9b6a99a42089a0a1172_ad"
		AFTER DELETE ON "ec_site"
		FOR EACH ROW
		BEGIN
			UPDATE _emdash_media_usage_index_status
			SET change_epoch = change_epoch + 1,
				status = CASE WHEN status = 'complete' THEN 'stale' ELSE status END,
				completed_at = CASE WHEN status = 'complete' THEN NULL ELSE completed_at END,
				updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'site'
				AND collection_id = '01M3XZY45FN4XAARD49GAEMBMB'
				AND capture_state = 'active'
				AND EXISTS (
					SELECT 1
					FROM _emdash_collections AS collection
					WHERE collection.id = '01M3XZY45FN4XAARD49GAEMBMB'
						AND collection.slug = 'site'
				);

			SELECT CASE
				WHEN changes() <> 1 THEN RAISE(ABORT, 'media usage capture inactive')
			END;

			INSERT INTO _emdash_media_usage_work (
				collection_id,
				collection_slug,
				content_id,
				change_epoch,
				work_version,
				state,
				attempt_count,
				next_attempt_at,
				lease_token,
				lease_expires_at,
				last_attempted_at,
				last_error_code,
				created_at,
				updated_at
			)
			SELECT
				'01M3XZY45FN4XAARD49GAEMBMB',
				'site',
				OLD.id,
				change_epoch,
				1,
				'pending',
				0,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				NULL,
				NULL,
				NULL,
				NULL,
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
				strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
			FROM _emdash_media_usage_index_status
			WHERE adapter_id = 'content-media'
				AND scope_type = 'collection'
				AND scope_key = 'site'
				AND collection_id = '01M3XZY45FN4XAARD49GAEMBMB'
				AND capture_state = 'active'
			ON CONFLICT (collection_id, content_id) DO UPDATE SET
				collection_slug = excluded.collection_slug,
				change_epoch = excluded.change_epoch,
				work_version = _emdash_media_usage_work.work_version + 1,
				state = 'pending',
				attempt_count = 0,
				next_attempt_at = excluded.next_attempt_at,
				lease_token = NULL,
				lease_expires_at = NULL,
				last_attempted_at = NULL,
				last_error_code = NULL,
				updated_at = excluded.updated_at;
		END;