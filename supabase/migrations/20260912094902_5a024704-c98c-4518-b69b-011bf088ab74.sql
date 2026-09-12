CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE OR REPLACE FUNCTION public.normalize_redeem_code(_code text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT upper(regexp_replace(coalesce(_code, ''), '[^A-Za-z0-9]', '', 'g'))
$$;

CREATE OR REPLACE FUNCTION public.submit_redeem_code(p_player_id text, p_redeem_code text, p_username text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_existing_status TEXT;
  v_norm TEXT;
BEGIN
  v_norm := public.normalize_redeem_code(p_redeem_code);

  -- 1) Exact match (raw or normalized) in active table
  SELECT status INTO v_existing_status
  FROM public.redeem_codes
  WHERE redeem_code = p_redeem_code
     OR code = p_redeem_code
     OR public.normalize_redeem_code(redeem_code) = v_norm
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object('success', false, 'duplicate', true, 'status', COALESCE(v_existing_status, 'pending'));
  END IF;

  -- 2) Exact match in archive
  SELECT status INTO v_existing_status
  FROM public.redeem_codes_archive
  WHERE public.normalize_redeem_code(redeem_code) = v_norm
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object('success', false, 'duplicate', true, 'status', COALESCE(v_existing_status, 'already_used'));
  END IF;

  -- 3) Near-duplicate (spam variant) detection: >= 85% similar to an existing code
  IF EXISTS (
    SELECT 1
    FROM public.redeem_codes rc
    WHERE abs(length(public.normalize_redeem_code(rc.redeem_code)) - length(v_norm)) <= 6
      AND similarity(public.normalize_redeem_code(rc.redeem_code), v_norm) >= 0.85
  ) OR EXISTS (
    SELECT 1
    FROM public.redeem_codes_archive ra
    WHERE abs(length(public.normalize_redeem_code(ra.redeem_code)) - length(v_norm)) <= 6
      AND similarity(public.normalize_redeem_code(ra.redeem_code), v_norm) >= 0.85
  ) THEN
    -- Spam variant: do NOT store, do NOT notify admins
    RETURN jsonb_build_object('success', false, 'duplicate', true, 'status', 'invalid', 'spam', true);
  END IF;

  INSERT INTO public.redeem_codes (player_id, redeem_code, code, username, status, user_id)
  VALUES (p_player_id, p_redeem_code, p_redeem_code, p_username, 'pending', auth.uid());

  RETURN jsonb_build_object('success', true, 'duplicate', false, 'status', 'pending');
EXCEPTION WHEN unique_violation THEN
  RETURN jsonb_build_object('success', false, 'duplicate', true, 'status', 'pending');
END;
$function$;