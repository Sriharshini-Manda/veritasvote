# Supabase Setup Order

To set up the VeritasVote database and storage correctly, run the SQL files in the `supabase/` directory in the following order:

1.  **`schema.sql`**
    *   Creates all tables, types, and initial schema structure.
    *   **Must run first** because other scripts depend on these tables existing.

2.  **`rls.sql`**
    *   Enables Row Level Security (RLS) and defines policies for table access.
    *   Depends on the tables created in `schema.sql`.

3.  **`storage.sql`**
    *   Creates Storage buckets (`candidate-photos`, `election-banners`) and their access policies.
    *   Can be run any time after the Storage extension is enabled (usually default in Supabase), but logically follows the database schema setup.
