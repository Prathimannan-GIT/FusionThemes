/**
 * Fusion AI Real-Time Marketplace Assistant Engine
 * Grounded strictly in live React context & PostgreSQL state so every answer
 * reflects real-time counts, prices, orders, templates, chats, and DB status,
 * with clickable deep-link references across Client, Developer, and Admin workflows.
 */

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'do', 'does', 'did', 'can', 'could',
  'would', 'should', 'what', 'which', 'who', 'where', 'when', 'how', 'why', 'many',
  'much', 'for', 'of', 'in', 'on', 'at', 'to', 'from', 'with', 'about', 'me', 'my',
  'i', 'we', 'our', 'you', 'your', 'any', 'all', 'give', 'show', 'list', 'find', 'get',
  'tell', 'please', 'kindly', 'there', 'have', 'has', 'had', 'be', 'been', 'it', 'this',
  'that', 'these', 'those', 'and', 'or', 'by', 'as', 'into', 'here', 'now', 'currently'
]);

const tokenize = (text) =>
  String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9$\-_.\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));

const makeTemplateRef = (t, formatPrice) => ({
  type: 'template',
  id: t.id,
  label: t.title,
  subtitle: `${t.categoryName || t.category} • ${formatPrice(t.price)} • ${t.likes || 0} likes • ${t.sales || 0} sales`,
  path: `/template/${t.id}`,
  template: t
});

const makeCategoryRef = (cat) => ({
  type: 'category',
  id: cat.id,
  label: `${cat.name} Category`,
  subtitle: `${cat.count} ${cat.count === 1 ? 'template' : 'templates'} live`,
  path: `/category/${cat.slug}`
});

const makeRouteRef = (label, subtitle, path) => ({
  type: 'route',
  label,
  subtitle,
  path
});

export const getRoleQuickPrompts = (role) => {
  if (role === 'developer') {
    return [
      'How are my templates performing?',
      'Show my unread client messages',
      'Any custom project job briefs?',
      'Is PostgreSQL database connected?',
      'Show Agriculture category templates'
    ];
  }
  if (role === 'admin') {
    return [
      'Give me live platform & revenue summary',
      'Show PostgreSQL status & all 14 table counts',
      'Show recent system activity logs',
      'Show all 13 developers live stats',
      'Show Agriculture category status'
    ];
  }
  return [
    'Show Agriculture templates',
    'Top liked & popular templates',
    'Templates under $25',
    'Check my orders & cart',
    'List all 19 categories'
  ];
};

export const generateRealTimeAiResponse = (question, ctx) => {
  const {
    role = 'client',
    currentUser = null,
    templates = [],
    categories = [],
    developers = [],
    customerOrders = [],
    purchasedTemplates = [],
    clientRequests = [],
    conversations = [],
    messages = [],
    emailNotifications = [],
    systemSettings = {},
    activityLogs = [],
    registeredClients = [],
    dbStatus = {},
    cartItems = [],
    bookmarks = [],
    formatPrice = (p) => `$${p}`,
    getDeveloperStats,
    getAdminStats
  } = ctx;

  const raw = String(question || '').trim();
  const q = raw.toLowerCase();
  const devId = currentUser?.loginId || currentUser?.developerId || currentUser?.id || 'empsf167it-tech';
  const devStats = typeof getDeveloperStats === 'function' ? getDeveloperStats(devId) : null;
  const adminStats = typeof getAdminStats === 'function' ? getAdminStats() : null;
  const dbLabel = dbStatus?.connected
    ? `Live PostgreSQL (${dbStatus.mode || 'Connected'})`
    : dbStatus?.mode || 'Local Cache Mode';

  const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  // 1. Exact Order ID Lookup (e.g. ORD-582910)
  const orderMatch = raw.match(/ORD-\d+/i);
  if (orderMatch) {
    const orderId = orderMatch[0].toUpperCase();
    const order = customerOrders.find((o) => String(o.id).toUpperCase() === orderId);
    if (order) {
      const itemsText = (order.items || []).map((i) => `${i.title || i.id} (${formatPrice(i.price)})`).join(', ');
      return {
        text:
          `Live Order Lookup for **${order.id}**:\n` +
          `• **Status:** ${order.status || 'Completed'} (${order.verified ? 'Verified' : 'Recorded'})\n` +
          `• **Customer:** ${order.customerName} (${order.customerEmail})\n` +
          `• **Total Paid:** ${formatPrice(order.total)} via ${order.paymentMethod || order.paymentGateway || 'Stripe'}\n` +
          `• **Transaction ID:** ${order.transactionId || 'N/A'}\n` +
          `• **Date:** ${order.date}\n` +
          `• **Items:** ${itemsText || 'Template Package'}`,
        references: [
          makeRouteRef('View Orders & Receipts', `Order ${order.id}`, '/dashboard?tab=orders'),
          ...(order.items || [])
            .map((it) => templates.find((t) => t.id === it.id))
            .filter(Boolean)
            .slice(0, 3)
            .map((t) => makeTemplateRef(t, formatPrice))
        ],
        meta: `${dbLabel} • ${nowTime}`
      };
    }
    return {
      text: `I checked the live orders table (${customerOrders.length} total orders), and no order matched **${orderId}**.`,
      references: [makeRouteRef('Open Orders History', `${customerOrders.length} orders recorded`, '/dashboard?tab=orders')],
      meta: `${dbLabel} • ${nowTime}`
    };
  }

  // 2. Greeting
  if (/^(hi|hello|hey|good morning|good afternoon|good evening|hola|namaste)\b/i.test(q) && q.split(/\s+/).length <= 4) {
    const roleGreeting =
      role === 'admin'
        ? `You are viewing as **Admin**. Live platform totals: **${templates.length} templates**, **${customerOrders.length} orders**, **${formatPrice(adminStats?.grossRevenue || 0)} gross revenue**, and DB status is **${dbLabel}**.`
        : role === 'developer'
        ? `You are viewing as **Developer (${currentUser?.name || devId})**. You currently have **${devStats?.totalTemplates || 0} templates**, **${devStats?.totalSales || 0} sales**, **${devStats?.totalLikes || 0} likes**, and **${devStats?.unreadMessagesCount || 0} unread client messages**.`
        : `You are viewing as **Client**. We currently have **${templates.length} templates** across **${categories.length} categories** (including **Agriculture**), and **${cartItems.length} item(s)** in your cart.`;

    return {
      text: `Hello${currentUser?.name ? `, ${currentUser.name}` : ''}! I am your **Fusion AI Live Assistant**, connected to real-time marketplace data.\n\n${roleGreeting}\n\nAsk me anything about templates, categories, pricing, orders, developer earnings, client chats, or database status!`,
      references: [
        makeRouteRef('Explore All Templates', `${templates.length} live items`, '/templates'),
        makeRouteRef('Open Dashboard', 'Role workspace', '/dashboard')
      ],
      meta: `${dbLabel} • ${nowTime}`
    };
  }

  // 3. Database / Supabase / Table Counts / Storage Questions
  if (
    /\b(database|db|supabase|postgres|postgresql|table|tables|storage|sync|connected|connection|rest\/v1|security definer|rls)\b/i.test(
      q
    )
  ) {
    const counts = dbStatus?.tableCounts || {};
    const tableLines = [
      `• **templates:** ${counts.templates ?? templates.length}`,
      `• **categories:** ${counts.categories ?? categories.length}`,
      `• **users:** ${counts.users ?? developers.length + registeredClients.length + 1}`,
      `• **orders:** ${counts.orders ?? customerOrders.length}`,
      `• **reviews:** ${counts.reviews ?? templates.reduce((s, t) => s + (t.reviews?.length || 0), 0)}`,
      `• **template_likes:** ${counts.template_likes ?? templates.reduce((s, t) => s + (t.likes || 0), 0)}`,
      `• **conversations / messages:** ${counts.conversations ?? conversations.length} threads / ${counts.messages ?? messages.length} msgs`,
      `• **client_requests:** ${counts.client_requests ?? clientRequests.length}`,
      `• **email_notifications / activity_logs:** ${counts.email_notifications ?? emailNotifications.length} / ${counts.activity_logs ?? activityLogs.length}`
    ].join('\n');

    return {
      text:
        `**Live Database Status:** ${dbLabel}\n` +
        `• **Details:** ${dbStatus?.message || 'Status checked'}\n` +
        (dbStatus?.endpoint ? `• **Endpoint:** ${dbStatus.endpoint}\n` : '') +
        `• **Credential Source:** ${dbStatus?.source || 'none'}\n\n` +
        `**Current Row Counts (14 Tables):**\n${tableLines}\n\n` +
        `*(Free Supabase limits: 500 MB DB, 1 GB image storage, 5 GB/month egress.)*`,
      references: [
        makeRouteRef('Open PostgreSQL Database Console', 'Test, ping, or sync all 14 tables', '/dashboard?tab=database'),
        makeRouteRef('Help Center', 'Setup guides & FAQs', '/help')
      ],
      meta: `${dbLabel} • ${nowTime}`
    };
  }

  // 4. Admin Live Platform Overview / Revenue / Activity Logs / Settings / Payment Mode
  if (
    /\b(admin|platform|gross revenue|commission|payout|activity log|logs|audit|email log|emails sent|payment mode|stripe mode|gateway)\b/i.test(
      q
    )
  ) {
    const s = adminStats || {};
    const latestLogs = activityLogs
      .slice(0, 4)
      .map((l) => `• **${l.action}** (${l.actor}): ${l.description}`)
      .join('\n');

    return {
      text:
        `**Live Platform Analytics (Real-Time):**\n` +
        `• **Total Templates:** ${s.totalTemplates} across ${categories.length} categories\n` +
        `• **Verified Developers:** ${s.totalDevelopers} | **Registered Clients:** ${s.totalClients}\n` +
        `• **Total Orders:** ${s.totalPurchases} (${s.totalUnitsSold} units sold)\n` +
        `• **Gross Revenue:** ${formatPrice(s.grossRevenue || 0)} | **Platform Split (${systemSettings?.platformCommission || 15}%):** ${formatPrice(s.platformCommissionRevenue || 0)} | **Developer Payouts:** ${formatPrice(s.developerPayouts || 0)}\n` +
        `• **Reviews / Likes / Emails Sent:** ${s.totalReviews} reviews • ${s.totalLikes} likes • ${s.totalEmailsSent} emails\n` +
        `• **Payment Gateway Mode:** ${systemSettings?.paymentConfig?.mode === 'live' ? 'Live Production' : 'Sandbox Test Mode'}\n\n` +
        `**Latest Activity Logs:**\n${latestLogs || '• No recent activity recorded yet.'}`,
      references: [
        makeRouteRef('Admin Activity Logs', `${activityLogs.length} entries`, '/dashboard?tab=overview'),
        makeRouteRef('Transactions Ledger', `${customerOrders.length} orders`, '/dashboard?tab=transactions'),
        makeRouteRef('Payment & Email Config', 'Gateway settings', '/dashboard?tab=email-config'),
        makeRouteRef('Database Console', dbLabel, '/dashboard?tab=database')
      ],
      meta: `${dbLabel} • ${nowTime}`
    };
  }

  // 5. Developer Performance / Earnings / My Templates / Upload Help
  if (
    (role === 'developer' && /\b(my|performance|earning|revenue|sales|like|rating|template|stat|overview|portfolio)\b/i.test(q)) ||
    /\b(my templates|my sales|my earnings|author stats|developer stats|how to upload|upload template)\b/i.test(q)
  ) {
    if (/\b(how to upload|upload template|publish template)\b/i.test(q)) {
      return {
        text:
          `To publish a new template as a **Developer**:\n` +
          `1. Go to **Dashboard -> Upload New Template**.\n` +
          `2. Enter the **Template Name**, choose one of the **${categories.length} categories** (including **Agriculture**), set the **Price ($5–$199)**, **Language**, **Framework**, **Technologies**, and **Live Demo URL**.\n` +
          `3. Upload a preview screenshot (automatically compressed to WebP) or paste an Image Link.\n` +
          `4. Click **Publish Template Dynamically**.\n\n` +
          `**Current Storage Status:** ${dbLabel}`,
        references: [
          makeRouteRef('Open Upload New Template Form', 'Publish directly to catalog', '/dashboard?tab=upload'),
          makeRouteRef('My Uploaded Templates', `${devStats?.totalTemplates || 0} live items`, '/dashboard?tab=overview')
        ],
        meta: `${dbLabel} • ${nowTime}`
      };
    }

    const ds = devStats || { totalTemplates: 0, totalSales: 0, netEarnings: 0, avgRating: 'No ratings yet', totalLikes: 0, devTemplates: [], unreadMessagesCount: 0 };
    const topDevTemplates = ds.devTemplates.slice(0, 3);
    return {
      text:
        `**Real-Time Developer Report for ${currentUser?.name || devId}:**\n` +
        `• **Authored Templates:** ${ds.totalTemplates}\n` +
        `• **Verified Sales:** ${ds.totalSales} units\n` +
        `• **Author Net Earnings (85%):** ${formatPrice(ds.netEarnings)}\n` +
        `• **Average Rating:** ${ds.avgRating} (${ds.allReviews?.length || 0} reviews)\n` +
        `• **Total Likes:** ${ds.totalLikes} | **Unread Client Messages:** ${ds.unreadMessagesCount}`,
      references: [
        makeRouteRef('My Uploaded Templates', `${ds.totalTemplates} items`, '/dashboard?tab=overview'),
        makeRouteRef('Client Chat & Messages', `${ds.unreadMessagesCount} unread`, '/dashboard?tab=chat'),
        ...topDevTemplates.map((t) => makeTemplateRef(t, formatPrice))
      ],
      meta: `${dbLabel} • ${nowTime}`
    };
  }

  // 6. Client Custom Job Briefs / Requests
  if (/\b(job brief|project brief|custom request|custom project|custom website|client request)\b/i.test(q)) {
    if (clientRequests.length === 0) {
      return {
        text: `There are currently **0 open custom project briefs** in the live database. Clients can post one anytime from **Dashboard -> Request Custom Website**.`,
        references: [
          makeRouteRef(
            role === 'developer' ? 'View Job Briefs Tab' : 'Request Custom Website',
            'Real-time project board',
            role === 'developer' ? '/dashboard?tab=jobs' : '/dashboard?tab=request-website'
          )
        ],
        meta: `${dbLabel} • ${nowTime}`
      };
    }
    const briefLines = clientRequests
      .slice(0, 4)
      .map((r) => `• **${r.title}** (${r.categoryName}) — Budget: ${r.budget}, Timeline: ${r.timeline}, Status: ${r.status}`)
      .join('\n');
    return {
      text: `There are currently **${clientRequests.length} live custom project brief(s)**:\n${briefLines}`,
      references: [
        makeRouteRef(
          role === 'developer' ? 'Open Client Job Briefs' : 'Post or View Project Briefs',
          `${clientRequests.length} active briefs`,
          role === 'developer' ? '/dashboard?tab=jobs' : '/dashboard?tab=request-website'
        )
      ],
      meta: `${dbLabel} • ${nowTime}`
    };
  }

  // 7. Chats & Messages (Client or Developer)
  if (/\b(chat|chats|message|messages|unread|inbox|conversation)\b/i.test(q)) {
    const userKey = currentUser?.id || currentUser?.email;
    const relevantConvs = currentUser
      ? conversations.filter((c) => {
          if (role === 'developer') return c.developerId?.toLowerCase() === devId?.toLowerCase();
          if (role === 'client') return c.clientId === userKey || c.clientEmail === currentUser?.email;
          return true;
        })
      : conversations;
    const unreadCount = relevantConvs.reduce(
      (sum, c) => sum + (role === 'developer' ? c.unreadByDev || 0 : c.unreadByClient || 0),
      0
    );
    const previewList = relevantConvs
      .slice(0, 3)
      .map((c) => `• **${c.templateTitle}** (${c.clientName} ↔ ${c.developerName}): "${c.lastMessage}"`)
      .join('\n');

    return {
      text:
        `**Live Conversations Summary:**\n` +
        `• **Active Threads:** ${relevantConvs.length} (Total platform messages: ${messages.length})\n` +
        `• **Unread Messages:** ${unreadCount}\n` +
        (previewList ? `\n**Recent Threads:**\n${previewList}` : '\nNo messages in this account yet.'),
      references: [makeRouteRef('Open Direct Chat Inbox', `${relevantConvs.length} threads`, '/dashboard?tab=chat')],
      meta: `${dbLabel} • ${nowTime}`
    };
  }

  // 8. Client Orders, Purchases, Downloads, Cart, Bookmarks
  if (/\b(order|orders|purchase|purchased|download|zip|receipt|invoice|cart|bookmark|saved)\b/i.test(q)) {
    const cartTotal = cartItems.reduce((sum, i) => sum + Number(i.price || 0), 0);
    const unlockedTemplates = templates.filter((t) => purchasedTemplates.includes(t.id));
    const latestOrdersText = customerOrders
      .slice(0, 3)
      .map((o) => `• **${o.id}** — ${formatPrice(o.total)} (${o.date}) • ${o.items?.map((i) => i.title).join(', ') || 'Package'}`)
      .join('\n');

    return {
      text:
        `**Live Orders, Downloads & Cart:**\n` +
        `• **Verified Orders:** ${customerOrders.length} (${unlockedTemplates.length} unlocked source code download(s))\n` +
        `• **Shopping Cart:** ${cartItems.length} item(s) (${formatPrice(cartTotal)})\n` +
        `• **Saved Bookmarks:** ${bookmarks.length} template(s)\n` +
        (latestOrdersText ? `\n**Recent Orders:**\n${latestOrdersText}` : '\nNo verified purchases completed yet.'),
      references: [
        makeRouteRef('My Downloads & Source Code', `${unlockedTemplates.length} unlocked`, '/dashboard?tab=overview'),
        makeRouteRef('Orders & Receipts', `${customerOrders.length} orders`, '/dashboard?tab=orders'),
        ...unlockedTemplates.slice(0, 2).map((t) => makeTemplateRef(t, formatPrice))
      ],
      meta: `${dbLabel} • ${nowTime}`
    };
  }

  // 9. Specific Developer Lookup by Name or ID (e.g. "Prathimannan", "Meiarasan", "all developers")
  if (/\b(all developers|13 developers|developers list|developer list)\b/i.test(q)) {
    const summary = developers
      .map((d) => {
        const count = templates.filter((t) => t.developerId === d.id).length;
        return `• **${d.name}** (\`${d.loginId}\`) — ${count} templates`;
      })
      .join('\n');
    return {
      text: `**${developers.length} Verified Marketplace Developers (Live Counts):**\n${summary}`,
      references: [makeRouteRef('View Developers Directory', `${developers.length} authors`, '/dashboard?tab=developers')],
      meta: `${dbLabel} • ${nowTime}`
    };
  }

  const matchedDev = developers.find(
    (d) => q.includes(d.loginId.toLowerCase()) || q.includes(d.name.toLowerCase())
  );
  if (matchedDev) {
    const authored = templates.filter((t) => t.developerId?.toLowerCase() === matchedDev.id.toLowerCase());
    const sales = authored.reduce((s, t) => s + (t.sales || 0), 0);
    const likes = authored.reduce((s, t) => s + (t.likes || 0), 0);
    return {
      text:
        `**Developer Profile: ${matchedDev.name}** (\`${matchedDev.loginId}\`)\n` +
        `• **Role/Title:** ${matchedDev.title}\n` +
        `• **Specialties:** ${(matchedDev.specialties || []).join(', ')}\n` +
        `• **Live Templates:** ${authored.length} | **Sales:** ${sales} | **Likes:** ${likes}`,
      references: authored.slice(0, 4).map((t) => makeTemplateRef(t, formatPrice)),
      meta: `${dbLabel} • ${nowTime}`
    };
  }

  // 10. Specific Category Query or List All Categories (including Agriculture!)
  if (/\b(all categories|list categories|list all|how many categories|categories)\b/i.test(q) && !/\bunder\b|\bcheapest\b|\btop\b/.test(q)) {
    const catSummary = categories.map((c) => `• **${c.name}**: ${c.count} template(s)`).join('\n');
    return {
      text: `Fusion Themes currently has **${categories.length} live categories** (including **Agriculture**):\n${catSummary}`,
      references: [
        ...categories.filter((c) => c.slug === 'agriculture').map(makeCategoryRef),
        ...categories.slice(0, 4).map(makeCategoryRef),
        makeRouteRef('Browse All Templates', `${templates.length} total templates`, '/templates')
      ],
      meta: `${dbLabel} • ${nowTime}`
    };
  }

  // Check if user is asking about a specific category (e.g. Agriculture / farming / crop / agritech)
  const categoryAliases = {
    agriculture: ['agriculture', 'agri', 'agritech', 'farm', 'farming', 'crop', 'organic farm', 'harvest'],
    ecommerce: ['ecommerce', 'e-commerce', 'shop', 'store'],
    'ai-tools': ['ai', 'machine learning', 'ml', 'llm', 'copilot'],
    'crypto-web3': ['crypto', 'web3', 'nft', 'defi', 'blockchain'],
    'real-estate': ['real estate', 'property', 'realtor'],
    'restaurant-food': ['restaurant', 'food', 'cafe', 'dining'],
    'fitness-gym': ['fitness', 'gym', 'workout', 'yoga'],
    'landing-page': ['landing page', 'landing'],
    medical: ['medical', 'health', 'hospital', 'clinic', 'doctor'],
    saas: ['saas', 'software']
  };

  const matchedCategory = categories.find((c) => {
    if (q.includes(c.name.toLowerCase()) || q.includes(c.slug.toLowerCase())) return true;
    const aliases = categoryAliases[c.slug] || [];
    return aliases.some((a) => new RegExp(`\\b${a}\\b`, 'i').test(q));
  });

  if (matchedCategory && !/\bunder\b|\bcheapest\b|\bbelow\b/.test(q)) {
    const catTemplates = templates.filter(
      (t) => t.category === matchedCategory.slug || t.category === matchedCategory.id
    );
    if (catTemplates.length === 0) {
      return {
        text:
          `The **${matchedCategory.name}** category is live in our catalog (**0 templates uploaded yet**).\n` +
          `• **Description:** ${matchedCategory.description}\n` +
          `• Developers can upload **${matchedCategory.name}** templates right now from **Dashboard -> Upload New Template**!`,
        references: [
          makeCategoryRef(matchedCategory),
          ...(role === 'developer'
            ? [makeRouteRef(`Upload to ${matchedCategory.name}`, 'Publish first template', '/dashboard?tab=upload')]
            : [makeRouteRef('Explore All Templates', `${templates.length} templates live`, '/templates')])
        ],
        meta: `${dbLabel} • ${nowTime}`
      };
    }

    const sorted = [...catTemplates].sort((a, b) => (b.likes || 0) + (b.sales || 0) - ((a.likes || 0) + (a.sales || 0)));
    return {
      text:
        `Found **${catTemplates.length} live template(s)** in **${matchedCategory.name}**:\n` +
        sorted
          .slice(0, 5)
          .map((t) => `• **${t.title}** — ${formatPrice(t.price)} (${t.likes || 0} likes, ${t.sales || 0} sales, by ${t.developerName})`)
          .join('\n'),
      references: [makeCategoryRef(matchedCategory), ...sorted.slice(0, 4).map((t) => makeTemplateRef(t, formatPrice))],
      meta: `${dbLabel} • ${nowTime}`
    };
  }

  // 11. Policy / Refund / License / Payment Test Card Help
  if (/\b(refund|money back|guarantee|license|white.?label|test card|4242|sandbox)\b/i.test(q)) {
    return {
      text:
        `**Live Marketplace Policy & Checkout Info:**\n` +
        `• **30-Day Money-Back Guarantee:** 100% refund within 30 days for unresolved technical defects.\n` +
        `• **Licensing:** One-time payment (Regular = single project; Agency Extended = unlimited client sites with 100% white-labeling).\n` +
        `• **Current Gateway Mode:** ${systemSettings?.paymentConfig?.mode === 'live' ? 'Live Production' : 'Sandbox Test Mode (use Stripe test card `4242 4242 4242 4242` with any future MM/YY and 3-digit CVC)'}.`,
      references: [
        makeRouteRef('Open Help Center & Licensing FAQs', 'Full documentation', '/help'),
        makeRouteRef('Explore Templates', `${templates.length} templates`, '/templates')
      ],
      meta: `${dbLabel} • ${nowTime}`
    };
  }

  // 12. Smart Live Catalog Search, Price Filters & Rankings
  const underPriceMatch = q.match(/(?:under|below|less than|max|<=?)\s*\$?\s*(\d+)/i);
  const maxPriceFilter = underPriceMatch ? Number(underPriceMatch[1]) : null;
  const sortMode = /\b(cheap|cheapest|lowest|budget|affordable)\b/i.test(q)
    ? 'price-asc'
    : /\b(expensive|highest price|premium)\b/i.test(q)
    ? 'price-desc'
    : /\b(like|liked|most liked|heart)\b/i.test(q)
    ? 'likes'
    : /\b(rate|rated|rating|review|reviews)\b/i.test(q)
    ? 'rating'
    : /\b(new|newest|latest|recent|uploaded)\b/i.test(q)
    ? 'newest'
    : /\b(top|best|popular|selling|sales|trending)\b/i.test(q)
    ? 'sales'
    : 'relevance';

  const tokens = tokenize(raw).filter((t) => !/^\d+$/.test(t));

  let candidates = templates.filter((t) => {
    if (maxPriceFilter !== null && Number(t.price) > maxPriceFilter) return false;
    if (matchedCategory && t.category !== matchedCategory.slug && t.category !== matchedCategory.id) return false;
    return true;
  });

  if (tokens.length > 0 && sortMode === 'relevance') {
    const scored = candidates
      .map((t) => {
        const hay = [
          t.title,
          t.subtitle,
          t.categoryName,
          t.developerName,
          t.language,
          t.framework,
          t.description,
          ...(t.tags || []),
          ...(t.technologies || [])
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();

        let score = 0;
        for (const tok of tokens) {
          if (t.title?.toLowerCase().includes(tok)) score += 5;
          if (t.categoryName?.toLowerCase().includes(tok)) score += 4;
          if ((t.tags || []).some((tag) => tag.toLowerCase().includes(tok))) score += 3;
          if (hay.includes(tok)) score += 1;
        }
        return { t, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score || (b.t.likes || 0) - (a.t.likes || 0));

    if (scored.length > 0) {
      const top = scored.slice(0, 4).map((x) => x.t);
      return {
        text:
          `Found **${scored.length} live matching template(s)**${maxPriceFilter !== null ? ` under ${formatPrice(maxPriceFilter)}` : ''}:\n` +
          top
            .map(
              (t) =>
                `• **${t.title}** (${t.categoryName}) — **${formatPrice(t.price)}** • ${t.likes || 0} likes • ${t.sales || 0} sales • by ${t.developerName}`
            )
            .join('\n'),
        references: [
          ...top.map((t) => makeTemplateRef(t, formatPrice)),
          makeRouteRef('View All Catalog Results', `${templates.length} templates total`, '/templates')
        ],
        meta: `${dbLabel} • ${nowTime}`
      };
    }
  }

  // Handle sorted / price-filtered / general catalog queries
  if (
    maxPriceFilter !== null ||
    sortMode !== 'relevance' ||
    /\b(how many templates|total templates|templates|catalog|recommend|suggest)\b/i.test(q)
  ) {
    const sorted = [...candidates].sort((a, b) => {
      if (sortMode === 'price-asc') return Number(a.price) - Number(b.price);
      if (sortMode === 'price-desc') return Number(b.price) - Number(a.price);
      if (sortMode === 'likes') return (b.likes || 0) - (a.likes || 0);
      if (sortMode === 'rating') return (Number(b.rating) || 0) - (Number(a.rating) || 0);
      if (sortMode === 'newest') return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
      return (b.sales || 0) - (a.sales || 0) || (b.likes || 0) - (a.likes || 0);
    });

    const top = sorted.slice(0, 4);
    const labelMap = {
      'price-asc': 'Most Affordable',
      'price-desc': 'Premium Highest-Priced',
      likes: 'Most Liked',
      rating: 'Highest Rated',
      newest: 'Newest Uploaded',
      sales: 'Top Popular / Best-Selling',
      relevance: 'Live Catalog Highlights'
    };

    return {
      text:
        `**${labelMap[sortMode]}** (${sorted.length} matching out of ${templates.length} total templates):\n` +
        (top.length > 0
          ? top
              .map(
                (t) =>
                  `• **${t.title}** (${t.categoryName}) — **${formatPrice(t.price)}** • ${t.likes || 0} likes • ${t.sales || 0} sales${t.rating ? ` • ${t.rating}★` : ''}`
              )
              .join('\n')
          : 'No templates matched that exact filter.'),
      references: [
        ...top.map((t) => makeTemplateRef(t, formatPrice)),
        makeRouteRef('Browse Full Catalog', `${templates.length} templates across ${categories.length} categories`, '/templates')
      ],
      meta: `${dbLabel} • ${nowTime}`
    };
  }

  // 13. General Fallback with Real-Time Snapshot
  return {
    text:
      `Here is the live marketplace status right now (${nowTime}):\n` +
      `• **Templates:** ${templates.length} across **${categories.length} categories** (including **Agriculture**)\n` +
      `• **Database:** ${dbLabel}\n` +
      `• **Orders:** ${customerOrders.length} (${formatPrice(adminStats?.grossRevenue || 0)} total)\n` +
      `• **Active Chats / Project Briefs:** ${conversations.length} / ${clientRequests.length}\n\n` +
      'Try asking about a **category** (e.g. *"Show Agriculture templates"*), **budget** (e.g. *"Templates under $25"*), **developer** (e.g. *"My template stats"*), **order ID** (`ORD-...`), or **database status**!',
    references: [
      makeRouteRef('Explore All Templates', `${templates.length} items`, '/templates'),
      makeRouteRef('Open Dashboard', 'Client / Developer / Admin', '/dashboard'),
      makeRouteRef('Help Center', 'FAQs & Guides', '/help')
    ],
    meta: `${dbLabel} • ${nowTime}`
  };
};
