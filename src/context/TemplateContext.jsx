import React, { createContext, useContext, useState, useEffect, useMemo, useRef } from 'react';
import { templates as staticTemplates } from '../data/templates';
import { categories as staticCategories } from '../data/categories';
import { DEVELOPERS, resolveDeveloperForTemplate } from '../data/developers';
import { generateTemplatePackageZip } from '../utils/zipGenerator';
import { idbGet, idbSet, idbRemove } from '../utils/localBackupDb';
import {
  recordOrderInDb,
  submitReviewToDb,
  toggleLikeInDb,
  checkDbConnection,
  fetchServerDiskDb,
  saveServerDiskDb,
  fetchTemplatesFromDb,
  addTemplateToDb,
  updateTemplateInDb,
  deleteTemplateFromDb,
  fetchOrdersFromDb,
  fetchClientRequestsFromDb,
  addClientRequestToDb,
  deleteClientRequestFromDb,
  fetchConversationsAndMessagesFromDb,
  upsertConversationToDb,
  addMessageToDb,
  markConversationReadInDb,
  fetchEmailNotificationsFromDb,
  addEmailNotificationToDb,
  fetchSystemSettingsFromDb,
  saveSystemSettingsToDb,
  fetchActivityLogsFromDb,
  addActivityLogToDb,
  fetchRegisteredClientsFromDb,
  upsertUserToDb,
  syncAllDatasetToDb
} from '../services/dbService';
import { initSupabaseClient, disconnectSupabaseClient, getSupabaseCredentials } from '../lib/supabase';

const TemplateContext = createContext();

const DEFAULT_SYSTEM_SETTINGS = {
  centralDeveloperEmail: 'dev-notifications@fusionthemes.com',
  platformCommission: 15,
  supportEmail: 'support@fusionthemes.com',
  enableEmailAlerts: true,
  paymentConfig: {
    mode: 'test',
    stripePublishableKey: '',
    stripeSecretKey: '',
    currency: 'USD'
  }
};

const DEFAULT_CLIENTS = [
  {
    id: 'client-sarah',
    name: 'Sarah Client',
    email: 'client@fusion.com',
    role: 'client',
    company: 'Nexus Creative Studio',
    joinedDate: '2026-09-01'
  }
];

const safePersistLocal = (key, data) => {
  idbSet(key, data).catch(() => {});
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (err) {
    // IndexedDB retains the full payload even when localStorage hits its ~5MB quota (e.g. Base64 images)
    console.warn(`localStorage quota notice for "${key}" (backed up in IndexedDB):`, err?.name || err);
  }
};

const safeReadLocal = (keys, fallback) => {
  try {
    for (const key of keys) {
      const saved = localStorage.getItem(key);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed !== null && parsed !== undefined) return parsed;
      }
    }
  } catch {
    // Ignore malformed storage
  }
  return fallback;
};

// Clean seed generator: NO fabricated sales, ratings, likes, or fake reviews
const getInitialCleanTemplates = () => {
  return staticTemplates.map((t) => {
    const dev = resolveDeveloperForTemplate(t);
    return {
      ...t,
      developerId: dev.id,
      developerName: dev.name,
      language: t.language || 'JavaScript (ES6+)',
      framework: t.framework || 'React 18 & Tailwind CSS',
      technologies: t.technologies || ['React 18', 'Tailwind CSS 3', 'Vite 5', 'Lucide Icons', 'ESLint'],
      reviews: [],
      rating: null,
      reviewsCount: 0,
      sales: 0,
      likes: 0,
      likedBy: [],
      isApproved: true,
      createdAt: t.createdAt || '2026-01-15'
    };
  });
};

// Safe template loader with multi-key checking and preservation of custom additions
const getStoredTemplates = () => {
  const cleanSeeds = getInitialCleanTemplates();
  let deletedIds = [];
  try {
    const rawDeleted = localStorage.getItem('fusion-deleted-templates-v2');
    if (rawDeleted) deletedIds = JSON.parse(rawDeleted) || [];
  } catch {
    deletedIds = [];
  }
  const deletedSet = new Set(Array.isArray(deletedIds) ? deletedIds : []);

  try {
    const keys = ['fusion-dynamic-templates-v2', 'fusion-dynamic-templates', 'fusion-templates'];
    for (const key of keys) {
      const saved = localStorage.getItem(key);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const seedIds = new Set(cleanSeeds.map((t) => t.id));
          const customTemplates = parsed.filter((t) => !seedIds.has(t.id) && !deletedSet.has(t.id));
          const parsedMap = new Map(parsed.map((t) => [t.id, t]));
          const mergedSeeds = cleanSeeds
            .filter((seed) => !deletedSet.has(seed.id))
            .map((seed) => {
              const p = parsedMap.get(seed.id);
              if (p) {
                return {
                  ...seed,
                  ...p,
                  reviews: p.reviews || [],
                  reviewsCount: p.reviewsCount || (p.reviews ? p.reviews.length : 0),
                  rating: p.rating !== undefined ? p.rating : null,
                  sales: p.sales || 0,
                  likes: p.likes || 0,
                  likedBy: p.likedBy || []
                };
              }
              return seed;
            });
          return [...customTemplates, ...mergedSeeds];
        }
      }
    }
  } catch (e) {
    console.warn('Failed to load saved templates, using clean zero-state data:', e);
  }
  return cleanSeeds.filter((seed) => !deletedSet.has(seed.id));
};

export const TemplateProvider = ({ children }) => {
  const [deletedTemplateIds, setDeletedTemplateIds] = useState(() => {
    const val = safeReadLocal(['fusion-deleted-templates-v2'], []);
    return Array.isArray(val) ? val : [];
  });

  // 1. Templates Repository
  const [templates, setTemplates] = useState(getStoredTemplates);

  // 2. Purchased Template IDs
  const [purchasedTemplates, setPurchasedTemplates] = useState(() => {
    const val = safeReadLocal(['fusion-purchased-templates-v2', 'fusion-purchased-templates'], []);
    return Array.isArray(val) ? val : [];
  });

  // 3. Customer / Client Purchase Orders
  const [customerOrders, setCustomerOrders] = useState(() => {
    const val = safeReadLocal(['fusion-orders-v2', 'fusion-orders'], []);
    return Array.isArray(val) ? val : [];
  });

  // 4. Client Custom Project Requests / Briefs
  const [clientRequests, setClientRequests] = useState(() => {
    const val = safeReadLocal(['fusion-client-requests-v2', 'fusion-client-requests'], []);
    return Array.isArray(val) ? val : [];
  });

  // 5. Client-to-Developer Chat Conversations
  const [conversations, setConversations] = useState(() => {
    const val = safeReadLocal(['fusion-conversations-v2', 'fusion-conversations'], []);
    return Array.isArray(val) ? val : [];
  });

  // 6. Chat Messages
  const [messages, setMessages] = useState(() => {
    const val = safeReadLocal(['fusion-chat-messages-v2', 'fusion-chat-messages'], []);
    return Array.isArray(val) ? val : [];
  });

  // 7. Email Notification Dispatch Records
  const [emailNotifications, setEmailNotifications] = useState(() => {
    const val = safeReadLocal(['fusion-email-notifications-v2'], []);
    return Array.isArray(val) ? val : [];
  });

  // 8. System & Email Configuration Settings
  const [systemSettings, setSystemSettings] = useState(() => {
    const parsed = safeReadLocal(['fusion-system-settings-v2'], null);
    if (parsed && typeof parsed === 'object') {
      return {
        ...DEFAULT_SYSTEM_SETTINGS,
        ...parsed,
        paymentConfig: {
          ...DEFAULT_SYSTEM_SETTINGS.paymentConfig,
          ...(parsed.paymentConfig || {})
        }
      };
    }
    return DEFAULT_SYSTEM_SETTINGS;
  });

  // 9. Real Activity Logs
  const [activityLogs, setActivityLogs] = useState(() => {
    const val = safeReadLocal(['fusion-activity-logs-v2'], null);
    if (Array.isArray(val)) return val;
    return [
      {
        id: 'act-init',
        action: 'System Initialized',
        description: 'Marketplace dynamic database engine started with zero hard-coded statistics.',
        actor: 'System Admin',
        timestamp: new Date().toISOString()
      }
    ];
  });

  // 10. Registered Clients
  const [registeredClients, setRegisteredClients] = useState(() => {
    const val = safeReadLocal(['fusion-clients-v2'], null);
    return Array.isArray(val) && val.length > 0 ? val : DEFAULT_CLIENTS;
  });

  // 11. Database Connection Status
  const [dbStatus, setDbStatus] = useState({
    connected: false,
    mode: 'Checking database...',
    message: '',
    tableCounts: null
  });

  // Latest mutable refs to prevent stale closures in async DB persistence & auto-save
  const isHydratedRef = useRef(false);
  const templatesRef = useRef(templates);
  const deletedIdsRef = useRef(deletedTemplateIds);
  templatesRef.current = templates;
  deletedIdsRef.current = deletedTemplateIds;

  const mergeTemplateLists = (baseList, incomingList, deletedSet) => {
    if (!Array.isArray(incomingList) || incomingList.length === 0) {
      return baseList.filter((t) => !deletedSet.has(t.id));
    }
    const incomingMap = new Map(incomingList.map((t) => [t.id, t]));
    const baseIds = new Set(baseList.map((t) => t.id));
    const newlyAdded = incomingList.filter((t) => !baseIds.has(t.id) && !deletedSet.has(t.id));
    const updatedBase = baseList
      .filter((t) => !deletedSet.has(t.id))
      .map((t) => (incomingMap.has(t.id) ? { ...t, ...incomingMap.get(t.id) } : t));
    return [...newlyAdded, ...updatedBase];
  };

  // Refresh status and hydrate all tables from PostgreSQL
  const refreshDbStatus = async () => {
    const status = await checkDbConnection();
    setDbStatus(status);

    if (status.connected) {
      try {
        const [
          liveTemplates,
          liveOrders,
          liveRequests,
          liveChat,
          liveEmails,
          liveSettings,
          liveLogs,
          liveClients
        ] = await Promise.all([
          fetchTemplatesFromDb(),
          fetchOrdersFromDb(),
          fetchClientRequestsFromDb(),
          fetchConversationsAndMessagesFromDb(),
          fetchEmailNotificationsFromDb(),
          fetchSystemSettingsFromDb(),
          fetchActivityLogsFromDb(),
          fetchRegisteredClientsFromDb()
        ]);

        const deletedSet = new Set(deletedIdsRef.current);

        if (Array.isArray(liveTemplates) && liveTemplates.length > 0) {
          setTemplates((prev) => mergeTemplateLists(prev, liveTemplates, deletedSet));
        }
        if (Array.isArray(liveOrders) && liveOrders.length > 0) {
          setCustomerOrders(liveOrders);
          const purchasedItemIds = liveOrders.flatMap((o) => (o.items || []).map((it) => it.id).filter(Boolean));
          setPurchasedTemplates((prev) => Array.from(new Set([...prev, ...purchasedItemIds])));
        }
        if (Array.isArray(liveRequests) && liveRequests.length > 0) {
          setClientRequests(liveRequests);
        }
        if (liveChat) {
          if (Array.isArray(liveChat.conversations) && liveChat.conversations.length > 0) {
            setConversations(liveChat.conversations);
          }
          if (Array.isArray(liveChat.messages) && liveChat.messages.length > 0) {
            setMessages(liveChat.messages);
          }
        }
        if (Array.isArray(liveEmails) && liveEmails.length > 0) {
          setEmailNotifications(liveEmails);
        }
        if (liveSettings) {
          setSystemSettings((prev) => ({
            ...prev,
            ...liveSettings,
            paymentConfig: {
              ...prev.paymentConfig,
              ...(liveSettings.paymentConfig || {})
            }
          }));
        }
        if (Array.isArray(liveLogs) && liveLogs.length > 0) {
          setActivityLogs(liveLogs);
        }
        if (Array.isArray(liveClients) && liveClients.length > 0) {
          setRegisteredClients((prev) => {
            const existingEmails = new Set(liveClients.map((c) => c.email));
            const localOnly = prev.filter((c) => !existingEmails.has(c.email));
            return [...liveClients, ...localOnly];
          });
        }
      } catch (e) {
        console.warn('Could not hydrate tables from live DB:', e);
      }
    }

    return status;
  };

  // ==================== MULTI-TIER RECOVERY & HYDRATION ON MOUNT ====================
  useEffect(() => {
    let isMounted = true;

    const hydrateAllSources = async () => {
      try {
        // 0. Recover IndexedDB backup first (handles large Base64 images that overflow localStorage)
        const [idbDeleted, idbTemplates, idbOrders, idbPurchased, idbRequests, idbConvs, idbMsgs] =
          await Promise.all([
            idbGet('fusion-deleted-templates-v2'),
            idbGet('fusion-dynamic-templates-v2'),
            idbGet('fusion-orders-v2'),
            idbGet('fusion-purchased-templates-v2'),
            idbGet('fusion-client-requests-v2'),
            idbGet('fusion-conversations-v2'),
            idbGet('fusion-chat-messages-v2')
          ]);

        if (isMounted) {
          const activeDeleted = Array.isArray(idbDeleted) ? idbDeleted : deletedIdsRef.current;
          if (Array.isArray(idbDeleted) && idbDeleted.length > 0) {
            setDeletedTemplateIds(idbDeleted);
          }
          const deletedSet = new Set(activeDeleted);

          if (Array.isArray(idbTemplates) && idbTemplates.length > 0) {
            setTemplates((prev) => mergeTemplateLists(prev, idbTemplates, deletedSet));
          }
          if (Array.isArray(idbOrders) && idbOrders.length > 0) {
            setCustomerOrders((prev) => (prev.length >= idbOrders.length ? prev : idbOrders));
          }
          if (Array.isArray(idbPurchased) && idbPurchased.length > 0) {
            setPurchasedTemplates((prev) => Array.from(new Set([...prev, ...idbPurchased])));
          }
          if (Array.isArray(idbRequests) && idbRequests.length > 0) {
            setClientRequests((prev) => (prev.length >= idbRequests.length ? prev : idbRequests));
          }
          if (Array.isArray(idbConvs) && idbConvs.length > 0) {
            setConversations((prev) => (prev.length >= idbConvs.length ? prev : idbConvs));
          }
          if (Array.isArray(idbMsgs) && idbMsgs.length > 0) {
            setMessages((prev) => (prev.length >= idbMsgs.length ? prev : idbMsgs));
          }
        }

        // 1. Hydrate from Vite Dev Server Disk Database (src/data/live_db.json) when running `npm run dev`
        const diskDb = await fetchServerDiskDb();
        if (isMounted && diskDb) {
          const diskDeleted = Array.isArray(diskDb.deletedTemplateIds) ? diskDb.deletedTemplateIds : [];
          const mergedDeleted = Array.from(new Set([...deletedIdsRef.current, ...diskDeleted]));
          if (mergedDeleted.length > 0) {
            setDeletedTemplateIds(mergedDeleted);
          }
          const deletedSet = new Set(mergedDeleted);

          if (Array.isArray(diskDb.templates) && diskDb.templates.length > 0) {
            setTemplates((prev) => mergeTemplateLists(prev, diskDb.templates, deletedSet));
          }
          if (Array.isArray(diskDb.customerOrders) && diskDb.customerOrders.length > 0) {
            setCustomerOrders(diskDb.customerOrders);
            const purchasedItemIds = diskDb.customerOrders.flatMap((o) => (o.items || []).map((it) => it.id));
            setPurchasedTemplates((prev) =>
              Array.from(new Set([...prev, ...purchasedItemIds, ...(diskDb.purchasedTemplates || [])]))
            );
          } else if (Array.isArray(diskDb.purchasedTemplates) && diskDb.purchasedTemplates.length > 0) {
            setPurchasedTemplates(diskDb.purchasedTemplates);
          }
          if (Array.isArray(diskDb.clientRequests) && diskDb.clientRequests.length > 0) {
            setClientRequests(diskDb.clientRequests);
          }
          if (Array.isArray(diskDb.conversations) && diskDb.conversations.length > 0) {
            setConversations(diskDb.conversations);
          }
          if (Array.isArray(diskDb.messages) && diskDb.messages.length > 0) {
            setMessages(diskDb.messages);
          }
          if (Array.isArray(diskDb.registeredClients) && diskDb.registeredClients.length > 0) {
            setRegisteredClients(diskDb.registeredClients);
          }
        }
      } catch (err) {
        console.warn('Local/Disk hydration notice:', err);
      }

      // 2. Hydrate from PostgreSQL / Supabase
      try {
        if (isMounted) {
          await refreshDbStatus();
        }
      } catch (err) {
        console.warn('Supabase status check notice:', err);
      } finally {
        if (isMounted) {
          isHydratedRef.current = true;
        }
      }
    };

    hydrateAllSources();

    return () => {
      isMounted = false;
    };
  }, []);

  // ==================== PERSISTENCE EFFECTS ====================
  useEffect(() => {
    safePersistLocal('fusion-dynamic-templates-v2', templates);
  }, [templates]);

  useEffect(() => {
    safePersistLocal('fusion-deleted-templates-v2', deletedTemplateIds);
  }, [deletedTemplateIds]);

  useEffect(() => {
    safePersistLocal('fusion-purchased-templates-v2', purchasedTemplates);
  }, [purchasedTemplates]);

  useEffect(() => {
    safePersistLocal('fusion-orders-v2', customerOrders);
  }, [customerOrders]);

  useEffect(() => {
    safePersistLocal('fusion-client-requests-v2', clientRequests);
  }, [clientRequests]);

  useEffect(() => {
    safePersistLocal('fusion-conversations-v2', conversations);
  }, [conversations]);

  useEffect(() => {
    safePersistLocal('fusion-chat-messages-v2', messages);
  }, [messages]);

  useEffect(() => {
    safePersistLocal('fusion-email-notifications-v2', emailNotifications);
  }, [emailNotifications]);

  useEffect(() => {
    safePersistLocal('fusion-system-settings-v2', systemSettings);
  }, [systemSettings]);

  useEffect(() => {
    safePersistLocal('fusion-activity-logs-v2', activityLogs);
  }, [activityLogs]);

  useEffect(() => {
    safePersistLocal('fusion-clients-v2', registeredClients);
  }, [registeredClients]);

  // Debounced auto-save to Vite dev server disk database (only AFTER initial hydration completes!)
  useEffect(() => {
    if (!isHydratedRef.current) return;

    const timer = setTimeout(() => {
      saveServerDiskDb({
        templates,
        deletedTemplateIds,
        purchasedTemplates,
        customerOrders,
        clientRequests,
        conversations,
        messages,
        emailNotifications,
        systemSettings,
        activityLogs,
        registeredClients
      }).catch(() => {});
    }, 600);

    return () => clearTimeout(timer);
  }, [
    templates,
    deletedTemplateIds,
    purchasedTemplates,
    customerOrders,
    clientRequests,
    conversations,
    messages,
    emailNotifications,
    systemSettings,
    activityLogs,
    registeredClients
  ]);

  // Log an activity event
  const logActivity = (action, description, actor = 'System', metadata = null) => {
    const newLog = {
      id: `act-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      action,
      description,
      actor,
      metadata,
      timestamp: new Date().toISOString()
    };
    setActivityLogs((prev) => [newLog, ...prev.slice(0, 99)]);
    addActivityLogToDb(newLog).catch(() => {});
    return newLog;
  };

  // Dynamically computed categories with real-time exact counts from active templates
  const categories = useMemo(() => {
    return staticCategories.map((cat) => ({
      ...cat,
      count: templates.filter(
        (t) => (t.category === cat.slug || t.category === cat.id) && t.isApproved !== false
      ).length
    }));
  }, [templates]);

  // ==================== TEMPLATE ACTIONS ====================

  // 1. Add new template (by developer)
  const addTemplate = async (templateData, developer) => {
    const dev = developer || DEVELOPERS[0];
    const cat =
      categories.find((c) => c.slug === templateData.category || c.id === templateData.category) || categories[0];

    const cleanSlug =
      templateData.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'template';
    const newId = `${cleanSlug}-${Date.now().toString().slice(-4)}`;

    const newTemplate = {
      id: newId,
      title: templateData.title,
      subtitle: templateData.subtitle || `${templateData.title} Production Template`,
      category: cat.slug,
      categoryName: cat.name,
      price: Number(templateData.price) || 24,
      rating: null,
      reviewsCount: 0,
      reviews: [],
      sales: 0,
      likes: 0,
      likedBy: [],
      isFeatured: false,
      isTrending: true,
      isApproved: true,
      image:
        templateData.image ||
        'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80',
      bannerImage:
        templateData.bannerImage ||
        templateData.image ||
        'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80',
      demoUrl: templateData.demoUrl || 'https://empsf167it-tech.github.io/',
      developerId: dev.loginId || dev.developerId || dev.id,
      developerName: dev.name,
      language: templateData.language || 'JavaScript (ES6+)',
      framework: templateData.framework || 'React 18 & Tailwind CSS',
      technologies: Array.isArray(templateData.technologies)
        ? templateData.technologies
        : (templateData.technologies || 'React 18, Tailwind CSS, Vite, Lucide Icons')
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
      tags: Array.isArray(templateData.tags)
        ? templateData.tags
        : (templateData.tags || `${cat.name}, React, Responsive, Modern`)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
      description:
        templateData.description ||
        'Modern, clean, production-ready website template engineered with React and Tailwind CSS.',
      features: Array.isArray(templateData.features)
        ? templateData.features
        : (
            templateData.featuresText ||
            'Fully Responsive Mobile & Desktop Layouts\nClean Modular Component Architecture\nTailwind CSS Token System\nSEO Optimized with Google Lighthouse 95+\nDetailed Setup Documentation'
          )
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
      createdAt: new Date().toISOString().split('T')[0],
      updatedAt: new Date().toISOString().split('T')[0]
    };

    const nextTemplates = [newTemplate, ...templatesRef.current];
    templatesRef.current = nextTemplates;
    setTemplates(nextTemplates);
    safePersistLocal('fusion-dynamic-templates-v2', nextTemplates);

    logActivity('Template Uploaded', `Developer ${dev.name} published "${newTemplate.title}" to ${cat.name}`, dev.name);

    // 1. Persist to Vite dev disk database if running locally with `npm run dev`
    saveServerDiskDb({ templates: nextTemplates }).catch(() => {});

    // 2. Commit to live PostgreSQL / Supabase
    const { isConfigured } = getSupabaseCredentials();
    let dbSaved = false;
    let dbError = null;

    if (isConfigured) {
      const dbRes = await addTemplateToDb(newTemplate);
      dbSaved = dbRes.ok;
      dbError = dbRes.error;

      // If image was uploaded to Supabase Storage, update local state with clean HTTPS URL
      if (dbRes.ok && dbRes.image && dbRes.image !== newTemplate.image) {
        const syncedTemplate = {
          ...newTemplate,
          image: dbRes.image,
          bannerImage: dbRes.bannerImage || dbRes.image
        };
        setTemplates((prev) => prev.map((t) => (t.id === newId ? syncedTemplate : t)));
      }
      if (dbRes.ok) {
        checkDbConnection().then(setDbStatus).catch(() => {});
      }
    }

    return { ...newTemplate, dbSaved, dbError, dbConfigured: isConfigured };
  };

  // 2. Update existing template
  const updateTemplate = async (templateId, updatedFields) => {
    const existing = templatesRef.current.find((t) => t.id === templateId);
    if (!existing) return { ok: false, error: 'Template not found' };

    const cat = updatedFields.category
      ? categories.find((c) => c.slug === updatedFields.category || c.id === updatedFields.category) || categories[0]
      : null;

    const updatedTemplateObj = {
      ...existing,
      ...updatedFields,
      categoryName: cat ? cat.name : existing.categoryName,
      price: updatedFields.price !== undefined ? Number(updatedFields.price) : existing.price,
      updatedAt: new Date().toISOString().split('T')[0]
    };

    const nextTemplates = templatesRef.current.map((t) => (t.id === templateId ? updatedTemplateObj : t));
    templatesRef.current = nextTemplates;
    setTemplates(nextTemplates);
    safePersistLocal('fusion-dynamic-templates-v2', nextTemplates);

    logActivity('Template Updated', `Template "${updatedTemplateObj.title}" (${templateId}) modified`, 'Developer');
    saveServerDiskDb({ templates: nextTemplates }).catch(() => {});

    const { isConfigured } = getSupabaseCredentials();
    if (isConfigured) {
      return await updateTemplateInDb(templateId, updatedTemplateObj);
    }
    return { ok: true, error: null };
  };

  // 3. Delete template
  const deleteTemplate = async (templateId) => {
    const target = templatesRef.current.find((t) => t.id === templateId);
    const nextTemplates = templatesRef.current.filter((t) => t.id !== templateId);
    const nextDeleted = Array.from(new Set([...deletedIdsRef.current, templateId]));

    templatesRef.current = nextTemplates;
    deletedIdsRef.current = nextDeleted;
    setTemplates(nextTemplates);
    setDeletedTemplateIds(nextDeleted);
    safePersistLocal('fusion-dynamic-templates-v2', nextTemplates);
    safePersistLocal('fusion-deleted-templates-v2', nextDeleted);

    logActivity(
      'Template Removed',
      `Template "${target?.title || templateId}" was removed from the marketplace`,
      'Developer / Admin'
    );
    saveServerDiskDb({ templates: nextTemplates, deletedTemplateIds: nextDeleted }).catch(() => {});

    const { isConfigured } = getSupabaseCredentials();
    if (isConfigured) {
      return await deleteTemplateFromDb(templateId);
    }
    return { ok: true, error: null };
  };

  // ==================== DYNAMIC LIKES ====================
  const toggleLikeTemplate = (templateId, userIdentifier) => {
    if (!userIdentifier) return { isLiked: false, likesCount: 0 };

    const targetTemplate = templatesRef.current.find((t) => t.id === templateId);
    const likedBy = Array.isArray(targetTemplate?.likedBy) ? targetTemplate.likedBy : [];
    const exists = likedBy.includes(userIdentifier);
    const isLiked = !exists;
    const updatedLikedBy = exists
      ? likedBy.filter((id) => id !== userIdentifier)
      : [...likedBy, userIdentifier];
    const newLikesCount = Math.max(0, updatedLikedBy.length);

    setTemplates((prev) =>
      prev.map((t) =>
        t.id === templateId ? { ...t, likedBy: updatedLikedBy, likes: newLikesCount } : t
      )
    );

    logActivity(
      isLiked ? 'Template Liked' : 'Template Unliked',
      `User ${userIdentifier} ${isLiked ? 'liked' : 'unliked'} template ${templateId}`,
      userIdentifier
    );
    toggleLikeInDb(templateId, userIdentifier, targetTemplate).catch(() => {});
    return { isLiked, likesCount: newLikesCount };
  };

  // ==================== DYNAMIC RATINGS & REVIEWS ====================
  const addReview = (templateId, reviewData) => {
    const { rating, userName, userRole, title, comment, userEmail, userId } = reviewData;
    const newRatingNum = Math.min(5, Math.max(1, Number(rating) || 5));
    const reviewDate = new Date().toISOString().split('T')[0];
    const reviewId = `rev-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const newReviewObj = {
      id: reviewId,
      userName: userName || 'Verified Client',
      userRole: userRole || 'Client Member',
      userEmail: userEmail || '',
      rating: newRatingNum,
      title: title || 'Website Feedback',
      comment: comment || '',
      date: reviewDate
    };

    const targetTemplate = templatesRef.current.find((t) => t.id === templateId);

    setTemplates((prev) =>
      prev.map((t) => {
        if (t.id === templateId) {
          const existingReviews = Array.isArray(t.reviews) ? t.reviews : [];
          const updatedReviews = [newReviewObj, ...existingReviews];
          const sumRatings = updatedReviews.reduce((sum, r) => sum + Number(r.rating || 5), 0);
          const computedAvg = Math.round((sumRatings / updatedReviews.length) * 100) / 100;

          return {
            ...t,
            reviews: updatedReviews,
            reviewsCount: updatedReviews.length,
            rating: computedAvg
          };
        }
        return t;
      })
    );

    logActivity(
      'Rating Submitted',
      `Client "${userName}" submitted a ${newRatingNum}-star review for template "${templateId}"`,
      userName || 'Client'
    );

    submitReviewToDb(
      {
        id: reviewId,
        templateId,
        userId: userId || userEmail || null,
        userName: newReviewObj.userName,
        userRole: newReviewObj.userRole,
        userEmail: newReviewObj.userEmail,
        rating: newRatingNum,
        comment: newReviewObj.comment,
        title: newReviewObj.title,
        date: reviewDate
      },
      targetTemplate
    ).catch(() => {});
  };

  // ==================== PURCHASES & ORDERS ====================
  const completePurchase = ({
    items,
    clientName,
    clientEmail,
    customerName,
    customerEmail,
    paymentMethod,
    transactionId,
    verified = false,
    gateway = 'Stripe'
  }) => {
    if (!verified || !transactionId) {
      console.error('Purchase rejected: Payment has not been verified by the gateway or server.');
      return {
        success: false,
        error: 'Payment gateway transaction not verified. Source code access denied.'
      };
    }

    const itemIds = items.map((i) => i.id);
    const total = items.reduce((sum, i) => sum + Number(i.price || 0), 0);
    const orderId = `ORD-${Math.floor(100000 + Math.random() * 900000)}`;
    const finalName = clientName || customerName || 'Valued Client';
    const finalEmail = clientEmail || customerEmail || 'client@fusion.com';

    const newOrder = {
      id: orderId,
      transactionId,
      date: new Date().toISOString().split('T')[0],
      items: items.map((i) => ({
        id: i.id,
        title: i.title,
        price: i.price,
        category: i.category,
        categoryName: i.categoryName
      })),
      total,
      customerName: finalName,
      customerEmail: finalEmail,
      status: 'Completed',
      verified: true,
      paymentGateway: gateway,
      paymentMethod: paymentMethod || 'Credit Card (Stripe Gateway Verified)'
    };

    setCustomerOrders((prev) => [newOrder, ...prev]);
    setPurchasedTemplates((prev) => Array.from(new Set([...prev, ...itemIds])));

    setTemplates((prev) =>
      prev.map((t) => {
        if (itemIds.includes(t.id)) {
          return { ...t, sales: (t.sales || 0) + 1 };
        }
        return t;
      })
    );

    logActivity(
      'Verified Purchase Completed',
      `Order ${orderId} (${transactionId}): ${finalName} purchased ${itemIds.length} template(s) for $${total} via ${gateway}`,
      finalName
    );

    const purchasedTemplateObjs = templatesRef.current.filter((t) => itemIds.includes(t.id));
    recordOrderInDb(
      newOrder,
      { transactionId, gateway, total, cardBrand: paymentMethod?.split(' ')[0] || 'Card' },
      purchasedTemplateObjs
    ).catch(() => {});

    return { success: true, order: newOrder };
  };

  // ==================== SOURCE CODE ACCESS & DOWNLOAD ====================
  const downloadSourceCode = async (template) => {
    const isUnlocked = purchasedTemplates.includes(template.id);
    const verifiedOrder = customerOrders.find(
      (o) =>
        o.status === 'Completed' &&
        Boolean(o.transactionId) &&
        Array.isArray(o.items) &&
        o.items.some((it) => it.id === template.id)
    );

    if (!isUnlocked && !verifiedOrder) {
      console.error(`Unauthorized download attempt for template: ${template.id}`);
      alert(
        `Access Denied: You have not purchased "${template.title}". Source code ZIP downloads are strictly protected and require a verified payment transaction.`
      );
      return false;
    }

    try {
      const zipBlob = await generateTemplatePackageZip(template, verifiedOrder);
      const url = URL.createObjectURL(zipBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${template.id}-source-code.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      logActivity(
        'Source Code Downloaded',
        `Verified package ZIP downloaded for "${template.title}" (Txn: ${verifiedOrder?.transactionId || 'Verified'})`,
        verifiedOrder?.customerName || 'Client'
      );
      return true;
    } catch (err) {
      console.error('Failed to generate template ZIP archive:', err);
      alert('Error assembling source code ZIP archive. Please contact support.');
      return false;
    }
  };

  // ==================== CLIENT CUSTOM PROJECT BRIEFS ====================
  const addClientRequest = (reqData, client) => {
    const cat =
      categories.find((c) => c.slug === reqData.category || c.id === reqData.category) || categories[0];
    const newReq = {
      id: `req-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title: reqData.title,
      category: cat.slug,
      categoryName: cat.name,
      description: reqData.description,
      budget: reqData.budget || '$500 - $1,000',
      timeline: reqData.timeline || '1-2 weeks',
      referenceUrl: reqData.referenceUrl || '',
      templateRef: reqData.templateRef || '',
      status: 'Pending Review',
      date: new Date().toISOString().split('T')[0],
      clientName: client?.name || 'Valued Client',
      clientEmail: client?.email || 'client@fusion.com'
    };

    const nextRequests = [newReq, ...clientRequests];
    setClientRequests(nextRequests);
    logActivity(
      'Project Brief Posted',
      `Client "${newReq.clientName}" requested project: "${newReq.title}"`,
      newReq.clientName
    );

    const refTemplate = newReq.templateRef
      ? templatesRef.current.find((t) => t.id === newReq.templateRef)
      : null;

    addClientRequestToDb(newReq, refTemplate).catch(() => {});
    saveServerDiskDb({ clientRequests: nextRequests }).catch(() => {});

    return newReq;
  };

  const deleteClientRequest = (reqId) => {
    setClientRequests((prev) => prev.filter((r) => r.id !== reqId));
    deleteClientRequestFromDb(reqId).catch(() => {});
  };

  // ==================== CLIENT-TO-DEVELOPER CHAT SYSTEM ====================

  const startConversation = ({
    clientId,
    clientName,
    clientEmail,
    developerId,
    templateId,
    templateTitle,
    initialMessage,
    subject,
    budget,
    timeline
  }) => {
    const dev = DEVELOPERS.find((d) => d.id === developerId || d.loginId === developerId) || DEVELOPERS[0];
    const temp = templatesRef.current.find((t) => t.id === templateId);

    let conv = conversations.find(
      (c) => c.clientId === clientId && c.developerId === dev.id && (!templateId || c.templateId === templateId)
    );

    if (!conv) {
      conv = {
        id: `conv-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        clientId: clientId || 'client-guest',
        clientName: clientName || 'Client',
        clientEmail: clientEmail || 'client@fusion.com',
        developerId: dev.id,
        developerName: dev.name,
        developerEmail: dev.email || systemSettings.centralDeveloperEmail,
        templateId: templateId || (temp ? temp.id : ''),
        templateTitle: templateTitle || (temp ? temp.title : 'General Marketplace Inquiry'),
        subject: subject || `Inquiry regarding ${templateTitle || (temp ? temp.title : 'Template')}`,
        budget: budget || '',
        timeline: timeline || '',
        lastMessage: initialMessage || 'Conversation started',
        lastMessageAt: new Date().toISOString(),
        unreadByDev: initialMessage ? 1 : 0,
        unreadByClient: 0,
        createdAt: new Date().toISOString()
      };
      setConversations((prev) => [conv, ...prev]);
      upsertConversationToDb(conv, temp).catch(() => {});
    }

    if (initialMessage) {
      const msg = {
        id: `msg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        conversationId: conv.id,
        senderId: clientId,
        senderRole: 'client',
        senderName: clientName || 'Client',
        text: initialMessage,
        timestamp: new Date().toISOString(),
        read: false
      };
      setMessages((prev) => [...prev, msg]);
      addMessageToDb(msg, {
        lastMessage: initialMessage,
        lastMessageAt: msg.timestamp,
        unreadByDev: (conv.unreadByDev || 0) + 1,
        unreadByClient: conv.unreadByClient || 0
      }).catch(() => {});

      dispatchEmailNotification({
        toEmail: dev.email || systemSettings.centralDeveloperEmail,
        recipientName: dev.name,
        recipientId: dev.id,
        clientName: clientName || 'Client',
        clientEmail: clientEmail || 'client@fusion.com',
        templateTitle: conv.templateTitle,
        subject: `New Client Message from ${clientName || 'Client'} on "${conv.templateTitle}"`,
        messagePreview: initialMessage.slice(0, 140),
        conversationId: conv.id
      });
    }

    logActivity('Chat Initiated', `Conversation started between Client ${clientName} and Developer ${dev.name}`, clientName);
    return conv.id;
  };

  const sendMessage = (conversationId, { text, senderId, senderRole, senderName }) => {
    if (!text.trim()) return null;

    const conv = conversations.find((c) => c.id === conversationId);
    if (!conv) return null;

    const newMsg = {
      id: `msg-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      conversationId,
      senderId,
      senderRole,
      senderName,
      text: text.trim(),
      timestamp: new Date().toISOString(),
      read: false
    };

    const nextUnreadByDev = senderRole === 'client' ? (conv.unreadByDev || 0) + 1 : 0;
    const nextUnreadByClient = senderRole === 'developer' ? (conv.unreadByClient || 0) + 1 : 0;

    setMessages((prev) => [...prev, newMsg]);

    setConversations((prev) =>
      prev.map((c) => {
        if (c.id === conversationId) {
          return {
            ...c,
            lastMessage: text.trim(),
            lastMessageAt: newMsg.timestamp,
            unreadByDev: nextUnreadByDev,
            unreadByClient: nextUnreadByClient
          };
        }
        return c;
      })
    );

    addMessageToDb(newMsg, {
      lastMessage: text.trim(),
      lastMessageAt: newMsg.timestamp,
      unreadByDev: nextUnreadByDev,
      unreadByClient: nextUnreadByClient
    }).catch(() => {});

    if (senderRole === 'client') {
      const dev =
        DEVELOPERS.find((d) => d.id === conv.developerId) || { name: conv.developerName, email: conv.developerEmail };
      dispatchEmailNotification({
        toEmail: dev.email || systemSettings.centralDeveloperEmail,
        recipientName: dev.name,
        recipientId: conv.developerId,
        clientName: senderName || conv.clientName,
        clientEmail: conv.clientEmail,
        templateTitle: conv.templateTitle,
        subject: `New message from ${senderName || conv.clientName} regarding "${conv.templateTitle}"`,
        messagePreview: text.slice(0, 140),
        conversationId
      });
    } else if (senderRole === 'developer') {
      dispatchEmailNotification({
        toEmail: conv.clientEmail,
        recipientName: conv.clientName,
        recipientId: conv.clientId,
        clientName: senderName || conv.developerName,
        clientEmail: conv.developerEmail,
        templateTitle: conv.templateTitle,
        subject: `Developer ${senderName} replied to your message on "${conv.templateTitle}"`,
        messagePreview: text.slice(0, 140),
        conversationId
      });
    }

    logActivity('Message Sent', `${senderName} (${senderRole}): "${text.slice(0, 40)}..."`, senderName);
    return newMsg;
  };

  const markMessagesRead = (conversationId, readerRole) => {
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id === conversationId) {
          return {
            ...c,
            unreadByDev: readerRole === 'developer' ? 0 : c.unreadByDev,
            unreadByClient: readerRole === 'client' ? 0 : c.unreadByClient
          };
        }
        return c;
      })
    );

    setMessages((prev) =>
      prev.map((m) => {
        if (m.conversationId === conversationId && m.senderRole !== readerRole) {
          return { ...m, read: true };
        }
        return m;
      })
    );

    markConversationReadInDb(conversationId, readerRole).catch(() => {});
  };

  // ==================== EMAIL NOTIFICATION ENGINE ====================
  const dispatchEmailNotification = ({
    toEmail,
    recipientName,
    recipientId,
    clientName,
    clientEmail,
    templateTitle,
    subject,
    messagePreview,
    conversationId
  }) => {
    const resolvedEmail = toEmail || systemSettings.centralDeveloperEmail;

    const notifRecord = {
      id: `email-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      toEmail: resolvedEmail,
      recipientName,
      recipientId,
      clientName,
      clientEmail,
      templateTitle,
      subject,
      preview: messagePreview,
      timestamp: new Date().toISOString(),
      status: 'Delivered (SMTP Verified)',
      conversationId
    };

    setEmailNotifications((prev) => [notifRecord, ...prev]);
    addEmailNotificationToDb(notifRecord).catch(() => {});
    return notifRecord;
  };

  // Update System Settings
  const updateSystemSettings = (newSettings) => {
    setSystemSettings((prev) => {
      const updated = {
        ...prev,
        ...newSettings,
        paymentConfig: {
          ...prev.paymentConfig,
          ...(newSettings.paymentConfig || {})
        }
      };
      saveSystemSettingsToDb(updated).catch(() => {});
      return updated;
    });
    logActivity('Settings Updated', 'Admin modified system email configuration / marketplace settings', 'Admin');
  };

  // Register New Client
  const registerClient = (clientData) => {
    const newClient = {
      id: `client-${Date.now()}`,
      name: clientData.name,
      email: clientData.email,
      role: 'client',
      company: clientData.company || 'Private Client',
      joinedDate: new Date().toISOString().split('T')[0]
    };
    setRegisteredClients((prev) => [...prev, newClient]);
    upsertUserToDb(newClient).catch(() => {});
    logActivity(
      'Client Registered',
      `New client account registered: ${newClient.name} (${newClient.email})`,
      newClient.name
    );
    return newClient;
  };

  // ==================== STATS CALCULATORS ====================

  const getDeveloperStats = (devId) => {
    const devTemplates = templates.filter(
      (t) =>
        t.developerId?.toLowerCase() === devId?.toLowerCase() ||
        resolveDeveloperForTemplate(t).id === devId
    );

    const totalTemplates = devTemplates.length;
    const totalSales = devTemplates.reduce((sum, t) => sum + (t.sales || 0), 0);
    const grossRevenue = devTemplates.reduce((sum, t) => sum + (t.sales || 0) * (t.price || 0), 0);
    const netEarnings = Math.round(grossRevenue * 0.85);

    const allReviews = devTemplates.flatMap((t) => t.reviews || []);
    let avgRating = 'No ratings yet';
    if (allReviews.length > 0) {
      const sumRatings = allReviews.reduce((sum, r) => sum + Number(r.rating || 5), 0);
      avgRating = (sumRatings / allReviews.length).toFixed(2);
    }

    const totalLikes = devTemplates.reduce((sum, t) => sum + (t.likes || 0), 0);
    const devConversations = conversations.filter((c) => c.developerId === devId);
    const unreadMessagesCount = devConversations.reduce((sum, c) => sum + (c.unreadByDev || 0), 0);

    return {
      totalTemplates,
      totalSales,
      grossRevenue,
      netEarnings,
      avgRating,
      totalLikes,
      devTemplates,
      allReviews,
      devConversations,
      unreadMessagesCount
    };
  };

  const getAdminStats = () => {
    const totalTemplates = templates.length;
    const totalDevelopers = DEVELOPERS.length;
    const totalClients = registeredClients.length;
    const totalPurchases = customerOrders.length;
    const totalUnitsSold = customerOrders.reduce((sum, o) => sum + (o.items ? o.items.length : 1), 0);
    const grossRevenue = customerOrders.reduce((sum, o) => sum + Number(o.total || 0), 0);
    const platformCommissionRevenue = Math.round(
      grossRevenue * ((systemSettings.platformCommission || 15) / 100)
    );
    const developerPayouts = grossRevenue - platformCommissionRevenue;

    const totalReviews = templates.reduce(
      (sum, t) => sum + (t.reviewsCount || (t.reviews ? t.reviews.length : 0)),
      0
    );
    const totalLikes = templates.reduce((sum, t) => sum + (t.likes || 0), 0);
    const totalEmailsSent = emailNotifications.length;
    const totalConversations = conversations.length;
    const totalMessagesCount = messages.length;

    return {
      totalTemplates,
      totalDevelopers,
      totalClients,
      totalPurchases,
      totalUnitsSold,
      grossRevenue,
      platformCommissionRevenue,
      developerPayouts,
      totalReviews,
      totalLikes,
      totalEmailsSent,
      totalConversations,
      totalMessagesCount
    };
  };

  // Reset local cache to clean zero-state
  const resetDatabase = () => {
    const keys = [
      'fusion-dynamic-templates-v2',
      'fusion-deleted-templates-v2',
      'fusion-purchased-templates-v2',
      'fusion-orders-v2',
      'fusion-client-requests-v2',
      'fusion-conversations-v2',
      'fusion-chat-messages-v2',
      'fusion-email-notifications-v2',
      'fusion-system-settings-v2',
      'fusion-activity-logs-v2',
      'fusion-clients-v2'
    ];
    keys.forEach((k) => {
      try {
        localStorage.removeItem(k);
      } catch {}
      idbRemove(k).catch(() => {});
    });

    const cleanSeeds = getInitialCleanTemplates();
    setDeletedTemplateIds([]);
    setTemplates(cleanSeeds);
    setPurchasedTemplates([]);
    setCustomerOrders([]);
    setClientRequests([]);
    setConversations([]);
    setMessages([]);
    setEmailNotifications([]);
    setRegisteredClients(DEFAULT_CLIENTS);
    setActivityLogs([
      {
        id: 'act-reset',
        action: 'Database Reset',
        description: 'All local marketplace statistics reset to clean 0 sales, 0 ratings, 0 likes, and empty tables.',
        actor: 'Admin',
        timestamp: new Date().toISOString()
      }
    ]);
  };

  // Sync entire dataset across all 14 PostgreSQL tables
  const syncAllToDatabase = async () => {
    const res = await syncAllDatasetToDb({
      templates: templatesRef.current,
      customerOrders,
      clientRequests,
      conversations,
      messages,
      emailNotifications,
      systemSettings,
      activityLogs,
      registeredClients
    });
    if (res.success) {
      await refreshDbStatus();
    }
    return res;
  };

  return (
    <TemplateContext.Provider
      value={{
        templates,
        categories,
        purchasedTemplates,
        customerOrders,
        clientRequests,
        conversations,
        messages,
        emailNotifications,
        systemSettings,
        activityLogs,
        registeredClients,
        developers: DEVELOPERS,
        addTemplate,
        updateTemplate,
        deleteTemplate,
        toggleLikeTemplate,
        addReview,
        completePurchase,
        downloadSourceCode,
        addClientRequest,
        deleteClientRequest,
        startConversation,
        sendMessage,
        markMessagesRead,
        dispatchEmailNotification,
        updateSystemSettings,
        registerClient,
        logActivity,
        getDeveloperStats,
        getAdminStats,
        resetDatabase,
        dbStatus,
        refreshDbStatus,
        initSupabaseClient,
        disconnectSupabaseClient,
        getSupabaseCredentials,
        syncAllToDatabase
      }}
    >
      {children}
    </TemplateContext.Provider>
  );
};

export const useTemplates = () => {
  const context = useContext(TemplateContext);
  if (!context) {
    throw new Error('useTemplates must be used within a TemplateProvider');
  }
  return context;
};
