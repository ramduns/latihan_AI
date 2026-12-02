-- 001_initial_schema.down.sql
-- Rollback skema awal Portfolio Website & CMS

DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS analytics_events;
DROP TABLE IF EXISTS contact_messages;
DROP TABLE IF EXISTS portfolio_item_tags;
DROP TABLE IF EXISTS tags;
DROP TABLE IF EXISTS media_assets;
DROP TABLE IF EXISTS portfolio_items;
DROP TABLE IF EXISTS auth_tokens;
DROP TABLE IF EXISTS oauth_accounts;
DROP TABLE IF EXISTS users;
