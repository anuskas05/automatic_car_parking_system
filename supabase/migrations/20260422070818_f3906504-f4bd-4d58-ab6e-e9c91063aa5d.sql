
-- Create two admin users directly in auth.users with confirmed email
DO $$
DECLARE
  admin1_id uuid;
  admin2_id uuid;
  encrypted_pw text;
BEGIN
  encrypted_pw := crypt('Parking@Smart#301', gen_salt('bf'));

  -- Admin 1: Pritul
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'agrawalpritul1@gmail.com') THEN
    admin1_id := gen_random_uuid();
    INSERT INTO auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, email_change,
      email_change_token_new, recovery_token
    ) VALUES (
      '00000000-0000-0000-0000-000000000000', admin1_id, 'authenticated', 'authenticated',
      'agrawalpritul1@gmail.com', encrypted_pw, now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"display_name":"Pritul Agrawal"}'::jsonb,
      now(), now(), '', '', '', ''
    );
    INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
    VALUES (gen_random_uuid(), admin1_id,
      jsonb_build_object('sub', admin1_id::text, 'email', 'agrawalpritul1@gmail.com', 'email_verified', true),
      'email', admin1_id::text, now(), now(), now());
  ELSE
    SELECT id INTO admin1_id FROM auth.users WHERE email = 'agrawalpritul1@gmail.com';
  END IF;

  -- Admin 2: Anushka
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'srivastavaanushka878@gmail.com') THEN
    admin2_id := gen_random_uuid();
    INSERT INTO auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, email_change,
      email_change_token_new, recovery_token
    ) VALUES (
      '00000000-0000-0000-0000-000000000000', admin2_id, 'authenticated', 'authenticated',
      'srivastavaanushka878@gmail.com', encrypted_pw, now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"display_name":"Anushka Srivastava"}'::jsonb,
      now(), now(), '', '', '', ''
    );
    INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
    VALUES (gen_random_uuid(), admin2_id,
      jsonb_build_object('sub', admin2_id::text, 'email', 'srivastavaanushka878@gmail.com', 'email_verified', true),
      'email', admin2_id::text, now(), now(), now());
  ELSE
    SELECT id INTO admin2_id FROM auth.users WHERE email = 'srivastavaanushka878@gmail.com';
  END IF;

  -- Ensure profiles exist (handle_new_user trigger may not fire on direct insert)
  INSERT INTO public.profiles (id, display_name, system_user_id, onboarding_complete)
  VALUES (admin1_id, 'Pritul Agrawal', 'SP-ADMIN-' || lpad((floor(random()*1000000))::text, 6, '0'), true)
  ON CONFLICT (id) DO UPDATE SET onboarding_complete = true;

  INSERT INTO public.profiles (id, display_name, system_user_id, onboarding_complete)
  VALUES (admin2_id, 'Anushka Srivastava', 'SP-ADMIN-' || lpad((floor(random()*1000000))::text, 6, '0'), true)
  ON CONFLICT (id) DO UPDATE SET onboarding_complete = true;

  -- Grant admin role (remove any existing 'user' role for cleanliness, then add admin)
  DELETE FROM public.user_roles WHERE user_id IN (admin1_id, admin2_id);
  INSERT INTO public.user_roles (user_id, role) VALUES
    (admin1_id, 'admin'),
    (admin2_id, 'admin');
END $$;
