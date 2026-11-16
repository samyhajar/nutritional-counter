// Imported first by scripts that only need to construct modules (schema
// generation, type checks) without connecting to a real database.
process.env.DATABASE_URL ??= "postgresql://placeholder:placeholder@localhost:5432/placeholder";
process.env.BETTER_AUTH_URL ??= "http://localhost:3000";
process.env.BETTER_AUTH_SECRET ??= "placeholder-secret-placeholder-secret-0000";
