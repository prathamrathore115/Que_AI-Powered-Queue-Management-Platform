if (!process.env.QUE_DB_PASSWORD) throw new Error('Set QUE_DB_PASSWORD');
db.getSiblingDB('que').createUser({
  user: 'queapp', pwd: process.env.QUE_DB_PASSWORD, roles: [{ role: 'readWrite', db: 'que' }],
});
