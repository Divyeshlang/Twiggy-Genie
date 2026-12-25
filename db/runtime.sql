REVOKE ALL ON SCHEMA twiggy FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL TABLES IN SCHEMA twiggy FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA twiggy FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA twiggy TO twiggy_app;
GRANT SELECT ON twiggy.restaurants, twiggy.dishes TO twiggy_app;
GRANT SELECT, INSERT, UPDATE ON twiggy.accounts, twiggy.orders, twiggy.messages TO twiggy_app;
GRANT SELECT, INSERT, DELETE ON twiggy.tokens TO twiggy_app;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA twiggy TO twiggy_app;
