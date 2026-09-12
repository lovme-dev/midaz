CREATE OR REPLACE FUNCTION public.submit_invalid_redeem_code(p_player_id text, p_redeem_code text, p_username text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_norm TEXT;
BEGIN
  v_norm := public.normalize_redeem_code(p_redeem_code);

  IF EXISTS (
    SELECT 1 FROM public.redeem_codes rc
    WHERE public.normalize_redeem_code(rc.redeem_code) = v_norm
       OR (abs(length(public.normalize_redeem_code(rc.redeem_code)) - length(v_norm)) <= 6
           AND similarity(public.normalize_redeem_code(rc.redeem_code), v_norm) >= 0.85)
  ) OR EXISTS (
    SELECT 1 FROM public.redeem_codes_archive ra
    WHERE public.normalize_redeem_code(ra.redeem_code) = v_norm
       OR (abs(length(public.normalize_redeem_code(ra.redeem_code)) - length(v_norm)) <= 6
           AND similarity(public.normalize_redeem_code(ra.redeem_code), v_norm) >= 0.85)
  ) THEN
    RETURN jsonb_build_object('success', false, 'duplicate', true, 'status', 'invalid');
  END IF;

  INSERT INTO public.redeem_codes (player_id, redeem_code, code, username, status, user_id)
  VALUES (p_player_id, p_redeem_code, p_redeem_code, p_username, 'invalid', auth.uid());

  RETURN jsonb_build_object('success', true, 'duplicate', false, 'status', 'invalid');
EXCEPTION WHEN unique_violation THEN
  RETURN jsonb_build_object('success', false, 'duplicate', true, 'status', 'invalid');
END;
$function$;