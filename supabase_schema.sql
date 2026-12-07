-- ===================================================================
-- FUSION THEMES MARKETPLACE: COMPLETE PRODUCTION POSTGRESQL SCHEMA
-- Compatible with Supabase, Neon, AWS RDS, Railway, or standard PostgreSQL
-- Safe & idempotent: works on fresh databases and upgrades older schemas.
-- ===================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Drop dependent view before any table alterations
DROP VIEW IF EXISTS v_template_marketplace;

-- ===================================================================
-- 2. USERS & PROFILES TABLE (Developers, Clients, Admin)
-- ===================dc================================================
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    login_id TEXT UNIQUE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT CHECK (role IN ('developer', 'client', 'admin')) NOT NULL DEFAULT 'client',
    company TEXT,
    avatar_url TEXT,
    title TEXT,
    bio TEXT,
    specialties TEXT[] DEFAULT '{}',
    hourly_rate NUMERIC(10, 2),
    joined_date TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===================================================================
-- 3. CATEGORIES TABLE (18 Marketplace Categories)
-- ===================================================================
CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    icon TEXT,
    color TEXT,
    border_color TEXT,
    display_order INTEGER DEFAULT 0
);

-- ===================================================================
-- 4. TEMPLATES TABLE (Developer-Uploaded & Curated Templates)
-- ===================================================================
CREATE TABLE IF NOT EXISTS templates (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    subtitle TEXT,
    category_id TEXT REFERENCES categories(id) ON DELETE RESTRICT,
    category_name TEXT,
    developer_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    developer_name TEXT,
    price NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    image_url TEXT NOT NULL,
    banner_image_url TEXT,
    demo_url TEXT NOT NULL,
    source_zip_url TEXT,
    language TEXT NOT NULL DEFAULT 'JavaScript (ES6+)',
    framework TEXT NOT NULL DEFAULT 'React 18 & Tailwind CSS',
    technologies TEXT[] DEFAULT '{}',
    tags TEXT[] DEFAULT '{}',
    description TEXT,
    features TEXT[] DEFAULT '{}',
    sales_count INTEGER NOT NULL DEFAULT 0,
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    is_trending BOOLEAN NOT NULL DEFAULT FALSE,
    is_approved BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===================================================================
-- 5. ORDERS TABLE (Verified Client Purchases)
-- ===================================================================
CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY, -- e.g., 'ORD-582910'
    customer_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    customer_name TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    transaction_id TEXT,
    total_amount NUMERIC(10, 2) NOT NULL,
    status TEXT CHECK (status IN ('Pending', 'Completed', 'Failed', 'Refunded')) DEFAULT 'Completed',
    verified BOOLEAN NOT NULL DEFAULT TRUE,
    payment_gateway TEXT DEFAULT 'Stripe',
    payment_method TEXT,
    order_date TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===================================================================
-- 6. ORDER LINE ITEMS TABLE (Order <-> Template)
-- ===================================================================
CREATE TABLE IF NOT EXISTS order_items (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    template_id TEXT REFERENCES templates(id) ON DELETE SET NULL,
    template_title TEXT,
    category TEXT,
    category_name TEXT,
    price NUMERIC(10, 2) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===================================================================
-- 7. PAYMENT TRANSACTIONS TABLE (Payment Gateway Verification Ledger)
-- ===================================================================
CREATE TABLE IF NOT EXISTS payment_transactions (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    transaction_reference TEXT UNIQUE NOT NULL,
    gateway TEXT NOT NULL DEFAULT 'Stripe',
    amount NUMERIC(10, 2) NOT NULL,
    currency TEXT NOT NULL DEFAULT 'USD',
    payment_status TEXT CHECK (payment_status IN ('succeeded', 'declined', 'pending', 'cancelled', 'refunded')) NOT NULL DEFAULT 'succeeded',
    card_brand TEXT,
    card_last4 TEXT,
    verified_by_server BOOLEAN DEFAULT TRUE,
    raw_response JSONB,
    verified_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===================================================================
-- 8. REVIEWS & RATINGS TABLE
-- ===================================================================
CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    template_id TEXT NOT NULL REFERENCES templates(id) ON DELETE CASCADE,
    user_id TEXT,
    user_name TEXT NOT NULL,
    user_role TEXT DEFAULT 'Verified Client',
    user_email TEXT,
    rating INTEGER CHECK (rating >= 1 AND rating <= 5) NOT NULL,
    title TEXT,
    comment TEXT NOT NULL,
    review_date TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===================================================================
-- 9. TEMPLATE LIKES TABLE (1 Like per User Identifier per Template)
-- ===================================================================
CREATE TABLE IF NOT EXISTS template_likes (
    template_id TEXT NOT NULL REFERENCES templates(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (template_id, user_id)
);

-- ===================================================================
-- 10. CLIENT-TO-DEVELOPER CONVERSATIONS & MESSAGES
-- ===================================================================
CREATE TABLE IF NOT EXISTS conversations (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    client_id TEXT NOT NULL,
    client_name TEXT NOT NULL,
    client_email TEXT NOT NULL,
    developer_id TEXT NOT NULL,
    developer_name TEXT NOT NULL,
    developer_email TEXT,
    template_id TEXT REFERENCES templates(id) ON DELETE SET NULL,
    template_title TEXT,
    subject TEXT,
    budget TEXT,
    timeline TEXT,
    last_message TEXT,
    last_message_at TIMESTAMPTZ DEFAULT NOW(),
    unread_by_dev INTEGER NOT NULL DEFAULT 0,
    unread_by_client INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    sender_id TEXT NOT NULL,
    sender_role TEXT CHECK (sender_role IN ('developer', 'client', 'admin')) NOT NULL,
    sender_name TEXT NOT NULL,
    text TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===================================================================
-- 11. CLIENT CUSTOM PROJECT BRIEFS
-- ===================================================================
CREATE TABLE IF NOT EXISTS client_requests (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    client_id TEXT,
    client_name TEXT DEFAULT 'Valued Client',
    client_email TEXT DEFAULT 'client@fusion.com',
    template_ref_id TEXT REFERENCES templates(id) ON DELETE SET NULL,
    category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
    category_name TEXT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    budget TEXT,
    timeline TEXT,
    reference_url TEXT,
    status TEXT DEFAULT 'Pending Review',
    request_date TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===================================================================
-- 12. EMAIL NOTIFICATIONS LOG TABLE
-- ===================================================================
CREATE TABLE IF NOT EXISTS email_notifications (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    to_email TEXT NOT NULL,
    recipient_name TEXT,
    recipient_id TEXT,
    client_name TEXT,
    client_email TEXT,
    template_title TEXT,
    subject TEXT NOT NULL,
    preview TEXT,
    status TEXT DEFAULT 'Delivered (SMTP Verified)',
    conversation_id TEXT REFERENCES conversations(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===================================================================
-- 13. SYSTEM SETTINGS TABLE (Marketplace Configuration)
-- ===================================================================
CREATE TABLE IF NOT EXISTS system_settings (
    id TEXT PRIMARY KEY DEFAULT 'default',
    central_developer_email TEXT NOT NULL DEFAULT 'dev-notifications@fusionthemes.com',
    platform_commission NUMERIC(5, 2) NOT NULL DEFAULT 15,
    support_email TEXT NOT NULL DEFAULT 'support@fusionthemes.com',
    enable_email_alerts BOOLEAN NOT NULL DEFAULT TRUE,
    payment_config JSONB NOT NULL DEFAULT '{"mode":"test","stripePublishableKey":"","currency":"USD"}'::jsonb,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===================================================================
-- 14. SYSTEM ACTIVITY LOGS TABLE
-- ===================================================================
CREATE TABLE IF NOT EXISTS activity_logs (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    action TEXT NOT NULL,
    description TEXT NOT NULL,
    actor TEXT NOT NULL DEFAULT 'System',
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ===================================================================
-- 15. SAFE UPGRADE MIGRATION FROM OLDER SCHEMA (IF APPLICABLE)
-- ===================================================================
DO $$
BEGIN
    -- Migrate UUID columns to TEXT if upgrading from an older version of this schema
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'id' AND data_type = 'uuid'
    ) THEN
        ALTER TABLE IF EXISTS templates DROP CONSTRAINT IF EXISTS templates_developer_id_fkey;
        ALTER TABLE IF EXISTS orders DROP CONSTRAINT IF EXISTS orders_customer_id_fkey;
        ALTER TABLE IF EXISTS reviews DROP CONSTRAINT IF EXISTS reviews_user_id_fkey;
        ALTER TABLE IF EXISTS template_likes DROP CONSTRAINT IF EXISTS template_likes_user_id_fkey;
        ALTER TABLE IF EXISTS conversations DROP CONSTRAINT IF EXISTS conversations_client_id_fkey;
        ALTER TABLE IF EXISTS conversations DROP CONSTRAINT IF EXISTS conversations_developer_id_fkey;
        ALTER TABLE IF EXISTS messages DROP CONSTRAINT IF EXISTS messages_sender_id_fkey;
        ALTER TABLE IF EXISTS messages DROP CONSTRAINT IF EXISTS messages_conversation_id_fkey;
        ALTER TABLE IF EXISTS client_requests DROP CONSTRAINT IF EXISTS client_requests_client_id_fkey;

        ALTER TABLE users ALTER COLUMN id TYPE TEXT USING id::text;
        ALTER TABLE users ALTER COLUMN id SET DEFAULT gen_random_uuid()::text;
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'templates' AND column_name = 'developer_id' AND data_type = 'uuid'
    ) THEN
        ALTER TABLE templates DROP CONSTRAINT IF EXISTS templates_developer_id_fkey;
        ALTER TABLE templates ALTER COLUMN developer_id TYPE TEXT USING developer_id::text;
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'customer_id' AND data_type = 'uuid'
    ) THEN
        ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_customer_id_fkey;
        ALTER TABLE orders ALTER COLUMN customer_id TYPE TEXT USING customer_id::text;
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'order_items' AND column_name = 'id' AND data_type = 'uuid'
    ) THEN
        ALTER TABLE order_items ALTER COLUMN id TYPE TEXT USING id::text;
        ALTER TABLE order_items ALTER COLUMN id SET DEFAULT gen_random_uuid()::text;
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'payment_transactions' AND column_name = 'id' AND data_type = 'uuid'
    ) THEN
        ALTER TABLE payment_transactions ALTER COLUMN id TYPE TEXT USING id::text;
        ALTER TABLE payment_transactions ALTER COLUMN id SET DEFAULT gen_random_uuid()::text;
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'reviews' AND column_name = 'id' AND data_type = 'uuid'
    ) THEN
        ALTER TABLE reviews DROP CONSTRAINT IF EXISTS reviews_user_id_fkey;
        ALTER TABLE reviews ALTER COLUMN id TYPE TEXT USING id::text;
        ALTER TABLE reviews ALTER COLUMN id SET DEFAULT gen_random_uuid()::text;
        ALTER TABLE reviews ALTER COLUMN user_id TYPE TEXT USING user_id::text;
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'template_likes' AND column_name = 'user_id' AND data_type = 'uuid'
    ) THEN
        ALTER TABLE template_likes DROP CONSTRAINT IF EXISTS template_likes_user_id_fkey;
        ALTER TABLE template_likes ALTER COLUMN user_id TYPE TEXT USING user_id::text;
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'conversations' AND column_name = 'id' AND data_type = 'uuid'
    ) THEN
        ALTER TABLE IF EXISTS messages DROP CONSTRAINT IF EXISTS messages_conversation_id_fkey;
        ALTER TABLE conversations DROP CONSTRAINT IF EXISTS conversations_client_id_fkey;
        ALTER TABLE conversations DROP CONSTRAINT IF EXISTS conversations_developer_id_fkey;
        ALTER TABLE conversations ALTER COLUMN id TYPE TEXT USING id::text;
        ALTER TABLE conversations ALTER COLUMN id SET DEFAULT gen_random_uuid()::text;
        ALTER TABLE conversations ALTER COLUMN client_id TYPE TEXT USING client_id::text;
        ALTER TABLE conversations ALTER COLUMN developer_id TYPE TEXT USING developer_id::text;
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'messages' AND column_name = 'id' AND data_type = 'uuid'
    ) THEN
        ALTER TABLE messages DROP CONSTRAINT IF EXISTS messages_conversation_id_fkey;
        ALTER TABLE messages DROP CONSTRAINT IF EXISTS messages_sender_id_fkey;
        ALTER TABLE messages ALTER COLUMN id TYPE TEXT USING id::text;
        ALTER TABLE messages ALTER COLUMN id SET DEFAULT gen_random_uuid()::text;
        ALTER TABLE messages ALTER COLUMN conversation_id TYPE TEXT USING conversation_id::text;
        ALTER TABLE messages ALTER COLUMN sender_id TYPE TEXT USING sender_id::text;
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'client_requests' AND column_name = 'id' AND data_type = 'uuid'
    ) THEN
        ALTER TABLE client_requests DROP CONSTRAINT IF EXISTS client_requests_client_id_fkey;
        ALTER TABLE client_requests ALTER COLUMN id TYPE TEXT USING id::text;
        ALTER TABLE client_requests ALTER COLUMN id SET DEFAULT gen_random_uuid()::text;
        ALTER TABLE client_requests ALTER COLUMN client_id TYPE TEXT USING client_id::text;
    END IF;

    -- Relax order_items.template_id FK to ON DELETE SET NULL so templates can be deleted safely
    ALTER TABLE order_items DROP CONSTRAINT IF EXISTS order_items_template_id_fkey;
    ALTER TABLE order_items
        ADD CONSTRAINT order_items_template_id_fkey
        FOREIGN KEY (template_id) REFERENCES templates(id) ON DELETE SET NULL;
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Schema migration notice: %', SQLERRM;
END $$;

-- Ensure all newer columns exist when upgrading existing tables
ALTER TABLE users ADD COLUMN IF NOT EXISTS title TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS specialties TEXT[] DEFAULT '{}';
ALTER TABLE users ADD COLUMN IF NOT EXISTS joined_date TEXT;

ALTER TABLE categories ADD COLUMN IF NOT EXISTS color TEXT;
ALTER TABLE categories ADD COLUMN IF NOT EXISTS border_color TEXT;

ALTER TABLE templates ADD COLUMN IF NOT EXISTS category_name TEXT;
ALTER TABLE templates ADD COLUMN IF NOT EXISTS developer_name TEXT;
ALTER TABLE templates ADD COLUMN IF NOT EXISTS banner_image_url TEXT;
ALTER TABLE templates ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}';
ALTER TABLE templates ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE templates ADD COLUMN IF NOT EXISTS is_trending BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE templates ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE orders ADD COLUMN IF NOT EXISTS transaction_id TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS verified BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_gateway TEXT DEFAULT 'Stripe';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS order_date TEXT;

ALTER TABLE order_items ADD COLUMN IF NOT EXISTS template_title TEXT;
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS category TEXT;
ALTER TABLE order_items ADD COLUMN IF NOT EXISTS category_name TEXT;

ALTER TABLE reviews ADD COLUMN IF NOT EXISTS user_role TEXT DEFAULT 'Verified Client';
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS user_email TEXT;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS review_date TEXT;

ALTER TABLE conversations ADD COLUMN IF NOT EXISTS client_name TEXT;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS client_email TEXT;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS developer_name TEXT;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS developer_email TEXT;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS template_title TEXT;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS subject TEXT;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS budget TEXT;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS timeline TEXT;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS last_message TEXT;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS last_message_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS unread_by_dev INTEGER NOT NULL DEFAULT 0;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS unread_by_client INTEGER NOT NULL DEFAULT 0;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

ALTER TABLE client_requests ADD COLUMN IF NOT EXISTS client_name TEXT DEFAULT 'Valued Client';
ALTER TABLE client_requests ADD COLUMN IF NOT EXISTS client_email TEXT DEFAULT 'client@fusion.com';
ALTER TABLE client_requests ADD COLUMN IF NOT EXISTS category_name TEXT;
ALTER TABLE client_requests ADD COLUMN IF NOT EXISTS reference_url TEXT;
ALTER TABLE client_requests ADD COLUMN IF NOT EXISTS request_date TEXT;

-- Recreate clean foreign keys where needed
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'templates_developer_id_fkey') THEN
        ALTER TABLE templates ADD CONSTRAINT templates_developer_id_fkey
            FOREIGN KEY (developer_id) REFERENCES users(id) ON DELETE SET NULL;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'messages_conversation_id_fkey') THEN
        ALTER TABLE messages ADD CONSTRAINT messages_conversation_id_fkey
            FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE;
    END IF;
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Foreign key ensure notice: %', SQLERRM;
END $$;

-- ===================================================================
-- 16. SEED REQUIRED REFERENCE DATA (Categories, Users, Settings)
-- ===================================================================

-- Seed all 19 marketplace categories (prevents FK failures on template upload)
INSERT INTO categories (id, name, slug, description, icon, display_order) VALUES
    ('business', 'Business', 'business', 'Corporate, consulting, financial services, and agency templates.', 'Briefcase', 1),
    ('portfolio', 'Portfolio', 'portfolio', 'Showcase your personal work, resume, and creative projects.', 'User', 2),
    ('ecommerce', 'eCommerce', 'ecommerce', 'Online store fronts, fashion, electronics, and digital products.', 'ShoppingBag', 3),
    ('blog', 'Blog', 'blog', 'Magazines, news publications, personal blogs, and editorial themes.', 'FileText', 4),
    ('technology', 'Technology', 'technology', 'Software development, IT services, AI tools, and tech startup designs.', 'Cpu', 5),
    ('education', 'Education', 'education', 'Universities, online courses, LMS systems, and academy layouts.', 'GraduationCap', 6),
    ('medical', 'Medical & Health', 'medical', 'Hospitals, clinics, fitness centers, and wellness platforms.', 'HeartPulse', 7),
    ('creative', 'Creative Agency', 'creative', 'Design studios, branding agencies, photography, and video.', 'Palette', 8),
    ('real-estate', 'Real Estate', 'real-estate', 'Property listings, realtors, architecture, and booking sites.', 'Building2', 9),
    ('entertainment', 'Entertainment', 'entertainment', 'Music artists, podcast shows, gaming, and event streaming.', 'Film', 10),
    ('landing-page', 'Landing Page', 'landing-page', 'High-converting lead generation and marketing landing pages.', 'Rocket', 11),
    ('saas', 'SaaS & App', 'saas', 'Software-as-a-service web apps, mobile app landing pages, and APIs.', 'Cloud', 12),
    ('construction', 'Construction', 'construction', 'Building, architecture, engineering, and renovation templates.', 'HardHat', 13),
    ('automotive', 'Automotive', 'automotive', 'Car dealerships, auto repair, rental agencies, and parts stores.', 'Car', 14),
    ('ai-tools', 'AI & Machine Learning', 'ai-tools', 'AI SaaS platforms, neural tools, generative copilot wrappers, and LLM interfaces.', 'Sparkles', 15),
    ('crypto-web3', 'Crypto & Web3', 'crypto-web3', 'DeFi exchanges, Web3 wallet dashboards, NFT marketplaces, and staking apps.', 'Coins', 16),
    ('restaurant-food', 'Restaurant & Food', 'restaurant-food', 'Fine dining bistros, cafes, cloud kitchens, online food ordering, and culinary sites.', 'Utensils', 17),
    ('fitness-gym', 'Fitness & Gym', 'fitness-gym', 'Gym clubs, personal fitness coaches, workout tracking portals, and yoga studios.', 'Dumbbell', 18),
    ('agriculture', 'Agriculture', 'agriculture', 'Smart farming, agritech platforms, organic farms, crop analytics, and agribusiness.', 'Sprout', 19)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    slug = EXCLUDED.slug,
    description = EXCLUDED.description,
    icon = EXCLUDED.icon,
    display_order = EXCLUDED.display_order;

-- Seed 13 verified developers + default client & admin accounts
INSERT INTO users (id, login_id, email, full_name, role, company, title, joined_date) VALUES
    ('empsf167it-tech', 'empsf167it-tech', 'empsf167it-tech@fusionthemes.com', 'Prathimannan M', 'developer', 'Fusion Themes', 'Lead Full-Stack & UI/UX Developer', '2025-01-15'),
    ('empsf168it-tech', 'empsf168it-tech', 'empsf168it-tech@fusionthemes.com', 'Meiarasan', 'developer', 'Fusion Themes', 'Senior Frontend Architect', '2025-02-10'),
    ('empsf163it-tech', 'empsf163it-tech', 'empsf163it-tech@fusionthemes.com', 'Vamsi', 'developer', 'Fusion Themes', 'EdTech & Learning Platforms Engineer', '2025-02-18'),
    ('empsf174it-tech', 'empsf174it-tech', 'empsf174it-tech@fusionthemes.com', 'Prasanna C', 'developer', 'Fusion Themes', 'Creative Web & Animation Specialist', '2025-03-01'),
    ('empsf178it-tech', 'empsf178it-tech', 'empsf178it-tech@fusionthemes.com', 'Santhosh', 'developer', 'Fusion Themes', 'Commercial & Corporate Theme Developer', '2025-03-05'),
    ('empsf179it-tech', 'empsf179it-tech', 'empsf179it-tech@fusionthemes.com', 'Meyyappan', 'developer', 'Fusion Themes', 'Media & Streaming Web Engineer', '2025-03-12'),
    ('empsf175it-tech', 'empsf175it-tech', 'empsf175it-tech@fusionthemes.com', 'Prasanna D', 'developer', 'Fusion Themes', 'E-commerce & Portal Specialist', '2025-03-15'),
    ('empsf172it-tech', 'empsf172it-tech', 'empsf172it-tech@fusionthemes.com', 'Gayathree', 'developer', 'Fusion Themes', 'SaaS & Web3 UI Developer', '2025-03-20'),
    ('empsf166it-tech', 'empsf166it-tech', 'empsf166it-tech@fusionthemes.com', 'Shalini', 'developer', 'Fusion Themes', 'Health, Medical & Wellness Web Engineer', '2025-03-25'),
    ('empsf170it-tech', 'empsf170it-tech', 'empsf170it-tech@fusionthemes.com', 'Dhivya', 'developer', 'Fusion Themes', 'Real Estate & Agency Solutions Developer', '2025-04-01'),
    ('empsf173it-tech', 'empsf173it-tech', 'empsf173it-tech@fusionthemes.com', 'Subash', 'developer', 'Fusion Themes', 'Automotive & Logistics UI Architect', '2025-04-05'),
    ('empsf164it-tech', 'empsf164it-tech', 'empsf164it-tech@fusionthemes.com', 'Srivatsan', 'developer', 'Fusion Themes', 'Portfolio & Creative Design Director', '2025-04-10'),
    ('empsf160it-tech', 'empsf160it-tech', 'empsf160it-tech@fusionthemes.com', 'Suriya', 'developer', 'Fusion Themes', 'Fintech & Investment Advisory Specialist', '2025-04-15'),
    ('client-sarah', 'client-sarah', 'client@fusion.com', 'Sarah Client', 'client', 'Nexus Creative Studio', 'Client Member', '2026-09-01'),
    ('admin-chief', 'admin-chief', 'admin@fusion.com', 'Chief Admin', 'admin', 'Fusion Themes', 'Platform Administrator', '2025-01-01')
ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    full_name = EXCLUDED.full_name,
    role = EXCLUDED.role,
    title = EXCLUDED.title;

-- Seed default marketplace settings
INSERT INTO system_settings (id, central_developer_email, platform_commission, support_email, enable_email_alerts)
VALUES ('default', 'dev-notifications@fusionthemes.com', 15, 'support@fusionthemes.com', TRUE)
ON CONFLICT (id) DO NOTHING;

-- ===================================================================
-- 17. INDEXES (Optimized for search & low latency)
-- ===================================================================
CREATE INDEX IF NOT EXISTS idx_templates_category ON templates(category_id);
CREATE INDEX IF NOT EXISTS idx_templates_developer ON templates(developer_id);
CREATE INDEX IF NOT EXISTS idx_templates_created ON templates(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_template ON order_items(template_id);
CREATE INDEX IF NOT EXISTS idx_payment_order ON payment_transactions(order_id);
CREATE INDEX IF NOT EXISTS idx_reviews_template ON reviews(template_id);
CREATE INDEX IF NOT EXISTS idx_template_likes_template ON template_likes(template_id);
CREATE INDEX IF NOT EXISTS idx_conversations_dev ON conversations(developer_id);
CREATE INDEX IF NOT EXISTS idx_conversations_client ON conversations(client_id);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_client_requests_created ON client_requests(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created ON activity_logs(created_at DESC);

-- ===================================================================
-- 18. AUTOMATED HELPER FUNCTIONS & VIEWS
-- ===================================================================
CREATE OR REPLACE FUNCTION increment_template_sales(target_template_id TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
    UPDATE public.templates
    SET sales_count = sales_count + 1,
        updated_at = NOW()
    WHERE id = target_template_id;
END;
$$;

-- Enforce RLS & permissions of querying user (security_invoker) instead of view creator
CREATE OR REPLACE VIEW public.v_template_marketplace
WITH (security_invoker = true) AS
SELECT 
    t.*,
    COALESCE(AVG(r.rating), NULL) AS calculated_rating,
    COUNT(DISTINCT r.id) AS reviews_count,
    COUNT(DISTINCT l.user_id) AS likes_count,
    u.full_name AS author_name,
    u.email AS author_email
FROM public.templates t
LEFT JOIN public.users u ON t.developer_id = u.id
LEFT JOIN public.reviews r ON t.id = r.template_id
LEFT JOIN public.template_likes l ON t.id = l.template_id
GROUP BY t.id, u.id;

-- ===================================================================
-- 19. GRANTS & ROW LEVEL SECURITY POLICIES (Supabase Anon Access)
-- ===================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.v_template_marketplace TO anon, authenticated;
GRANT EXECUTE ON FUNCTION increment_template_sales(TEXT) TO anon, authenticated;

-- Enable RLS with open policies for the frontend client
-- (When migrating to Supabase Auth JWTs, scope write policies with auth.uid())
DO $$
DECLARE
    tbl TEXT;
    tables_list TEXT[] := ARRAY[
        'users', 'categories', 'templates', 'orders', 'order_items',
        'payment_transactions', 'reviews', 'template_likes', 'conversations',
        'messages', 'client_requests', 'email_notifications', 'system_settings', 'activity_logs'
    ];
BEGIN
    FOREACH tbl IN ARRAY tables_list LOOP
        EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', tbl);
        EXECUTE format('DROP POLICY IF EXISTS "allow_all_%s" ON %I', tbl, tbl);
        EXECUTE format('CREATE POLICY "allow_all_%s" ON %I FOR ALL TO anon, authenticated USING (true) WITH CHECK (true)', tbl, tbl);
    END LOOP;
END $$;

-- ===================================================================
-- 20. OPTIONAL SUPABASE STORAGE BUCKET FOR UPLOADED TEMPLATE IMAGES
-- ===================================================================
DO $$
BEGIN
    INSERT INTO storage.buckets (id, name, public)
    VALUES ('template-images', 'template-images', TRUE)
    ON CONFLICT (id) DO UPDATE SET public = TRUE;

    DROP POLICY IF EXISTS "Public read template-images" ON storage.objects;
    CREATE POLICY "Public read template-images"
        ON storage.objects FOR SELECT TO anon, authenticated
        USING (bucket_id = 'template-images');

    DROP POLICY IF EXISTS "Allow upload template-images" ON storage.objects;
    CREATE POLICY "Allow upload template-images"
        ON storage.objects FOR INSERT TO anon, authenticated
        WITH CHECK (bucket_id = 'template-images');

    DROP POLICY IF EXISTS "Allow update template-images" ON storage.objects;
    CREATE POLICY "Allow update template-images"
        ON storage.objects FOR UPDATE TO anon, authenticated
        USING (bucket_id = 'template-images');
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Storage bucket setup skipped (app automatically falls back to compressed image data): %', SQLERRM;
END $$;
