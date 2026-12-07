import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bot,
  X,
  Send,
  Sparkles,
  RefreshCw,
  Trash2,
  ExternalLink,
  Eye,
  Database,
  Code,
  Briefcase,
  ShieldCheck,
  ArrowRight,
  FolderOpen,
  Layers
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useCurrency } from '../context/CurrencyContext';
import { useTemplates } from '../context/TemplateContext';
import { generateRealTimeAiResponse, getRoleQuickPrompts } from '../utils/aiAssistantEngine';

// Safe inline markdown formatter (**bold** and `code`) without dangerouslySetInnerHTML
const renderFormattedLine = (line, keyPrefix) => {
  const tokens = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={`${keyPrefix}-${idx}`} className="font-bold text-gray-900 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={`${keyPrefix}-${idx}`}
          className="px-1.5 py-0.5 rounded bg-purple-100/80 dark:bg-purple-950 text-purple-700 dark:text-purple-300 font-mono text-[11px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={`${keyPrefix}-${idx}`}>{part}</React.Fragment>;
  });
};

const AiAssistantChatbot = () => {
  const navigate = useNavigate();
  const {
    currentUser,
    cartItems,
    bookmarks,
    setLivePreviewTemplate,
    isAiChatOpen,
    setIsAiChatOpen,
    aiPendingPrompt,
    clearAiPendingPrompt
  } = useCart();
  const { formatPrice } = useCurrency();
  const {
    templates,
    categories,
    developers,
    customerOrders,
    purchasedTemplates,
    clientRequests,
    conversations,
    messages,
    emailNotifications,
    systemSettings,
    activityLogs,
    registeredClients,
    dbStatus,
    refreshDbStatus,
    getDeveloperStats,
    getAdminStats
  } = useTemplates();

  const detectedRole =
    currentUser?.role === 'customer' ? 'client' : currentUser?.role || 'client';

  const [roleView, setRoleView] = useState(detectedRole);
  const [input, setInput] = useState('');
  const [isRefreshingDb, setIsRefreshingDb] = useState(false);
  const [chatHistory, setChatHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('fusion-ai-assistant-history');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return [];
  });

  const messagesEndRef = useRef(null);

  // Sync active role perspective automatically when user logs in / switches account
  useEffect(() => {
    setRoleView(detectedRole);
  }, [detectedRole]);

  // Seed initial live welcome message on first open if history is empty
  useEffect(() => {
    if (isAiChatOpen && chatHistory.length === 0) {
      const welcome = generateRealTimeAiResponse('hello', {
        role: roleView,
        currentUser,
        templates,
        categories,
        developers,
        customerOrders,
        purchasedTemplates,
        clientRequests,
        conversations,
        messages,
        emailNotifications,
        systemSettings,
        activityLogs,
        registeredClients,
        dbStatus,
        cartItems,
        bookmarks,
        formatPrice,
        getDeveloperStats,
        getAdminStats
      });
      setChatHistory([
        {
          id: 'ai-welcome',
          sender: 'ai',
          text: welcome.text,
          references: welcome.references,
          meta: welcome.meta,
          timestamp: new Date().toISOString()
        }
      ]);
    }
  }, [isAiChatOpen]);

  // Persist history cleanly
  useEffect(() => {
    try {
      localStorage.setItem('fusion-ai-assistant-history', JSON.stringify(chatHistory.slice(-40)));
    } catch {
      // Ignore quota
    }
  }, [chatHistory]);

  // Scroll to newest message
  useEffect(() => {
    if (isAiChatOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatHistory, isAiChatOpen]);

  const askQuestion = (questionText) => {
    const clean = String(questionText || '').trim();
    if (!clean) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: clean,
      timestamp: new Date().toISOString()
    };

    const reply = generateRealTimeAiResponse(clean, {
      role: roleView,
      currentUser,
      templates,
      categories,
      developers,
      customerOrders,
      purchasedTemplates,
      clientRequests,
      conversations,
      messages,
      emailNotifications,
      systemSettings,
      activityLogs,
      registeredClients,
      dbStatus,
      cartItems,
      bookmarks,
      formatPrice,
      getDeveloperStats,
      getAdminStats
    });

    const aiMsg = {
      id: `ai-${Date.now() + 1}`,
      sender: 'ai',
      text: reply.text,
      references: reply.references || [],
      meta: reply.meta,
      timestamp: new Date().toISOString()
    };

    setChatHistory((prev) => [...prev, userMsg, aiMsg]);
    setInput('');
  };

  // Auto-run pending prompt if triggered from HelpPage or another CTA
  useEffect(() => {
    if (isAiChatOpen && aiPendingPrompt) {
      const promptToAsk = aiPendingPrompt;
      clearAiPendingPrompt();
      askQuestion(promptToAsk);
    }
  }, [isAiChatOpen, aiPendingPrompt]);

  const handleSubmit = (e) => {
    e.preventDefault();
    askQuestion(input);
  };

  const handleRefreshLiveData = async () => {
    setIsRefreshingDb(true);
    await refreshDbStatus();
    setIsRefreshingDb(false);
  };

  const handleClearChat = () => {
    setChatHistory([]);
    try {
      localStorage.removeItem('fusion-ai-assistant-history');
    } catch {
      // Ignore
    }
  };

  const handleReferenceClick = (refItem) => {
    if (refItem.path) {
      navigate(refItem.path);
    }
  };

  const quickPrompts = getRoleQuickPrompts(roleView);

  const roleTabs = [
    { id: 'client', label: 'Client', icon: Briefcase },
    { id: 'developer', label: 'Developer', icon: Code },
    { id: 'admin', label: 'Admin', icon: ShieldCheck }
  ];

  return (
    <>
      {/* Floating Launch Button (Visible across all pages for Client, Developer & Admin) */}
      {!isAiChatOpen && (
        <button
          type="button"
          onClick={() => setIsAiChatOpen(true)}
          aria-label="Open Fusion AI Live Assistant"
          className="fixed bottom-5 right-5 z-40 group flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-gradient-to-r from-purple-600 via-indigo-600 to-violet-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-2xl shadow-purple-600/35 transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer border border-white/20"
        >
          <div className="relative">
            <Bot className="w-5 h-5" />
            <span
              className={`absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full border-2 border-purple-700 ${
                dbStatus?.connected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-300'
              }`}
            />
          </div>
          <div className="text-left hidden sm:block">
            <div className="text-xs font-extrabold leading-tight flex items-center gap-1">
              <span>Fusion AI Assistant</span>
              <Sparkles className="w-3 h-3 text-amber-300" />
            </div>
            <div className="text-[10px] text-purple-100 font-medium leading-tight">
              Live Data • {templates.length} templates
            </div>
          </div>
        </button>
      )}

      {/* Expanded Chatbot Drawer */}
      {isAiChatOpen && (
        <div className="fixed bottom-4 right-4 z-40 w-[94vw] sm:w-[430px] h-[600px] max-h-[84vh] bg-white dark:bg-navy-900 rounded-3xl shadow-2xl border border-purple-200 dark:border-gray-800 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200">
          {/* Header */}
          <div className="p-4 bg-gradient-to-r from-[#0F1221] via-[#1B1438] to-[#2B175A] text-white shrink-0 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-purple-500/25 border border-purple-400/40 flex items-center justify-center shrink-0">
                  <Bot className="w-5 h-5 text-purple-300" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold truncate flex items-center gap-1.5">
                    <span>Fusion AI Live Assistant</span>
                    <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  </h3>
                  <div className="flex items-center gap-1.5 text-[10px] text-purple-200">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        dbStatus?.connected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                      }`}
                    />
                    <span className="truncate">
                      {dbStatus?.connected ? 'Live PostgreSQL Synced' : 'Live Store Cache'} • {templates.length} templates
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleRefreshLiveData}
                  disabled={isRefreshingDb}
                  title="Refresh real-time database data"
                  className="p-1.5 rounded-lg hover:bg-white/10 text-purple-200 hover:text-white transition cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${isRefreshingDb ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={handleClearChat}
                  title="Clear conversation"
                  className="p-1.5 rounded-lg hover:bg-white/10 text-purple-200 hover:text-white transition cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setIsAiChatOpen(false)}
                  title="Close assistant"
                  className="p-1.5 rounded-lg hover:bg-white/10 text-purple-200 hover:text-white transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Role Selector Bar (Client | Developer | Admin) */}
            <div className="grid grid-cols-3 gap-1 bg-black/30 p-1 rounded-xl border border-white/10">
              {roleTabs.map((tab) => {
                const IconComp = tab.icon;
                const active = roleView === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setRoleView(tab.id)}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition cursor-pointer ${
                      active
                        ? 'bg-purple-600 text-white shadow-sm'
                        : 'text-purple-200/80 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    <IconComp className="w-3 h-3" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Messages Scroll Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/70 dark:bg-navy-950/60">
            {chatHistory.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${
                      isUser
                        ? 'bg-purple-600 text-white rounded-tr-none font-medium'
                        : 'bg-white dark:bg-navy-900 text-gray-800 dark:text-gray-200 border border-gray-200/80 dark:border-gray-800 rounded-tl-none space-y-1.5'
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                    ) : (
                      <div className="space-y-1">
                        {String(msg.text || '')
                          .split('\n')
                          .map((line, idx) => (
                            <p key={idx} className={line.trim() === '' ? 'h-1' : ''}>
                              {renderFormattedLine(line, `${msg.id}-${idx}`)}
                            </p>
                          ))}
                      </div>
                    )}

                    {/* Clickable Real-Time References */}
                    {!isUser && Array.isArray(msg.references) && msg.references.length > 0 && (
                      <div className="pt-2 mt-2 border-t border-gray-100 dark:border-gray-800 space-y-1.5">
                        <span className="text-[10px] font-black uppercase tracking-wider text-purple-600 dark:text-purple-400 block">
                          Live References
                        </span>
                        <div className="space-y-1.5">
                          {msg.references.map((refItem, idx) => {
                            if (refItem.type === 'template' && refItem.template) {
                              return (
                                <div
                                  key={`${msg.id}-ref-${idx}`}
                                  className="p-2 rounded-xl bg-purple-50/70 dark:bg-navy-950 border border-purple-200/70 dark:border-gray-800 flex items-center justify-between gap-2"
                                >
                                  <button
                                    type="button"
                                    onClick={() => handleReferenceClick(refItem)}
                                    className="text-left min-w-0 flex-1 group cursor-pointer"
                                  >
                                    <div className="text-[11px] font-bold text-gray-900 dark:text-white group-hover:text-purple-600 truncate">
                                      {refItem.label}
                                    </div>
                                    <div className="text-[10px] text-gray-500 dark:text-gray-400 truncate">
                                      {refItem.subtitle}
                                    </div>
                                  </button>
                                  <div className="flex items-center gap-1 shrink-0">
                                    {refItem.template.demoUrl && (
                                      <button
                                        type="button"
                                        onClick={() => setLivePreviewTemplate(refItem.template)}
                                        className="p-1.5 rounded-lg bg-white dark:bg-navy-900 text-purple-600 border border-purple-200 dark:border-gray-700 hover:bg-purple-600 hover:text-white transition cursor-pointer"
                                        title="Open Live Demo"
                                      >
                                        <Eye className="w-3 h-3" />
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => handleReferenceClick(refItem)}
                                      className="p-1.5 rounded-lg bg-purple-600 text-white hover:bg-purple-700 transition cursor-pointer"
                                      title="View Template Details"
                                    >
                                      <ExternalLink className="w-3 h-3" />
                                    </button>
                                  </div>
                                </div>
                              );
                            }

                            return (
                              <button
                                key={`${msg.id}-ref-${idx}`}
                                type="button"
                                onClick={() => handleReferenceClick(refItem)}
                                className="w-full px-2.5 py-1.5 rounded-xl bg-gray-50 dark:bg-navy-950 hover:bg-purple-50 dark:hover:bg-purple-950/40 border border-gray-200 dark:border-gray-800 hover:border-purple-300 flex items-center justify-between gap-2 text-left transition cursor-pointer group"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  {refItem.type === 'category' ? (
                                    <Layers className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                                  ) : (
                                    <FolderOpen className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                  )}
                                  <div className="min-w-0">
                                    <div className="text-[11px] font-bold text-gray-800 dark:text-gray-200 group-hover:text-purple-600 truncate">
                                      {refItem.label}
                                    </div>
                                    {refItem.subtitle && (
                                      <div className="text-[10px] text-gray-400 truncate">
                                        {refItem.subtitle}
                                      </div>
                                    )}
                                  </div>
                                </div>
                                <ArrowRight className="w-3.5 h-3.5 text-gray-400 group-hover:text-purple-600 shrink-0" />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Real-Time Data Source Footer */}
                    {!isUser && msg.meta && (
                      <div className="pt-1.5 text-[10px] text-gray-400 flex items-center gap-1">
                        <Database className="w-2.5 h-2.5 text-emerald-500" />
                        <span>{msg.meta}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggested Questions */}
          <div className="px-3 py-2 bg-white dark:bg-navy-900 border-t border-gray-100 dark:border-gray-800 flex items-center gap-1.5 overflow-x-auto scrollbar-none shrink-0">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => askQuestion(prompt)}
                className="px-2.5 py-1 rounded-full bg-purple-50 dark:bg-purple-950/60 hover:bg-purple-600 hover:text-white text-purple-700 dark:text-purple-300 border border-purple-200/80 dark:border-purple-800 text-[10px] font-bold whitespace-nowrap transition cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Message Input */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-white dark:bg-navy-900 border-t border-gray-100 dark:border-gray-800 flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Ask live ${roleView} question (e.g. Agriculture, orders, DB)...`}
              className="flex-1 px-3.5 py-2.5 bg-gray-50 dark:bg-navy-950 border border-gray-200 dark:border-gray-800 rounded-xl text-xs font-medium text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className="p-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:opacity-40 text-white shadow-md transition cursor-pointer active:scale-95"
              title="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};

export default AiAssistantChatbot;

