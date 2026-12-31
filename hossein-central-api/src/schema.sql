CREATE TABLE IF NOT EXISTS public.central_records (
  app_id text NOT NULL,
  namespace text NOT NULL DEFAULT 'default',
  record_key text NOT NULL,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (app_id, namespace, record_key)
);
CREATE INDEX IF NOT EXISTS central_records_app_namespace_updated_idx
  ON public.central_records (app_id, namespace, updated_at DESC);
