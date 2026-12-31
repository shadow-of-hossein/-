CREATE TABLE IF NOT EXISTS public.central_apps (
  id text PRIMARY KEY,
  name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),\n  type text NOT NULL DEFAULT 'app' CHECK (type IN ('game', 'chat', 'app', 'vpn')),
  api_key_hash text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz
);
ALTER TABLE public.central_apps ADD COLUMN IF NOT EXISTS type text NOT NULL DEFAULT 'app';
CREATE INDEX IF NOT EXISTS central_apps_active_created_idx
  ON public.central_apps (created_at DESC) WHERE revoked_at IS NULL;

CREATE TABLE IF NOT EXISTS public.central_records (
  app_id text NOT NULL REFERENCES public.central_apps(id) ON DELETE CASCADE,
  namespace text NOT NULL DEFAULT 'default',
  record_key text NOT NULL,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (app_id, namespace, record_key)
);
CREATE INDEX IF NOT EXISTS central_records_app_namespace_updated_idx
  ON public.central_records (app_id, namespace, updated_at DESC);
