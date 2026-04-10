-- Legacy stock artifacts (inventory microservice + orders.inventory_items). Safe on fresh DBs.
DROP TABLE IF EXISTS orders.inventory_items;
DROP SCHEMA IF EXISTS inventory CASCADE;
