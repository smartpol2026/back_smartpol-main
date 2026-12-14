CREATE TABLE IF NOT EXISTS election_results (
  id SERIAL PRIMARY KEY,
  "campaignId" INTEGER NOT NULL REFERENCES campaigns(id),
  "candidateId" INTEGER NOT NULL REFERENCES candidates(id),
  "votingBoothId" INTEGER NOT NULL REFERENCES voting_booths(id),
  "tableNumber" INTEGER NOT NULL CHECK ("tableNumber" > 0),
  votes INTEGER NOT NULL CHECK (votes >= 0),
  "evidencePath" TEXT NOT NULL,
  "evidenceOriginalName" TEXT NOT NULL,
  "evidenceMimeType" TEXT NOT NULL,
  "evidenceSizeBytes" INTEGER NOT NULL CHECK ("evidenceSizeBytes" > 0),
  "createdByUserId" INTEGER NOT NULL REFERENCES users(id),
  "createdAt" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_election_result_candidate_table
    UNIQUE ("campaignId", "candidateId", "votingBoothId", "tableNumber")
);

INSERT INTO permissions (name, resource, action, description)
VALUES ('election-results:create', 'election-results', 'create', 'Registrar resultados electorales')
ON CONFLICT (name) DO NOTHING;

INSERT INTO role_permissions ("roleId", "permissionId")
SELECT 5, id FROM permissions WHERE name = 'election-results:create'
ON CONFLICT ("roleId", "permissionId") DO NOTHING;
