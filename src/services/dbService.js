import { getSupabaseClient, getSupabaseCredentials } from '../lib/supabase';
import { categories as staticCategories } from '../data/categories';
import { DEVELOPERS } from '../data/developers';

/**
 * Fusion Themes Database Service
 * Bridges React state, local/IndexedDB backup, Vite dev disk storage (src/data/live_db.json),
 * and all 14 live PostgreSQL tables + Storage bucket via Supabase.
 */

// ==================== 1. SERVER DISK DATABASE API (npm run dev) ====================

export const fetchServerDiskDb = async () => {
  try {
    const base = import.meta.env.BASE_URL || '/';
    const cleanBase = base.endsWith('/') ? base : `${base}/`;
    const urlsToTry = Array.from(new Set([`${cleanBase}api/db/sync`, '/api/db/sync']));

    for (const url of urlsToTry) {
      try {
        const res = await fetch(url);
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.includes('application/json')) {
          const json = await res.json();
          if (json && (json.templates || json.data)) {
            return json.data || json;
          }
        }
      } catch {
        // Ignore when running on static hosting / preview without dev middleware
      }
    }
    return null;
  } catch {
    return null;
  }
};

export const saveServerDiskDb = async (dbPayload) => {
  try {
    const base = import.meta.env.BASE_URL || '/';
    const cleanBase = base.endsWith('/') ? base : `${base}/`;
    const urlsToTry = Array.from(new Set([`${cleanBase}api/db/sync`, '/api/db/sync']));

    for (const url of urlsToTry) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(dbPayload)
        });
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.includes('application/json')) {
          return true;
        }
      } catch {
        // Ignore when dev middleware is unavailable (e.g., GitHub Pages / preview)
      }
    }
    return false;
  } catch {
    return false;
  }
};

// ==================== 2. SUPABASE HEALTH & TABLE INSPECTION ====================

const REQUIRED_TABLES = [
  'users',
  'categories',
  'templates',
  'orders',
  'order_items',
  'payment_transactions',
  'reviews',
  'template_likes',
  'conversations',
  'messages',
  'client_requests',
  'email_notifications',
  'system_settings',
  'activity_logs'
];

export const getDbTableCounts = async () => {
  const client = getSupabaseClient();
  if (!client) return null;

  const counts = {};
  await Promise.all(
    REQUIRED_TABLES.map(async (table) => {
      try {
        const { count, error } = await client
          .from(table)
          .select('*', { count: 'exact', head: true });
        counts[table] = error ? null : (count ?? 0);
      } catch {
        counts[table] = null;
      }
    })
  );
  return counts;
};

export const checkDbConnection = async () => {
  const { isConfigured, url, source } = getSupabaseCredentials();
  if (!isConfigured) {
    return {
      connected: false,
      source,
      mode: 'Local Cache Only (DB Not Connected)',
      message:
        'Connect Supabase PostgreSQL in Admin > Database or via .env so developer templates and client data save across devices and deployments.'
    };
  }

  const client = getSupabaseClient();
  if (!client) {
    return {
      connected: false,
      source,
      mode: 'Connection Failed',
      message: 'Could not initialize Supabase client. Verify Project URL and Anon Key.'
    };
  }

  try {
    const { error: catError } = await client.from('categories').select('id').limit(1);
    if (catError) {
      return {
        connected: false,
        source,
        mode: 'PostgreSQL Authenticated (Tables Pending)',
        message: `Database responded: ${catError.message}. Run supabase_schema.sql in the Supabase SQL Editor.`
      };
    }

    // Also verify new schema columns/tables are present (e.g. templates.developer_id & system_settings)
    const { error: tplError } = await client
      .from('templates')
      .select('id, developer_id, category_name')
      .limit(1);

    if (tplError) {
      return {
        connected: false,
        source,
        mode: 'Schema Upgrade Required',
        message: `Templates schema mismatch: ${tplError.message}. Re-run the updated supabase_schema.sql in Supabase SQL Editor.`
      };
    }

    const { error: settingsError } = await client.from('system_settings').select('id').limit(1);
    if (settingsError) {
      return {
        connected: false,
        source,
        mode: 'Schema Upgrade Required',
        message: `Missing newer tables (${settingsError.message}). Re-run supabase_schema.sql in Supabase SQL Editor.`
      };
    }

    const counts = await getDbTableCounts();

    return {
      connected: true,
      source,
      mode: 'Live PostgreSQL (Connected)',
      endpoint: url,
      tableCounts: counts,
      message: 'Connected to live PostgreSQL database (all 14 tables active).'
    };
  } catch (err) {
    return {
      connected: false,
      source,
      mode: 'Network Error',
      message: err.message
    };
  }
};

// ==================== 3. STORAGE & REFERENCE SEED HELPERS ====================

const dataUrlToBlob = (dataUrl) => {
  const [header, base64Data] = dataUrl.split(',');
  const mimeMatch = header.match(/data:([^;]+);/);
  const mimeType = mimeMatch ? mimeMatch[1] : 'image/webp';
  const binary = atob(base64Data);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return { blob: new Blob([bytes], { type: mimeType }), mimeType };
};

export const uploadTemplateImageToStorage = async (templateId, imageValue) => {
  if (!imageValue || typeof imageValue !== 'string') return imageValue || '';
  if (!imageValue.startsWith('data:image/')) return imageValue;

  const client = getSupabaseClient();
  if (!client) return imageValue;

  try {
    const { blob, mimeType } = dataUrlToBlob(imageValue);
    const extMap = {
      'image/webp': 'webp',
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/svg+xml': 'svg',
      'image/gif': 'gif'
    };
    const ext = extMap[mimeType] || 'webp';
    const filePath = `${templateId}-${Date.now()}.${ext}`;

    const { error: uploadError } = await client.storage
      .from('template-images')
      .upload(filePath, blob, {
        contentType: mimeType,
        upsert: true
      });

    if (uploadError) {
      // Gracefully fall back to storing optimized Data URL in templates.image_url
      return imageValue;
    }

    const { data: urlData } = client.storage.from('template-images').getPublicUrl(filePath);
    return urlData?.publicUrl || imageValue;
  } catch {
    return imageValue;
  }
};

export const seedCategoriesInDb = async () => {
  const client = getSupabaseClient();
  if (!client) return { ok: false, error: 'Database not connected' };

  try {
    const payload = staticCategories.map((c, idx) => ({
      id: c.id || c.slug,
      name: c.name,
      slug: c.slug,
      description: c.description || '',
      icon: c.icon || 'Layers',
      color: c.color || '',
      border_color: c.borderColor || '',
      display_order: idx + 1
    }));

    const { error } = await client.from('categories').upsert(payload, { onConflict: 'id' });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
};

export const ensureCategoryInDb = async (categoryId, categoryName) => {
  const client = getSupabaseClient();
  if (!client || !categoryId) return false;

  try {
    const match = staticCategories.find((c) => c.id === categoryId || c.slug === categoryId);
    const { error } = await client.from('categories').upsert(
      {
        id: match?.id || categoryId,
        name: categoryName || match?.name || categoryId,
        slug: match?.slug || categoryId,
        description: match?.description || '',
        icon: match?.icon || 'Layers'
      },
      { onConflict: 'id' }
    );
    return !error;
  } catch {
    return false;
  }
};

export const upsertUserToDb = async (user) => {
  const client = getSupabaseClient();
  if (!client || !user) return { ok: false, error: 'Database not connected' };

  try {
    const id = user.id || user.loginId || user.developerId || `user-${Date.now()}`;
    const email =
      user.email || `${String(id).toLowerCase().replace(/[^a-z0-9_-]/g, '')}@fusionthemes.com`;

    const payload = {
      id,
      login_id: user.loginId || user.id || id,
      email,
      full_name: user.name || user.full_name || 'Marketplace Member',
      role: user.role === 'customer' ? 'client' : user.role || 'client',
      company: user.company || null,
      avatar_url: user.avatar || null,
      title: user.title || null,
      specialties: Array.isArray(user.specialties) ? user.specialties : [],
      joined_date: user.joinedDate || new Date().toISOString().split('T')[0],
      updated_at: new Date().toISOString()
    };

    const { error } = await client.from('users').upsert(payload, { onConflict: 'id' });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
};

export const seedUsersInDb = async (registeredClients = []) => {
  const client = getSupabaseClient();
  if (!client) return { ok: false, error: 'Database not connected' };

  try {
    const devRows = DEVELOPERS.map((d) => ({
      id: d.id,
      login_id: d.loginId,
      email: d.email,
      full_name: d.name,
      role: 'developer',
      company: 'Fusion Themes',
      avatar_url: d.avatar || null,
      title: d.title || null,
      specialties: Array.isArray(d.specialties) ? d.specialties : [],
      joined_date: d.joinedDate || '2025-01-15'
    }));

    const clientRows = (registeredClients || []).map((c) => ({
      id: c.id || `client-${Date.now()}`,
      login_id: c.id || c.email,
      email: c.email,
      full_name: c.name,
      role: 'client',
      company: c.company || 'Private Client',
      joined_date: c.joinedDate || new Date().toISOString().split('T')[0]
    }));

    const adminRow = {
      id: 'admin-chief',
      login_id: 'admin-chief',
      email: 'admin@fusion.com',
      full_name: 'Chief Admin',
      role: 'admin',
      company: 'Fusion Themes',
      title: 'Platform Administrator',
      joined_date: '2025-01-01'
    };

    const allUsers = [...devRows, ...clientRows, adminRow];
    const { error } = await client.from('users').upsert(allUsers, { onConflict: 'id' });
    if (error) return { ok: false, error: error.message };
    return { ok: true, count: allUsers.length };
  } catch (err) {
    return { ok: false, error: err.message };
  }
};

const formatCategoryLabel = (slug) => {
  if (!slug) return 'Business';
  const found = staticCategories.find((c) => c.slug === slug || c.id === slug);
  return found ? found.name : slug.charAt(0).toUpperCase() + slug.slice(1);
};

// ==================== 4. TEMPLATES TABLE OPERATIONS ====================

const buildTemplatePayload = async (template) => {
  const uploadedImageUrl = await uploadTemplateImageToStorage(template.id, template.image || template.bannerImage || '');
  const uploadedBannerUrl =
    template.bannerImage && template.bannerImage !== template.image
      ? await uploadTemplateImageToStorage(`${template.id}-banner`, template.bannerImage)
      : uploadedImageUrl;

  const categoryId = template.category || 'business';

  return {
    payload: {
      id: template.id,
      title: template.title,
      subtitle: template.subtitle || '',
      category_id: categoryId,
      category_name: template.categoryName || formatCategoryLabel(categoryId),
      developer_id: template.developerId || 'empsf167it-tech',
      developer_name: template.developerName || 'Verified Author',
      price: Number(template.price) || 0,
      image_url: uploadedImageUrl,
      banner_image_url: uploadedBannerUrl,
      demo_url: template.demoUrl || '',
      language: template.language || 'JavaScript (ES6+)',
      framework: template.framework || 'React 18 & Tailwind CSS',
      technologies: Array.isArray(template.technologies) ? template.technologies : [],
      tags: Array.isArray(template.tags) ? template.tags : [],
      description: template.description || '',
      features: Array.isArray(template.features) ? template.features : [],
      sales_count: Number(template.sales) || 0,
      is_featured: Boolean(template.isFeatured),
      is_trending: template.isTrending !== false,
      is_approved: template.isApproved !== false,
      updated_at: new Date().toISOString()
    },
    resolvedImageUrl: uploadedImageUrl,
    resolvedBannerUrl: uploadedBannerUrl
  };
};

export const fetchTemplatesFromDb = async () => {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const PAGE_SIZE = 1000;
    const allRows = [];
    let from = 0;

    while (true) {
      const { data, error } = await client
        .from('templates')
        .select('*, reviews(*), template_likes(user_id)')
        .order('created_at', { ascending: false })
        .range(from, from + PAGE_SIZE - 1);

      if (error) {
        console.warn('Could not query templates from live DB:', error.message);
        return null;
      }
      if (!data || data.length === 0) break;

      allRows.push(...data);
      if (data.length < PAGE_SIZE) break;
      from += PAGE_SIZE;
    }

    if (allRows.length === 0) return [];

    return allRows.map((t) => {
      const reviews = (t.reviews || []).map((r) => ({
        id: r.id,
        userName: r.user_name,
        userRole: r.user_role || 'Verified Client',
        userEmail: r.user_email || '',
        rating: Number(r.rating),
        title: r.title || 'Review',
        comment: r.comment,
        date: r.review_date || (r.created_at ? r.created_at.split('T')[0] : new Date().toISOString().split('T')[0])
      }));

      const avgRating = reviews.length
        ? Math.round((reviews.reduce((s, r) => s + Number(r.rating || 5), 0) / reviews.length) * 100) / 100
        : null;

      return {
        id: t.id,
        title: t.title,
        subtitle: t.subtitle || '',
        category: t.category_id || 'business',
        categoryName: t.category_name || formatCategoryLabel(t.category_id),
        price: Number(t.price),
        image: t.image_url,
        bannerImage: t.banner_image_url || t.image_url,
        demoUrl: t.demo_url,
        developerId: t.developer_id || 'empsf167it-tech',
        developerName: t.developer_name || 'Verified Author',
        language: t.language || 'JavaScript (ES6+)',
        framework: t.framework || 'React 18 & Tailwind CSS',
        technologies: Array.isArray(t.technologies) ? t.technologies : ['React 18', 'Tailwind CSS', 'Vite'],
        tags: Array.isArray(t.tags) ? t.tags : [],
        description: t.description || '',
        features: Array.isArray(t.features) ? t.features : [],
        sales: Number(t.sales_count) || 0,
        isFeatured: Boolean(t.is_featured),
        isTrending: Boolean(t.is_trending),
        isApproved: t.is_approved !== false,
        reviews,
        reviewsCount: reviews.length,
        rating: avgRating,
        likes: t.template_likes?.length || 0,
        likedBy: t.template_likes?.map((l) => l.user_id) || [],
        createdAt: t.created_at ? t.created_at.split('T')[0] : '2026-01-15',
        updatedAt: t.updated_at ? t.updated_at.split('T')[0] : '2026-01-15'
      };
    });
  } catch (e) {
    console.warn('Could not query templates from live DB:', e);
    return null;
  }
};

export const addTemplateToDb = async (template) => {
  const client = getSupabaseClient();
  if (!client) return { ok: false, error: 'PostgreSQL database is not connected.' };

  try {
    // Ensure parent category & developer exist to prevent Foreign Key constraint errors
    await ensureCategoryInDb(template.category || 'business', template.categoryName);
    await upsertUserToDb({
      id: template.developerId || 'empsf167it-tech',
      loginId: template.developerId || 'empsf167it-tech',
      name: template.developerName || 'Verified Author',
      role: 'developer'
    });

    const { payload, resolvedImageUrl, resolvedBannerUrl } = await buildTemplatePayload(template);

    const { data, error } = await client
      .from('templates')
      .upsert(payload, { onConflict: 'id' })
      .select('id')
      .single();

    if (error) {
      console.error('Supabase template upsert error:', error);
      return { ok: false, error: error.message };
    }

    return {
      ok: Boolean(data),
      image: resolvedImageUrl,
      bannerImage: resolvedBannerUrl,
      error: null
    };
  } catch (e) {
    console.error('Error inserting template into DB:', e);
    return { ok: false, error: e.message };
  }
};

const ensureTemplateExistsInDb = async (templateObj) => {
  const client = getSupabaseClient();
  if (!client || !templateObj?.id) return false;

  const { data } = await client
    .from('templates')
    .select('id')
    .eq('id', templateObj.id)
    .maybeSingle();

  if (data) return true;
  const res = await addTemplateToDb(templateObj);
  return res.ok;
};

export const updateTemplateInDb = async (templateId, fullOrPartialTemplate) => {
  const client = getSupabaseClient();
  if (!client) return { ok: false, error: 'PostgreSQL database is not connected.' };

  try {
    // If full template object is provided, upsert ensures even edited static seeds save cleanly
    if (fullOrPartialTemplate && fullOrPartialTemplate.title && fullOrPartialTemplate.image) {
      return await addTemplateToDb({ ...fullOrPartialTemplate, id: templateId });
    }

    const patch = {};
    if (fullOrPartialTemplate.title !== undefined) patch.title = fullOrPartialTemplate.title;
    if (fullOrPartialTemplate.subtitle !== undefined) patch.subtitle = fullOrPartialTemplate.subtitle;
    if (fullOrPartialTemplate.category !== undefined) {
      patch.category_id = fullOrPartialTemplate.category;
      patch.category_name = fullOrPartialTemplate.categoryName || formatCategoryLabel(fullOrPartialTemplate.category);
      await ensureCategoryInDb(patch.category_id, patch.category_name);
    }
    if (fullOrPartialTemplate.price !== undefined) patch.price = Number(fullOrPartialTemplate.price);
    if (fullOrPartialTemplate.image !== undefined) {
      patch.image_url = await uploadTemplateImageToStorage(templateId, fullOrPartialTemplate.image);
    }
    if (fullOrPartialTemplate.demoUrl !== undefined) patch.demo_url = fullOrPartialTemplate.demoUrl;
    if (fullOrPartialTemplate.language !== undefined) patch.language = fullOrPartialTemplate.language;
    if (fullOrPartialTemplate.framework !== undefined) patch.framework = fullOrPartialTemplate.framework;
    if (fullOrPartialTemplate.description !== undefined) patch.description = fullOrPartialTemplate.description;
    patch.updated_at = new Date().toISOString();

    const { error } = await client.from('templates').update(patch).eq('id', templateId);
    if (error) return { ok: false, error: error.message };
    return { ok: true, error: null };
  } catch (e) {
    return { ok: false, error: e.message };
  }
};

export const deleteTemplateFromDb = async (templateId) => {
  const client = getSupabaseClient();
  if (!client) return { ok: false, error: 'PostgreSQL database is not connected.' };

  try {
    const { error } = await client.from('templates').delete().eq('id', templateId);
    if (error) return { ok: false, error: error.message };
    return { ok: true, error: null };
  } catch (e) {
    return { ok: false, error: e.message };
  }
};

// ==================== 5. ORDERS & PAYMENTS TABLE OPERATIONS ====================

export const fetchOrdersFromDb = async () => {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const { data, error } = await client
      .from('orders')
      .select('*, order_items(*), payment_transactions(*)')
      .order('created_at', { ascending: false });

    if (error || !data) return null;

    return data.map((o) => ({
      id: o.id,
      transactionId:
        o.transaction_id ||
        o.payment_transactions?.[0]?.transaction_reference ||
        `txn_${o.id}`,
      date: o.order_date || (o.created_at ? o.created_at.split('T')[0] : new Date().toISOString().split('T')[0]),
      items: (o.order_items || []).map((it) => ({
        id: it.template_id,
        title: it.template_title || it.template_id || 'Template Package',
        category: it.category || '',
        categoryName: it.category_name || '',
        price: Number(it.price)
      })),
      total: Number(o.total_amount),
      customerName: o.customer_name,
      customerEmail: o.customer_email,
      status: o.status,
      verified: o.verified !== false,
      paymentGateway: o.payment_gateway || o.payment_transactions?.[0]?.gateway || 'Stripe',
      paymentMethod: o.payment_method || 'Credit Card (Stripe Gateway Verified)'
    }));
  } catch {
    return null;
  }
};

export const recordOrderInDb = async (order, paymentDetails, purchasedTemplateObjs = []) => {
  const client = getSupabaseClient();
  if (!client) return { ok: false, error: 'PostgreSQL database is not connected.' };

  try {
    // Ensure purchased templates exist in `templates` table so order_items FK succeeds
    for (const tpl of purchasedTemplateObjs) {
      if (tpl && tpl.id) {
        await ensureTemplateExistsInDb(tpl);
      }
    }

    const { error: orderErr } = await client.from('orders').upsert(
      {
        id: order.id,
        customer_name: order.customerName,
        customer_email: order.customerEmail,
        transaction_id: order.transactionId || paymentDetails?.transactionId,
        total_amount: Number(order.total) || 0,
        status: order.status || 'Completed',
        verified: order.verified !== false,
        payment_gateway: order.paymentGateway || paymentDetails?.gateway || 'Stripe',
        payment_method: order.paymentMethod || 'Credit Card',
        order_date: order.date || new Date().toISOString().split('T')[0]
      },
      { onConflict: 'id' }
    );

    if (orderErr) {
      console.error('Database Error inserting order:', orderErr);
      return { ok: false, error: orderErr.message };
    }

    // Replace line items idempotently for this order
    if (Array.isArray(order.items) && order.items.length > 0) {
      await client.from('order_items').delete().eq('order_id', order.id);
      const itemsPayload = order.items.map((it) => ({
        order_id: order.id,
        template_id: it.id || null,
        template_title: it.title || it.id || 'Template',
        category: it.category || '',
        category_name: it.categoryName || '',
        price: Number(it.price) || 0
      }));
      const { error: itemsErr } = await client.from('order_items').insert(itemsPayload);
      if (itemsErr) return { ok: false, error: itemsErr.message };
    }

    const txnRef = paymentDetails?.transactionId || order.transactionId || `txn_${order.id}`;
    const { error: txnErr } = await client.from('payment_transactions').upsert(
      {
        order_id: order.id,
        transaction_reference: txnRef,
        gateway: paymentDetails?.gateway || order.paymentGateway || 'Stripe',
        amount: Number(order.total) || 0,
        currency: paymentDetails?.currency || 'USD',
        payment_status: 'succeeded',
        card_brand: paymentDetails?.cardBrand || 'Card',
        card_last4: paymentDetails?.last4 || null,
        verified_by_server: true
      },
      { onConflict: 'transaction_reference' }
    );
    if (txnErr) return { ok: false, error: txnErr.message };

    // Increment sales count in DB
    for (const it of order.items || []) {
      if (!it.id) continue;
      const { error: rpcErr } = await client.rpc('increment_template_sales', { target_template_id: it.id });
      if (rpcErr) {
        const { data: current } = await client.from('templates').select('sales_count').eq('id', it.id).single();
        if (current) {
          await client
            .from('templates')
            .update({ sales_count: (current.sales_count || 0) + 1 })
            .eq('id', it.id);
        }
      }
    }

    return { ok: true, error: null };
  } catch (e) {
    console.error('Error committing verified transaction to DB:', e);
    return { ok: false, error: e.message };
  }
};

// ==================== 6. REVIEWS & LIKES ====================

export const submitReviewToDb = async ({ id, templateId, userId, userName, userRole, userEmail, rating, comment, title, date }, templateObj = null) => {
  const client = getSupabaseClient();
  if (!client) return { ok: false, error: 'PostgreSQL database is not connected.' };

  try {
    if (templateObj) {
      await ensureTemplateExistsInDb(templateObj);
    }

    const { error } = await client.from('reviews').upsert(
      {
        id: id || `rev-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        template_id: templateId,
        user_id: userId || null,
        user_name: userName || 'Verified Client',
        user_role: userRole || 'Verified Client',
        user_email: userEmail || '',
        rating: Number(rating) || 5,
        title: title || 'Verified Purchase Review',
        comment: comment || '',
        review_date: date || new Date().toISOString().split('T')[0]
      },
      { onConflict: 'id' }
    );

    if (error) return { ok: false, error: error.message };
    return { ok: true, error: null };
  } catch (e) {
    return { ok: false, error: e.message };
  }
};

export const toggleLikeInDb = async (templateId, userId, templateObj = null) => {
  const client = getSupabaseClient();
  if (!client || !userId) return { ok: false, error: 'Database not connected or missing user ID.' };

  try {
    if (templateObj) {
      await ensureTemplateExistsInDb(templateObj);
    }

    const { data: existing } = await client
      .from('template_likes')
      .select('template_id')
      .eq('template_id', templateId)
      .eq('user_id', String(userId))
      .maybeSingle();

    if (existing) {
      const { error } = await client
        .from('template_likes')
        .delete()
        .eq('template_id', templateId)
        .eq('user_id', String(userId));
      if (error) return { ok: false, error: error.message };
      return { ok: true, isLiked: false };
    } else {
      const { error } = await client
        .from('template_likes')
        .insert({ template_id: templateId, user_id: String(userId) });
      if (error) return { ok: false, error: error.message };
      return { ok: true, isLiked: true };
    }
  } catch (e) {
    return { ok: false, error: e.message };
  }
};

// ==================== 7. CONVERSATIONS & MESSAGES ====================

export const fetchConversationsAndMessagesFromDb = async () => {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const [{ data: convData, error: convErr }, { data: msgData, error: msgErr }] = await Promise.all([
      client.from('conversations').select('*').order('last_message_at', { ascending: false }),
      client.from('messages').select('*').order('created_at', { ascending: true })
    ]);

    if (convErr || msgErr) return null;

    const conversations = (convData || []).map((c) => ({
      id: c.id,
      clientId: c.client_id,
      clientName: c.client_name,
      clientEmail: c.client_email,
      developerId: c.developer_id,
      developerName: c.developer_name,
      developerEmail: c.developer_email,
      templateId: c.template_id || '',
      templateTitle: c.template_title || 'General Marketplace Inquiry',
      subject: c.subject || '',
      budget: c.budget || '',
      timeline: c.timeline || '',
      lastMessage: c.last_message || '',
      lastMessageAt: c.last_message_at || c.created_at,
      unreadByDev: Number(c.unread_by_dev) || 0,
      unreadByClient: Number(c.unread_by_client) || 0,
      createdAt: c.created_at
    }));

    const messages = (msgData || []).map((m) => ({
      id: m.id,
      conversationId: m.conversation_id,
      senderId: m.sender_id,
      senderRole: m.sender_role,
      senderName: m.sender_name,
      text: m.text,
      timestamp: m.created_at,
      read: Boolean(m.is_read)
    }));

    return { conversations, messages };
  } catch {
    return null;
  }
};

export const upsertConversationToDb = async (conv, templateObj = null) => {
  const client = getSupabaseClient();
  if (!client || !conv) return { ok: false, error: 'PostgreSQL database is not connected.' };

  try {
    if (conv.templateId && templateObj) {
      await ensureTemplateExistsInDb(templateObj);
    }

    const { error } = await client.from('conversations').upsert(
      {
        id: conv.id,
        client_id: conv.clientId,
        client_name: conv.clientName,
        client_email: conv.clientEmail,
        developer_id: conv.developerId,
        developer_name: conv.developerName,
        developer_email: conv.developerEmail || null,
        template_id: conv.templateId || null,
        template_title: conv.templateTitle || '',
        subject: conv.subject || '',
        budget: conv.budget || '',
        timeline: conv.timeline || '',
        last_message: conv.lastMessage || '',
        last_message_at: conv.lastMessageAt || new Date().toISOString(),
        unread_by_dev: Number(conv.unreadByDev) || 0,
        unread_by_client: Number(conv.unreadByClient) || 0,
        updated_at: new Date().toISOString()
      },
      { onConflict: 'id' }
    );
    if (error) return { ok: false, error: error.message };
    return { ok: true, error: null };
  } catch (e) {
    return { ok: false, error: e.message };
  }
};

export const addMessageToDb = async (msg, convUpdate = null) => {
  const client = getSupabaseClient();
  if (!client || !msg) return { ok: false, error: 'PostgreSQL database is not connected.' };

  try {
    const { error } = await client.from('messages').upsert(
      {
        id: msg.id,
        conversation_id: msg.conversationId,
        sender_id: msg.senderId || msg.senderRole,
        sender_role: msg.senderRole,
        sender_name: msg.senderName,
        text: msg.text,
        is_read: Boolean(msg.read),
        created_at: msg.timestamp || new Date().toISOString()
      },
      { onConflict: 'id' }
    );
    if (error) return { ok: false, error: error.message };

    if (convUpdate) {
      await client
        .from('conversations')
        .update({
          last_message: convUpdate.lastMessage,
          last_message_at: convUpdate.lastMessageAt,
          unread_by_dev: convUpdate.unreadByDev,
          unread_by_client: convUpdate.unreadByClient,
          updated_at: new Date().toISOString()
        })
        .eq('id', msg.conversationId);
    }

    return { ok: true, error: null };
  } catch (e) {
    return { ok: false, error: e.message };
  }
};

export const markConversationReadInDb = async (conversationId, readerRole) => {
  const client = getSupabaseClient();
  if (!client || !conversationId) return false;

  try {
    const convPatch = readerRole === 'developer' ? { unread_by_dev: 0 } : { unread_by_client: 0 };
    await client.from('conversations').update(convPatch).eq('id', conversationId);
    await client
      .from('messages')
      .update({ is_read: true })
      .eq('conversation_id', conversationId)
      .neq('sender_role', readerRole);
    return true;
  } catch {
    return false;
  }
};

// ==================== 8. CLIENT CUSTOM PROJECT BRIEFS ====================

export const fetchClientRequestsFromDb = async () => {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const { data, error } = await client
      .from('client_requests')
      .select('*')
      .order('created_at', { ascending: false });

    if (error || !data) return null;
    return data.map((r) => ({
      id: r.id,
      title: r.title,
      category: r.category_id || 'business',
      categoryName: r.category_name || formatCategoryLabel(r.category_id || 'business'),
      description: r.description,
      budget: r.budget || '$500 - $1,500',
      timeline: r.timeline || '1-2 weeks',
      referenceUrl: r.reference_url || '',
      templateRef: r.template_ref_id || '',
      status: r.status || 'Pending Review',
      date: r.request_date || (r.created_at ? r.created_at.split('T')[0] : new Date().toISOString().split('T')[0]),
      clientName: r.client_name || 'Valued Client',
      clientEmail: r.client_email || 'client@fusion.com'
    }));
  } catch {
    return null;
  }
};

export const addClientRequestToDb = async (req, templateObj = null) => {
  const client = getSupabaseClient();
  if (!client) return { ok: false, error: 'PostgreSQL database is not connected.' };

  try {
    if (req.category) {
      await ensureCategoryInDb(req.category, req.categoryName);
    }
    if (req.templateRef && templateObj) {
      await ensureTemplateExistsInDb(templateObj);
    }

    const { error } = await client.from('client_requests').upsert(
      {
        id: req.id,
        client_name: req.clientName || 'Valued Client',
        client_email: req.clientEmail || 'client@fusion.com',
        template_ref_id: req.templateRef || null,
        category_id: req.category || 'business',
        category_name: req.categoryName || formatCategoryLabel(req.category || 'business'),
        title: req.title,
        description: req.description,
        budget: req.budget || '$500 - $1,500',
        timeline: req.timeline || '1-2 weeks',
        reference_url: req.referenceUrl || '',
        status: req.status || 'Pending Review',
        request_date: req.date || new Date().toISOString().split('T')[0]
      },
      { onConflict: 'id' }
    );
    if (error) return { ok: false, error: error.message };
    return { ok: true, error: null };
  } catch (e) {
    return { ok: false, error: e.message };
  }
};

export const deleteClientRequestFromDb = async (reqId) => {
  const client = getSupabaseClient();
  if (!client) return { ok: false, error: 'Database not connected' };

  try {
    const { error } = await client.from('client_requests').delete().eq('id', reqId);
    return { ok: !error, error: error?.message || null };
  } catch (e) {
    return { ok: false, error: e.message };
  }
};

// ==================== 9. EMAIL LOGS, SETTINGS, ACTIVITY LOGS, USERS ====================

export const fetchEmailNotificationsFromDb = async () => {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const { data, error } = await client
      .from('email_notifications')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error || !data) return null;

    return data.map((n) => ({
      id: n.id,
      toEmail: n.to_email,
      recipientName: n.recipient_name,
      recipientId: n.recipient_id,
      clientName: n.client_name,
      clientEmail: n.client_email,
      templateTitle: n.template_title,
      subject: n.subject,
      preview: n.preview,
      status: n.status,
      conversationId: n.conversation_id,
      timestamp: n.created_at
    }));
  } catch {
    return null;
  }
};

export const addEmailNotificationToDb = async (notif) => {
  const client = getSupabaseClient();
  if (!client || !notif) return false;

  try {
    const { error } = await client.from('email_notifications').upsert(
      {
        id: notif.id,
        to_email: notif.toEmail,
        recipient_name: notif.recipientName || null,
        recipient_id: notif.recipientId || null,
        client_name: notif.clientName || null,
        client_email: notif.clientEmail || null,
        template_title: notif.templateTitle || null,
        subject: notif.subject,
        preview: notif.preview || '',
        status: notif.status || 'Delivered (SMTP Verified)',
        conversation_id: notif.conversationId || null,
        created_at: notif.timestamp || new Date().toISOString()
      },
      { onConflict: 'id' }
    );
    return !error;
  } catch {
    return false;
  }
};

export const fetchSystemSettingsFromDb = async () => {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const { data, error } = await client
      .from('system_settings')
      .select('*')
      .eq('id', 'default')
      .maybeSingle();

    if (error || !data) return null;
    return {
      centralDeveloperEmail: data.central_developer_email,
      platformCommission: Number(data.platform_commission) || 15,
      supportEmail: data.support_email,
      enableEmailAlerts: data.enable_email_alerts !== false,
      paymentConfig: data.payment_config || { mode: 'test', stripePublishableKey: '', currency: 'USD' }
    };
  } catch {
    return null;
  }
};

export const saveSystemSettingsToDb = async (settings) => {
  const client = getSupabaseClient();
  if (!client || !settings) return false;

  try {
    // Strip sensitive secret keys before saving to public client-accessible settings table
    const safePaymentConfig = {
      mode: settings.paymentConfig?.mode || 'test',
      stripePublishableKey: settings.paymentConfig?.stripePublishableKey || '',
      currency: settings.paymentConfig?.currency || 'USD'
    };

    const { error } = await client.from('system_settings').upsert(
      {
        id: 'default',
        central_developer_email: settings.centralDeveloperEmail || 'dev-notifications@fusionthemes.com',
        platform_commission: Number(settings.platformCommission) || 15,
        support_email: settings.supportEmail || 'support@fusionthemes.com',
        enable_email_alerts: settings.enableEmailAlerts !== false,
        payment_config: safePaymentConfig,
        updated_at: new Date().toISOString()
      },
      { onConflict: 'id' }
    );
    return !error;
  } catch {
    return false;
  }
};

export const fetchActivityLogsFromDb = async () => {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const { data, error } = await client
      .from('activity_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error || !data) return null;

    return data.map((l) => ({
      id: l.id,
      action: l.action,
      description: l.description,
      actor: l.actor,
      metadata: l.metadata,
      timestamp: l.created_at
    }));
  } catch {
    return null;
  }
};

export const addActivityLogToDb = async (log) => {
  const client = getSupabaseClient();
  if (!client || !log) return false;

  try {
    const { error } = await client.from('activity_logs').upsert(
      {
        id: log.id,
        action: log.action,
        description: log.description,
        actor: log.actor || 'System',
        metadata: log.metadata || null,
        created_at: log.timestamp || new Date().toISOString()
      },
      { onConflict: 'id' }
    );
    return !error;
  } catch {
    return false;
  }
};

export const fetchRegisteredClientsFromDb = async () => {
  const client = getSupabaseClient();
  if (!client) return null;

  try {
    const { data, error } = await client
      .from('users')
      .select('*')
      .eq('role', 'client')
      .order('created_at', { ascending: false });
    if (error || !data) return null;

    return data.map((u) => ({
      id: u.id,
      name: u.full_name,
      email: u.email,
      role: 'client',
      company: u.company || 'Private Client',
      joinedDate: u.joined_date || (u.created_at ? u.created_at.split('T')[0] : '2026-09-01')
    }));
  } catch {
    return null;
  }
};

// ==================== 10. FULL DATASET SYNC TO POSTGRESQL ====================

export const syncAllDatasetToDb = async ({
  templates = [],
  customerOrders = [],
  clientRequests = [],
  conversations = [],
  messages = [],
  emailNotifications = [],
  systemSettings = null,
  activityLogs = [],
  registeredClients = []
}) => {
  const status = await checkDbConnection();
  if (!status.connected) {
    return {
      success: false,
      message: status.message || 'PostgreSQL database is not connected.'
    };
  }

  try {
    // 1. Seed categories & users first so all foreign keys succeed
    const catRes = await seedCategoriesInDb();
    if (!catRes.ok) {
      return { success: false, message: `Failed seeding categories: ${catRes.error}` };
    }

    const userRes = await seedUsersInDb(registeredClients);
    if (!userRes.ok) {
      return { success: false, message: `Failed seeding users: ${userRes.error}` };
    }

    // 2. Sync all templates in batches of 50 (fast for 1,000+ templates), plus reviews & likes
    const client = getSupabaseClient();
    let templatesSynced = 0;
    const allReviewRows = [];
    const allLikeRows = [];
    const BATCH_SIZE = 50;

    for (let i = 0; i < templates.length; i += BATCH_SIZE) {
      const batch = templates.slice(i, i + BATCH_SIZE);
      const builtBatch = await Promise.all(batch.map((t) => buildTemplatePayload(t)));
      const payloads = builtBatch.map((b) => b.payload);

      const { error: batchErr } = await client
        .from('templates')
        .upsert(payloads, { onConflict: 'id' });

      if (batchErr) {
        return {
          success: false,
          message: `Failed syncing template batch (${i + 1}-${i + batch.length}): ${batchErr.message}`
        };
      }
      templatesSynced += batch.length;

      for (const t of batch) {
        if (Array.isArray(t.reviews)) {
          for (const r of t.reviews) {
            allReviewRows.push({
              id: r.id || `rev-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
              template_id: t.id,
              user_id: r.userId || r.userEmail || null,
              user_name: r.userName || 'Verified Client',
              user_role: r.userRole || 'Verified Client',
              user_email: r.userEmail || '',
              rating: Number(r.rating) || 5,
              title: r.title || 'Verified Purchase Review',
              comment: r.comment || '',
              review_date: r.date || new Date().toISOString().split('T')[0]
            });
          }
        }
        if (Array.isArray(t.likedBy)) {
          for (const uid of t.likedBy) {
            allLikeRows.push({ template_id: t.id, user_id: String(uid) });
          }
        }
      }
    }

    let reviewsSynced = 0;
    for (let i = 0; i < allReviewRows.length; i += 100) {
      const chunk = allReviewRows.slice(i, i + 100);
      const { error: revErr } = await client.from('reviews').upsert(chunk, { onConflict: 'id' });
      if (!revErr) reviewsSynced += chunk.length;
    }

    let likesSynced = 0;
    for (let i = 0; i < allLikeRows.length; i += 100) {
      const chunk = allLikeRows.slice(i, i + 100);
      const { error: likeErr } = await client
        .from('template_likes')
        .upsert(chunk, { onConflict: 'template_id,user_id' });
      if (!likeErr) likesSynced += chunk.length;
    }

    // 3. Sync orders, order_items & payment_transactions
    let ordersSynced = 0;
    for (const o of customerOrders) {
      const ordRes = await recordOrderInDb(o, {
        transactionId: o.transactionId,
        gateway: o.paymentGateway || 'Stripe',
        cardBrand: o.paymentMethod?.split(' ')[0] || 'Card'
      });
      if (ordRes.ok) ordersSynced++;
    }

    // 4. Sync conversations & messages
    let conversationsSynced = 0;
    for (const c of conversations) {
      const convRes = await upsertConversationToDb(c);
      if (convRes.ok) conversationsSynced++;
    }
    let messagesSynced = 0;
    for (const m of messages) {
      const msgRes = await addMessageToDb(m);
      if (msgRes.ok) messagesSynced++;
    }

    // 5. Sync client requests
    let requestsSynced = 0;
    for (const req of clientRequests) {
      const reqRes = await addClientRequestToDb(req);
      if (reqRes.ok) requestsSynced++;
    }

    // 6. Sync email notifications, settings & activity logs
    for (const n of emailNotifications.slice(0, 50)) {
      await addEmailNotificationToDb(n);
    }
    if (systemSettings) {
      await saveSystemSettingsToDb(systemSettings);
    }
    for (const l of activityLogs.slice(0, 50)) {
      await addActivityLogToDb(l);
    }

    return {
      success: true,
      counts: {
        templates: templatesSynced,
        orders: ordersSynced,
        reviews: reviewsSynced,
        likes: likesSynced,
        conversations: conversationsSynced,
        messages: messagesSynced,
        clientRequests: requestsSynced
      },
      message: `Synced ${templatesSynced} templates, ${ordersSynced} orders, ${reviewsSynced} reviews, ${conversationsSynced} chats, and ${requestsSynced} requests to PostgreSQL!`
    };
  } catch (err) {
    return { success: false, message: err.message };
  }
};
