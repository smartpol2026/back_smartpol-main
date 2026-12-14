-- estimatedParticipation pasa de porcentaje (0-100) a conteo de personas.
ALTER TABLE table_reports
  ALTER COLUMN "estimatedParticipation" TYPE NUMERIC(10, 2);
