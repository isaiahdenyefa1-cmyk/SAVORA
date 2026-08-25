-- ==============================================================================
-- SAVORA RESTAURANT - SUPABASE AUTH & ADMIN ROLE CONFIGURATION
-- Admin Email: isaiahdenyefa1@gmail.com
-- ==============================================================================

-- 1. Create the profiles table if it does not already exist
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT,
    phone TEXT,
    avatar_url TEXT,
    role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin', 'staff')),
    saved_addresses JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Enable Row Level Security (RLS) on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- 3. Profiles RLS Policies:
-- Allow users to view their own profile, and allow admins to view all profiles
DROP POLICY IF EXISTS "Users can read own profile or admin can read all" ON public.profiles;
CREATE POLICY "Users can read own profile or admin can read all"
ON public.profiles
FOR SELECT
TO authenticated
USING (
    auth.uid() = id 
    OR (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
);

-- Allow users to update their own contact details, but NOT their role
DROP POLICY IF EXISTS "Users can update own contact info" ON public.profiles;
CREATE POLICY "Users can update own contact info"
ON public.profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (
    auth.uid() = id
    AND (
        -- Prevent regular users from modifying their role
        role = (SELECT role FROM public.profiles WHERE id = auth.uid())
        OR (SELECT role FROM public.profiles WHERE id = auth.uid()) = 'admin'
    )
);

-- 4. Auto-Profile Creation Trigger on new auth.users signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, role, created_at, updated_at)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        CASE 
            WHEN LOWER(NEW.email) = 'isaiahdenyefa1@gmail.com' THEN 'admin'
            ELSE 'customer'
        END,
        NOW(),
        NOW()
    )
    ON CONFLICT (id) DO UPDATE
    SET 
        email = EXCLUDED.email,
        role = CASE 
            WHEN LOWER(EXCLUDED.email) = 'isaiahdenyefa1@gmail.com' THEN 'admin'
            ELSE profiles.role 
        END,
        updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop trigger if exists and recreate
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 5. If the auth user with isaiahdenyefa1@gmail.com already exists in auth.users, assign admin role:
INSERT INTO public.profiles (id, email, full_name, role, created_at, updated_at)
SELECT 
    id,
    email,
    COALESCE(raw_user_meta_data->>'full_name', 'Isaiah Denyefa'),
    'admin',
    NOW(),
    NOW()
FROM auth.users
WHERE LOWER(email) = 'isaiahdenyefa1@gmail.com'
ON CONFLICT (id) DO UPDATE
SET 
    role = 'admin',
    updated_at = NOW();

-- If profiles already has the row by email:
UPDATE public.profiles
SET role = 'admin', updated_at = NOW()
WHERE LOWER(email) = 'isaiahdenyefa1@gmail.com';
