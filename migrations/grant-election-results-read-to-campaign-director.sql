INSERT INTO permissions (name, resource, action, description)
VALUES ('election-results:read', 'election-results', 'read', 'Consultar resultados electorales y sus evidencias')
ON CONFLICT (name) DO NOTHING;

INSERT INTO role_permissions ("roleId", "permissionId")
SELECT 7, id FROM permissions WHERE name = 'election-results:read'
ON CONFLICT ("roleId", "permissionId") DO NOTHING;
