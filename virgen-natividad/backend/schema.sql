CREATE DATABASE IF NOT EXISTS virgen_natividad
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE virgen_natividad;

-- Se guarda el estado completo de la aplicación para conectar esta versión
-- sin reescribir los módulos ni alterar la estructura interna que ya utiliza.
CREATE TABLE IF NOT EXISTS sistema_estado (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  estado LONGTEXT NOT NULL,
  actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_estado_json CHECK (JSON_VALID(estado))
);
