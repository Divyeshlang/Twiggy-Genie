CREATE SCHEMA IF NOT EXISTS twiggy;
CREATE TABLE IF NOT EXISTS twiggy.restaurants(id text primary key, info jsonb not null);
CREATE TABLE IF NOT EXISTS twiggy.dishes(id text primary key, restaurant_id text references twiggy.restaurants, info jsonb not null);
CREATE INDEX IF NOT EXISTS menu ON twiggy.dishes(restaurant_id);
CREATE TABLE IF NOT EXISTS twiggy.accounts(id uuid primary key, email text unique, password text, profile jsonb not null, cart jsonb not null, preview jsonb, created timestamptz default now());
CREATE TABLE IF NOT EXISTS twiggy.tokens(digest text primary key, owner uuid references twiggy.accounts on delete cascade, expires timestamptz not null);
CREATE TABLE IF NOT EXISTS twiggy.orders(id uuid primary key, owner uuid references twiggy.accounts on delete cascade, confirmation text unique not null, snapshot jsonb not null, placed bigint not null, cancelled boolean default false);
CREATE INDEX IF NOT EXISTS history ON twiggy.orders(owner,placed desc);
CREATE TABLE IF NOT EXISTS twiggy.messages(owner uuid references twiggy.accounts on delete cascade, thread uuid, seq bigint generated always as identity, body jsonb not null, primary key(owner,thread,seq));
