-- Marca si el reporte de mesa corresponde a un formulario E-14.
ALTER TABLE table_reports
  ADD COLUMN IF NOT EXISTS "isE14" BOOLEAN NOT NULL DEFAULT false;
