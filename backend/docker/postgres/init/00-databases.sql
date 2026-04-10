SELECT 'CREATE DATABASE identity_db'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'identity_db')\gexec

SELECT 'CREATE DATABASE venue_db'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'venue_db')\gexec

SELECT 'CREATE DATABASE order_db'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'order_db')\gexec

SELECT 'CREATE DATABASE reservation_db'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'reservation_db')\gexec

SELECT 'CREATE DATABASE menu_db'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'menu_db')\gexec

SELECT 'CREATE DATABASE ops_db'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'ops_db')\gexec

-- Service-owned DB users for stricter local isolation.
SELECT 'CREATE ROLE identity_service LOGIN PASSWORD ''identity_service'''
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'identity_service')\gexec

SELECT 'CREATE ROLE order_service LOGIN PASSWORD ''order_service'''
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'order_service')\gexec

SELECT 'CREATE ROLE ops_service LOGIN PASSWORD ''ops_service'''
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'ops_service')\gexec

GRANT ALL PRIVILEGES ON DATABASE identity_db TO identity_service;
GRANT ALL PRIVILEGES ON DATABASE order_db TO order_service;
GRANT ALL PRIVILEGES ON DATABASE ops_db TO ops_service;
