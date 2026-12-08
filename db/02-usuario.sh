#!/bin/bash
# Lo ejecuta la imagen de MariaDB al crear la base por primera vez.
# Usuario de la app: solo leer y escribir datos, no crear ni borrar tablas.
case "${DB_PASS:-}" in
  "" | *[!A-Za-z0-9_-]*)
    echo "DB_PASS (env/db.env) está vacía o tiene caracteres distintos de letras, números, _ y -." >&2
    exit 1
    ;;
esac

MYSQL_PWD="$MARIADB_ROOT_PASSWORD" mariadb --protocol=socket -uroot <<SQL
CREATE USER 'agenda'@'%' IDENTIFIED BY '${DB_PASS}';
GRANT SELECT, INSERT, UPDATE, DELETE ON agenda.* TO 'agenda'@'%';
SQL
