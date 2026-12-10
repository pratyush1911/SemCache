/* eslint-disable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps, react-hooks/static-components */
import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
axios.defaults.baseURL = import.meta.env.PROD
  ? "https://semcache.onrender.com"
  : "";
import AuthScreen from "./AuthScreen";
import { getIdToken, observeAuthState, logout } from "./auth";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import "highlight.js/styles/github-dark.css";
import SemCacheLogo from "./SemCacheLogo";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Check,
  ChevronDown,
  CircleDollarSign,
  Copy,
  Database,
  FolderPlus,
  LayoutDashboard,
  MessageCircle,
  MessageSquare,
  Moon,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sun,
  Trash2,
  X,
  Zap,
  LogOut,
} from "lucide-react";

const QUOTES = [
  ["The best way to predict the future is to invent it.", "Alan Kay"],
  ["Simplicity is prerequisite for reliability.", "Edsger W. Dijkstra"],
  [
    "Any sufficiently advanced technology is indistinguishable from magic.",
    "Arthur C. Clarke",
  ],
  [
    "The art challenges the technology, and the technology inspires the art.",
    "John Lasseter",
  ],
  [
    "The question of whether a computer can think is no more interesting than whether a submarine can swim.",
    "Edsger W. Dijkstra",
  ],
];

function CodeBlock({ children }) {
  const [copied, setCopied] = useState(false);
  const node = Array.isArray(children) ? children[0] : children;
  const code = String(node?.props?.children ?? "").replace(/\n$/, "");
  const language =
    node?.props?.className?.match(/language-([\w+#-]+)/)?.[1] || "code";

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (error) {
      console.error("Code copy failed:", error);
    }
  }

  return (
    <div className="my-6 overflow-hidden border border-stone-800 bg-[#181716]">
      <div className="flex h-10 items-center justify-between border-b border-stone-700 bg-[#23211e] px-4">
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-stone-400">
          {language}
        </span>
        <button
          type="button"
          onClick={copyCode}
          className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-stone-400 hover:text-stone-100"
        >
          {copied ? <Check size={13} /> : <Copy size={13} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="max-w-full overflow-x-auto p-5 text-[13px] leading-7">
        {children}
      </pre>
    </div>
  );
}

const markdownComponents = {
  p: ({ children }) => (
    <p className="mb-5 last:mb-0 text-[15px] leading-8 text-stone-700">
      {children}
    </p>
  ),
  h1: ({ children }) => (
    <h1 className="mb-4 mt-9 font-serif text-3xl font-medium tracking-[-0.03em] text-stone-950">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="mb-3 mt-8 font-serif text-2xl font-medium tracking-[-0.025em] text-stone-950">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="mb-3 mt-7 text-base font-semibold text-stone-900">
      {children}
    </h3>
  ),
  ul: ({ children }) => (
    <ul className="mb-5 list-disc space-y-2 pl-6">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="mb-5 list-decimal space-y-2 pl-6">{children}</ol>
  ),
  li: ({ children }) => (
    <li className="pl-1 text-[15px] leading-7 text-stone-700">{children}</li>
  ),
  blockquote: ({ children }) => (
    <blockquote className="my-6 border-l-2 border-[#c85b3c] pl-5 font-serif text-xl leading-8 text-stone-700">
      {children}
    </blockquote>
  ),
  pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
  code: ({ className, children, ...props }) => (
    <code
      className={
        className
          ? className + " text-[13px]"
          : "rounded bg-stone-200/80 px-1.5 py-0.5 font-mono text-[0.85em] text-stone-800"
      }
      {...props}
    >
      {children}
    </code>
  ),
  a: ({ children, href }) => (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="text-[#a94328] underline underline-offset-4"
    >
      {children}
    </a>
  ),
};

function Metric({ label, value, detail, icon: Icon, dark }) {
  return (
    <article
      className={
        "min-h-[158px] border p-5 md:p-6 " +
        (dark
          ? "border-stone-900 bg-stone-900 text-stone-50"
          : "border-stone-200 bg-[#fdfcf9] text-stone-900")
      }
    >
      <div className="flex items-start justify-between">
        <p
          className={
            "font-mono text-[10px] uppercase tracking-[0.14em] " +
            (dark ? "text-stone-400" : "text-stone-500")
          }
        >
          {label}
        </p>
        <Icon
          size={17}
          className={dark ? "text-[#d9957c]" : "text-[#aa472d]"}
        />
      </div>
      <p className="mt-7 font-serif text-4xl tracking-[-0.055em] md:text-[42px]">
        {value}
      </p>
      <p
        className={
          "mt-3 text-xs leading-5 " +
          (dark ? "text-stone-400" : "text-stone-500")
        }
      >
        {detail}
      </p>
    </article>
  );
}

function TrendChart({ data, detailed = false }) {
  return (
    <div className={detailed ? "mt-8 h-[360px] w-full" : "mt-7 h-80 w-full"}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data}
          margin={{ top: 10, right: 10, left: -18, bottom: 0 }}
        >
          <CartesianGrid vertical={false} stroke="#ddd7cc" />
          <XAxis
            dataKey="hour"
            stroke="#8a8278"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 10, fontFamily: "ui-monospace" }}
            minTickGap={32}
          />
          <YAxis
            stroke="#8a8278"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 10, fontFamily: "ui-monospace" }}
            allowDecimals={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#1c1917",
              border: "none",
              borderRadius: 0,
              color: "#f5f5f4",
              fontSize: 12,
            }}
          />
          <Legend wrapperStyle={{ fontSize: 11, paddingTop: 16 }} />

          {detailed && (
            <Line
              type="monotone"
              dataKey="total_requests"
              name="Total requests"
              stroke="#1c1917"
              strokeWidth={2}
              dot={false}
            />
          )}

          <Line
            type="monotone"
            dataKey="cache_hits"
            name="Cache hits"
            stroke="#a94328"
            strokeWidth={2.2}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="cache_misses"
            name="Cache misses"
            stroke="#857a6c"
            strokeWidth={1.8}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function App() {
  // Firebase authentication
  const [user, setUser] = useState(null);

  const [page, setPage] = useState("playground");
  const [theme, setTheme] = useState(
    () => window.localStorage.getItem("semcache-ui-theme") || "light",
  );

  const [namespace, setNamespace] = useState("");
  const [namespaces, setNamespaces] = useState([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newNamespace, setNewNamespace] = useState("");
  const [creating, setCreating] = useState(false);

  const [analytics, setAnalytics] = useState(null);
  const [trend, setTrend] = useState([]);
  const [entries, setEntries] = useState([]);
  const [search, setSearch] = useState("");

  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [loadingConversationId, setLoadingConversationId] = useState(null);

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState("");
  const [copiedMessageId, setCopiedMessageId] = useState(null);

  const [quoteIndex, setQuoteIndex] = useState(() =>
    Math.floor(Math.random() * QUOTES.length),
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const textareaRef = useRef(null);
  const messagesEndRef = useRef(null);

  const activeConversation = conversations.find(
    (item) => item.id === activeConversationId,
  );

  const messages = activeConversation?.messages || [];
  const isLoadingActiveConversation =
    activeConversationId !== null &&
    loadingConversationId === activeConversationId;

  async function fetchNamespaces() {
    try {
      const response = await axios.get(
        "/api/namespaces",
        await getAuthenticatedConfig(),
      );
      const list = response.data.namespaces || [];

      setNamespaces(list);

      setNamespace((current) =>
        current && list.includes(current) ? current : list[0] || "",
      );
    } catch (err) {
      console.error(err);
      setError("Failed to load namespaces.");
    }
  }

  async function getAuthenticatedConfig() {
    const token = await getIdToken();
    return { headers: { Authorization: "Bearer " + token } };
  }

  async function fetchConversations() {
    try {
      const response = await axios.get(
        "/api/conversations",
        await getAuthenticatedConfig(),
      );
      const list = (response.data.conversations || []).map((conversation) => ({
        ...conversation,
        id: String(conversation.id),
        messages: [],
        messagesLoaded: false,
      }));

      setConversations(list);
      setActiveConversationId(null);
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.error || "Failed to load conversation history.",
      );
    }
  }

  async function fetchDashboardData() {
    if (!namespace) return;

    try {
      setError("");

      const authConfig = await getAuthenticatedConfig();

      const [analyticsResponse, trendResponse] = await Promise.all([
        axios.get(
          "/api/analytics/" + encodeURIComponent(namespace),
          authConfig,
        ),
        axios.get(
          "/api/analytics/" + encodeURIComponent(namespace) + "/trend",
          authConfig,
        ),
      ]);

      setAnalytics(analyticsResponse.data.analytics);

      setTrend(
        (trendResponse.data.trend || []).map((item) => ({
          ...item,
          hour: new Date(item.hour).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          }),
          total_requests: Number(item.total_requests),
          cache_hits: Number(item.cache_hits),
          cache_misses: Number(item.cache_misses),
        })),
      );
    } catch (err) {
      console.error(err);
      setError("Failed to load analytics.");
    }
  }

  async function fetchEntries() {
    if (!namespace) return;

    try {
      setError("");

      const response = await axios.get(
        "/api/cache/" + encodeURIComponent(namespace),
        await getAuthenticatedConfig(),
      );

      setEntries(response.data.entries || []);
    } catch (err) {
      console.error(err);
      setError("Failed to load cached entries.");
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Are you sure you want to delete this cache entry?"))
      return;

    try {
      await axios.delete(
        "/api/cache/" + encodeURIComponent(namespace) + "/" + id,
        await getAuthenticatedConfig(),
      );

      setEntries((current) =>
        current.filter((entry) => String(entry.id) !== String(id)),
      );

      setSuccess("Cache entry deleted successfully.");
      fetchDashboardData();
    } catch (err) {
      console.error(err);
      setError("Failed to delete cache entry.");
    }
  }

  async function handleCreateNamespace(e) {
    e.preventDefault();

    const name = newNamespace.trim();

    if (!/^[a-zA-Z0-9_-]{2,50}$/.test(name))
      return setError("Use 2-50 letters, numbers, hyphens or underscores.");

    if (namespaces.includes(name))
      return setError("This namespace already exists.");

    try {
      setCreating(true);
      setError("");
      setSuccess("");

      await axios.post(
        "/api/namespaces",
        { namespace: name },
        await getAuthenticatedConfig(),
      );

      setNewNamespace("");
      setShowCreateForm(false);

      await fetchNamespaces();

      setNamespace(name);
      setAnalytics(null);
      setTrend([]);
      setEntries([]);

      setSuccess('Namespace "' + name + '" created successfully.');
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || "Failed to create namespace.");
    } finally {
      setCreating(false);
    }
  }

  async function handleDeleteNamespace() {
    if (!namespace) return;

    const target = namespace;

    if (
      !window.confirm(
        'Delete "' +
          target +
          '" and ALL its cached entries and analytics? This cannot be undone.',
      )
    )
      return;

    try {
      setError("");
      setSuccess("");

      await axios.delete(
        "/api/namespaces/" + encodeURIComponent(target),
        await getAuthenticatedConfig(),
      );

      setAnalytics(null);
      setTrend([]);
      setEntries([]);

      await fetchNamespaces();

      setSuccess('Namespace "' + target + '" deleted successfully.');
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || "Failed to delete namespace.");
    }
  }

  async function createConversationRecord() {
    const response = await axios.post(
      "/api/conversations",
      {},
      await getAuthenticatedConfig(),
    );
    const conversation = response.data.conversation;

    return {
      ...conversation,
      id: String(conversation.id),
      messages: [],
      messagesLoaded: true,
    };
  }

  async function createConversation() {
    try {
      const conversation = await createConversationRecord();
      setConversations((current) => [conversation, ...current]);
      setActiveConversationId(conversation.id);
      setPage("playground");
      setChatError("");
      setInput("");

      setQuoteIndex(
        (current) =>
          (current + 1 + Math.floor(Math.random() * (QUOTES.length - 1))) %
          QUOTES.length,
      );

      setTimeout(() => textareaRef.current?.focus(), 0);
    } catch (err) {
      console.error(err);
      setChatError(
        err.response?.data?.error || "Could not create a conversation.",
      );
    }
  }

  function updateConversation(id, updater) {
    setConversations((current) =>
      current.map((item) => (item.id === id ? updater(item) : item)),
    );
  }

  async function openConversation(conversationId) {
    const id = String(conversationId);
    const conversation = conversations.find((item) => item.id === id);

    setActiveConversationId(id);
    setPage("playground");
    setChatError("");

    if (!conversation || conversation.messagesLoaded) return;

    setLoadingConversationId(id);

    try {
      const response = await axios.get(
        "/api/conversations/" + encodeURIComponent(id) + "/messages",
        await getAuthenticatedConfig(),
      );
      const loadedMessages = response.data.messages || [];

      updateConversation(id, (item) => ({
        ...item,
        messages: loadedMessages,
        messagesLoaded: true,
      }));
    } catch (err) {
      console.error(err);
      setChatError(
        err.response?.data?.error || "Could not load conversation history.",
      );
    } finally {
      setLoadingConversationId((current) => (current === id ? null : current));
    }
  }

  async function handleSendMessage(e) {
    e?.preventDefault();

    const question = input.trim();

    if (!question || sending) return;
    if (isLoadingActiveConversation) return;

    if (!namespace)
      return setChatError(
        "Create or select a namespace before asking a question.",
      );

    let conversationId = activeConversationId;
    setInput("");
    setChatError("");
    setSending(true);

    const startedAt = performance.now();

    try {
      const authConfig = await getAuthenticatedConfig();

      if (!conversationId) {
        const conversation = await createConversationRecord();
        conversationId = conversation.id;
        setConversations((current) => [
          conversation,
          ...current.filter((item) => item.id !== conversationId),
        ]);
        setActiveConversationId(conversationId);
      }

      const userResponse = await axios.post(
        "/api/conversations/" +
          encodeURIComponent(conversationId) +
          "/messages",
        { role: "user", content: question },
        authConfig,
      );
      const userMessage = userResponse.data.message;

      updateConversation(conversationId, (item) => ({
        ...item,
        title: userResponse.data.title || item.title,
        messagesLoaded: true,
        messages: [...item.messages, userMessage],
      }));

      const response = await axios.post(
        "/api/cache/query",
        {
          question,
          namespace,
          conversationId,
          currentUserMessageId: String(userMessage.id),
        },
        authConfig,
      );

      const result = response.data || {};

      const cacheHit = Boolean(
        result.cacheHit ?? result.cache_hit ?? result.hit ?? false,
      );

      const assistantMessage = {
        id: "pending-" + Date.now() + "-assistant",
        role: "assistant",
        content: result.answer ?? "The server returned an empty answer.",
        cacheHit,
        similarity:
          result.similarity ??
          result.similarityScore ??
          result.similarity_score ??
          null,
        matchedQuestion:
          result.matchedQuestion ?? result.matched_question ?? null,
        responseTime:
          result.responseTimeMs ??
          result.responseTime ??
          result.response_time_ms ??
          result.durationMs ??
          Math.round(performance.now() - startedAt),
        llmCalled: result.llmCalled ?? result.llm_called ?? !cacheHit,
        createdAt: new Date().toISOString(),
      };

      updateConversation(conversationId, (conversation) => ({
        ...conversation,
        messages: [...conversation.messages, assistantMessage],
      }));

      try {
        const savedResponse = await axios.post(
          "/api/conversations/" +
            encodeURIComponent(conversationId) +
            "/messages",
          {
            role: "assistant",
            content: assistantMessage.content,
            cacheHit: assistantMessage.cacheHit,
            similarity: assistantMessage.similarity,
            matchedQuestion: assistantMessage.matchedQuestion,
            responseTime: assistantMessage.responseTime,
            llmCalled: assistantMessage.llmCalled,
          },
          authConfig,
        );
        const storedMessage = savedResponse.data.message;

        updateConversation(conversationId, (item) => ({
          ...item,
          messages: item.messages.map((message) =>
            message.id === assistantMessage.id ? storedMessage : message,
          ),
        }));
      } catch (err) {
        console.error(err);
        setChatError(
          "Response received, but conversation history could not be saved.",
        );
      }

      fetchDashboardData();

      if (page === "cache") fetchEntries();
    } catch (err) {
      console.error(err);

      setChatError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          "Could not get a response from SemCache. Check that the backend is running.",
      );
    } finally {
      setSending(false);

      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
        textareaRef.current?.focus();
      }, 50);
    }
  }

  function handleComposerKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  }

  async function copyMessage(message) {
    try {
      await navigator.clipboard.writeText(message.content);

      setCopiedMessageId(message.id);
      setTimeout(() => setCopiedMessageId(null), 1500);
    } catch (err) {
      console.error("Clipboard copy failed:", err);
    }
  }

  // Firebase: listen for login and logout events.
  useEffect(() => {
    const unsubscribe = observeAuthState(async (currentUser) => {
      setUser(currentUser);

      if (currentUser) {
        setLoading(true);
        setError("");
        setConversations([]);
        setActiveConversationId(null);

        try {
          await Promise.all([fetchNamespaces(), fetchConversations()]);
        } finally {
          setLoading(false);
        }
      } else {
        // Clear application state when the user signs out.
        setConversations([]);
        setActiveConversationId(null);
        setLoadingConversationId(null);
        setNamespaces([]);
        setNamespace("");
        setAnalytics(null);
        setTrend([]);
        setEntries([]);
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!namespace) return;

    setAnalytics(null);
    setTrend([]);
    setEntries([]);

    fetchDashboardData();

    if (page === "cache") fetchEntries();
  }, [namespace, page]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, sending]);

  useEffect(() => {
    window.localStorage.setItem("semcache-ui-theme", theme);
  }, [theme]);

  const filteredEntries = useMemo(
    () =>
      entries.filter((entry) =>
        entry.question.toLowerCase().includes(search.toLowerCase()),
      ),
    [entries, search],
  );

  const total = Number(analytics?.total_requests || 0);
  const hits = Number(analytics?.cache_hits || 0);
  const misses = Number(analytics?.cache_misses || 0);
  const hitRate = Number(analytics?.hit_rate_percentage || 0);

  const averageResponse = analytics?.avg_response_time_ms
    ? Math.round(Number(analytics.avg_response_time_ms)) + " ms"
    : "—";

  const quote = QUOTES[quoteIndex];

  const nav = [
    ["playground", "Playground", MessageSquare],
    ["overview", "Dashboard", LayoutDashboard],
    ["analytics", "Analytics", BarChart3],
    ["cache", "Cache management", Database],
  ];

  const heading = {
    playground: [null, activeConversation?.title || "Playground"],
    overview: ["Performance overview", "Cache intelligence"],
    analytics: ["Performance telemetry", "Analytics"],
    cache: ["Semantic store", "Cache management"],
  };

  function Navigation() {
    return nav.map(([id, label, Icon]) => (
      <button
        key={id}
        onClick={() => setPage(id)}
        className={
          "flex items-center gap-3 px-3 py-2.5 text-left text-sm transition " +
          (page === id
            ? "bg-stone-900 text-stone-50"
            : "text-stone-600 hover:bg-stone-200 hover:text-stone-950")
        }
      >
        <Icon size={16} />
        {label}
      </button>
    ));
  }

  // Loading screen while Firebase checks the current session.
  if (loading)
    return (
      <div className="grid h-dvh place-items-center bg-[#f4f1eb]">
        <div className="flex items-center gap-3 text-stone-500">
          <SemCacheLogo compact iconSize={28} />
          <span className="font-mono text-[10px] uppercase tracking-[0.16em]">
            Loading workspace
          </span>
        </div>
      </div>
    );

  // Show the authentication screen when nobody is signed in.
  if (!user) {
    return <AuthScreen />;
  }

  return (
    <div
      className="h-dvh w-full overflow-hidden bg-[#f4f1eb] text-stone-900"
      data-ui={theme}
    >
      {showCreateForm && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-stone-950/35 p-5 backdrop-blur-[2px]">
          <form
            onSubmit={handleCreateNamespace}
            className="w-full max-w-lg border border-stone-900 bg-[#fdfcf9] p-6 shadow-[10px_10px_0_0_#292524] md:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#a94328]">
                  New environment
                </p>
                <h3 className="mt-3 font-serif text-3xl tracking-[-0.04em]">
                  Create a namespace
                </h3>
                <p className="mt-2 text-sm leading-6 text-stone-500">
                  Namespaces isolate cache records and performance telemetry.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="grid h-9 w-9 place-items-center border border-stone-300 text-stone-500 hover:border-stone-900 hover:text-stone-900"
              >
                <X size={17} />
              </button>
            </div>

            <label className="mt-8 block font-mono text-[10px] uppercase tracking-[0.14em] text-stone-600">
              Namespace name
            </label>

            <input
              autoFocus
              value={newNamespace}
              onChange={(e) => setNewNamespace(e.target.value)}
              placeholder="e.g. customer-support"
              className="mt-3 w-full border-b border-stone-400 bg-transparent px-0 py-3 text-lg outline-none placeholder:text-stone-400 focus:border-stone-950"
            />

            <p className="mt-2 text-xs text-stone-500">
              2–50 letters, numbers, hyphens, or underscores.
            </p>

            <div className="mt-9 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowCreateForm(false);
                  setNewNamespace("");
                  setError("");
                }}
                className="px-4 py-3 text-sm text-stone-600 hover:text-stone-950"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={creating}
                className="inline-flex items-center gap-2 bg-stone-900 px-5 py-3 text-sm font-medium text-stone-50 hover:bg-[#a94328] disabled:opacity-50"
              >
                <Plus size={16} />
                {creating ? "Creating..." : "Create namespace"}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="flex h-full min-h-0">
        <aside className="hidden h-dvh w-[268px] shrink-0 flex-col border-r border-stone-300 bg-[#eae5db] md:flex">
          <div className="border-b border-stone-300 px-6 py-7">
            <button
              onClick={() => setPage("playground")}
              className="flex items-center text-left"
            >
              <span>
                <SemCacheLogo
                  iconSize={38}
                  wordmarkClassName="font-serif text-[25px] leading-none tracking-[-0.055em]"
                />
                <span className="mt-1 block pl-[47px] font-mono text-[9px] uppercase tracking-[0.15em] text-stone-500">
                  Semantic infrastructure
                </span>
              </span>
            </button>

            <button
              onClick={createConversation}
              className="mt-8 flex w-full items-center justify-between border border-stone-900 px-3 py-3 text-left text-sm font-medium hover:bg-stone-900 hover:text-stone-50"
            >
              <span className="flex items-center gap-2">
                <Plus size={16} />
                New conversation
              </span>
              <ArrowUpRight size={14} className="text-stone-500" />
            </button>
          </div>

          <nav className="px-4 py-5">
            <p className="px-2 font-mono text-[9px] uppercase tracking-[0.16em] text-stone-500">
              Workspace
            </p>
            <div className="mt-3 flex flex-col gap-1">
              <Navigation />
            </div>
          </nav>

          <div className="min-h-0 flex-1 border-t border-stone-300 px-4 py-5">
            <div className="flex items-center justify-between px-2">
              <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-stone-500">
                Recent conversations
              </p>
              <span className="font-mono text-[10px] text-stone-500">
                {conversations.length}
              </span>
            </div>

            <div className="mt-3 max-h-[30vh] space-y-1 overflow-y-auto pr-1">
              {conversations.length > 0 &&
                conversations.map((conversation) => (
                  <button
                    key={conversation.id}
                    onClick={() => openConversation(conversation.id)}
                    className={
                      "flex w-full items-center gap-2 border-l-2 px-2.5 py-2 text-left text-xs " +
                      (activeConversationId === conversation.id
                        ? "border-[#b34e33] bg-stone-200 text-stone-950"
                        : "border-transparent text-stone-500 hover:border-stone-400 hover:text-stone-900")
                    }
                  >
                    <MessageCircle size={13} />
                    <span className="truncate">{conversation.title}</span>
                  </button>
                ))}
            </div>
          </div>

          {/* User profile and Firebase logout */}
          <div className="border-t border-stone-300 px-5 py-5">
            <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-stone-500">
              Active namespace
            </p>

            <div className="mt-2 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#aa472d]" />
              <p className="truncate font-mono text-xs text-stone-700">
                {namespace || "None selected"}
              </p>
            </div>

            <div className="mt-5 border-t border-stone-300 pt-4">
              <p className="truncate text-xs font-medium text-stone-800">
                {user?.displayName || user?.email}
              </p>

              <button
                onClick={async () => {
                  try {
                    await logout();
                  } catch (err) {
                    console.error("Logout failed:", err);
                    setError("Failed to log out. Please try again.");
                  }
                }}
                className="mt-3 flex items-center gap-2 text-xs text-stone-500 transition hover:text-[#a94328]"
              >
                <LogOut size={14} />
                Sign out
              </button>
            </div>
          </div>
        </aside>

        <main className="flex h-dvh min-w-0 flex-1 flex-col overflow-hidden">
          <header className="shrink-0 border-b border-stone-300 bg-[#f4f1eb] px-5 py-4 md:px-9 md:py-5">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
              <div className="flex min-w-0 items-center gap-3">
                <SemCacheLogo compact iconSize={30} className="md:hidden" />
                <div className="min-w-0">
                  {heading[page][0] && (
                    <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#a94328]">
                      {heading[page][0]}
                    </p>
                  )}
                  <h2 className="truncate font-serif text-2xl leading-none tracking-[-0.045em] md:text-[28px]">
                    {heading[page][1]}
                  </h2>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <select
                    value={namespace}
                    onChange={(e) => {
                      setNamespace(e.target.value);
                      setAnalytics(null);
                      setTrend([]);
                      setEntries([]);
                      setError("");
                      setSuccess("");
                    }}
                    className="appearance-none border border-stone-400 bg-[#fdfcf9] py-2.5 pl-3 pr-9 font-mono text-[11px] text-stone-700 outline-none focus:border-stone-950"
                  >
                    {namespaces.length === 0 && (
                      <option value="">No namespaces</option>
                    )}

                    {namespaces.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>

                  <ChevronDown
                    size={14}
                    className="pointer-events-none absolute right-3 top-3 text-stone-500"
                  />
                </div>

                <button
                  onClick={() => {
                    setError("");
                    setSuccess("");
                    setShowCreateForm(true);
                  }}
                  className="inline-flex items-center gap-2 border border-stone-900 bg-stone-900 px-3 py-2.5 text-xs font-medium text-stone-50 hover:bg-[#a94328]"
                >
                  <Plus size={14} />
                  Namespace
                </button>

                {page !== "playground" && (
                  <button
                    onClick={() => {
                      fetchDashboardData();
                      if (page === "cache") fetchEntries();
                    }}
                    className="inline-flex items-center gap-2 border border-stone-400 px-3 py-2.5 text-xs font-medium text-stone-700 hover:border-stone-900"
                  >
                    <RefreshCw size={14} />
                    Refresh
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    setTheme((current) =>
                      current === "light" ? "dark" : "light",
                    )
                  }
                  aria-label={
                    theme === "light"
                      ? "Switch to dark UI"
                      : "Switch to light UI"
                  }
                  aria-pressed={theme === "dark"}
                  className="theme-switch inline-flex h-10 w-10 items-center justify-center border border-stone-400 bg-[#fdfcf9] text-stone-700 transition hover:border-stone-900 hover:text-stone-950"
                >
                  {theme === "light" ? <Moon size={15} /> : <Sun size={15} />}
                </button>
              </div>
            </div>
          </header>

          <nav className="flex shrink-0 overflow-x-auto border-b border-stone-300 bg-[#eae5db] px-3 py-2 md:hidden">
            <Navigation />
          </nav>

          {(error || success) && (
            <div className="shrink-0 border-b border-stone-300 bg-[#f4f1eb] px-5 py-3 md:px-9">
              {error && (
                <div className="flex items-center justify-between border-l-2 border-[#b1271c] bg-[#f5dfd8] px-3 py-2 text-sm text-[#7d251b]">
                  <span>{error}</span>
                  <button onClick={() => setError("")}>
                    <X size={16} />
                  </button>
                </div>
              )}

              {success && (
                <div className="flex items-center justify-between border-l-2 border-[#507641] bg-[#e5eedf] px-3 py-2 text-sm text-[#34522b]">
                  <span>{success}</span>
                  <button onClick={() => setSuccess("")}>
                    <X size={16} />
                  </button>
                </div>
              )}
            </div>
          )}

          {!namespace ? (
            <section className="grid min-h-0 flex-1 place-items-center overflow-y-auto p-6">
              <div className="max-w-md border-l-2 border-[#a94328] py-3 pl-6">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#a94328]">
                  Workspace setup
                </p>

                <h3 className="mt-3 font-serif text-4xl tracking-[-0.05em]">
                  Start with a namespace.
                </h3>

                <p className="mt-4 text-sm leading-7 text-stone-600">
                  Namespaces keep semantic cache records, queries, and analytics
                  separate.
                </p>

                <button
                  onClick={() => setShowCreateForm(true)}
                  className="mt-7 inline-flex items-center gap-2 bg-stone-900 px-4 py-3 text-sm font-medium text-stone-50 hover:bg-[#a94328]"
                >
                  <FolderPlus size={16} />
                  Create namespace
                </button>
              </div>
            </section>
          ) : page === "playground" ? (
            <section className="flex min-h-0 flex-1 flex-col overflow-hidden">
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                {isLoadingActiveConversation ? (
                  <div className="grid h-full min-h-[260px] place-items-center text-sm text-stone-500">
                    Loading conversation history…
                  </div>
                ) : messages.length === 0 ? (
                  <div className="relative grid h-full min-h-[260px] place-items-center px-6 py-8">
                    <div className="max-w-4xl text-center">
                      <blockquote
                        aria-live="polite"
                        className="font-serif text-[34px] leading-[1.08] tracking-[-0.05em] text-stone-900 sm:text-[42px] md:text-[54px]"
                      >
                        “{quote[0]}”
                      </blockquote>
                      <p className="mt-5 text-sm text-stone-500">{quote[1]}</p>
                    </div>
                    <div
                      role="group"
                      aria-label="Example prompts"
                      className="absolute inset-x-3 bottom-2 mx-auto flex max-w-4xl items-center justify-center gap-5 overflow-x-auto px-2"
                    >
                      {[
                        "When will I receive my refund?",
                        "How can I reset my account password?",
                        "What are your customer support hours?",
                        "How do I track my order?",
                      ].map((suggestion) => (
                        <button
                          key={suggestion}
                          onClick={() => {
                            setInput(suggestion);
                            textareaRef.current?.focus();
                          }}
                          className="shrink-0 border-b border-transparent py-2 text-left text-[11px] text-stone-500 transition-colors hover:border-stone-400 hover:text-stone-900 sm:text-xs"
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="mx-auto max-w-3xl px-6 py-10 md:px-10 md:py-14">
                    <div className="space-y-9 md:space-y-11">
                      {messages.map((message) => (
                        <article key={message.id} className="min-w-0">
                          <div className="mb-3 flex items-center justify-between">
                            <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-stone-500">
                              {message.role === "user" ? "You" : "SemCache"}
                            </p>

                            {message.role === "assistant" && (
                              <button
                                onClick={() => copyMessage(message)}
                                className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.1em] text-stone-400 hover:text-stone-900"
                              >
                                {copiedMessageId === message.id ? (
                                  <Check size={13} />
                                ) : (
                                  <Copy size={13} />
                                )}

                                {copiedMessageId === message.id
                                  ? "Copied"
                                  : "Copy"}
                              </button>
                            )}
                          </div>

                          <div
                            className={
                              message.role === "user"
                                ? "ml-auto max-w-[88%] bg-[#ebe6dd] px-5 py-3.5 text-[16px] leading-7 text-stone-800"
                                : "max-w-none"
                            }
                          >
                            <ReactMarkdown
                              remarkPlugins={[remarkGfm]}
                              rehypePlugins={[rehypeHighlight]}
                              components={markdownComponents}
                            >
                              {message.content}
                            </ReactMarkdown>
                          </div>

                          {message.role === "assistant" && (
                            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-stone-300 pt-3 text-xs">
                              <span
                                className={
                                  "font-semibold " +
                                  (message.cacheHit
                                    ? "text-[#42673c]"
                                    : "text-[#a94328]")
                                }
                              >
                                {message.cacheHit ? "Cache hit" : "Cache miss"}
                              </span>
                              {message.responseTime != null && (
                                <span className="text-stone-600">
                                  {message.responseTime} ms
                                </span>
                              )}
                              {message.similarity != null && (
                                <span className="text-stone-600">
                                  {(Number(message.similarity) <= 1
                                    ? Number(message.similarity) * 100
                                    : Number(message.similarity)
                                  ).toFixed(1)}
                                  % similarity
                                </span>
                              )}
                              {message.matchedQuestion && (
                                <span className="max-w-full truncate text-stone-500 sm:max-w-[20rem]">
                                  Matched: {message.matchedQuestion}
                                </span>
                              )}
                              {message.similarity == null &&
                                !message.matchedQuestion && (
                                  <span className="text-stone-500">
                                    No cached match
                                  </span>
                                )}
                            </div>
                          )}
                        </article>
                      ))}

                      {sending && (
                        <div className="flex items-center gap-2 py-2 text-sm text-stone-500">
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#a94328]" />
                          <p>Searching the cache</p>
                        </div>
                      )}

                      <div ref={messagesEndRef} />
                    </div>
                  </div>
                )}
              </div>

              <div className="shrink-0 border-t border-stone-300 bg-[#f4f1eb] px-4 py-3 md:px-9 md:py-4">
                <div className="mx-auto max-w-3xl">
                  {chatError && (
                    <div className="mb-3 border-l-2 border-[#b1271c] bg-[#f5dfd8] px-3 py-2 text-xs leading-5 text-[#7d251b]">
                      {chatError}
                    </div>
                  )}

                  <form
                    onSubmit={handleSendMessage}
                    className="border border-stone-400 bg-[#fdfcf9] focus-within:border-stone-900"
                  >
                    <textarea
                      ref={textareaRef}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={handleComposerKeyDown}
                      disabled={isLoadingActiveConversation}
                      rows={2}
                      maxLength={2000}
                      placeholder="Ask a question..."
                      className="w-full resize-none bg-transparent px-4 pb-2 pt-3 text-[16px] leading-6 outline-none placeholder:text-stone-400"
                    />

                    <div className="flex items-center justify-between border-t border-stone-200 px-3 py-2.5">
                      <p className="font-mono text-[10px] text-stone-500">
                        {input.length}/2000
                      </p>

                      <button
                        type="submit"
                        disabled={
                          !input.trim() ||
                          sending ||
                          isLoadingActiveConversation
                        }
                        aria-label="Send message"
                        className="grid h-9 w-9 place-items-center bg-stone-900 text-stone-50 transition-colors hover:bg-[#a94328] disabled:bg-stone-300 disabled:text-stone-500"
                      >
                        {sending ? (
                          <span className="h-3 w-3 animate-spin border border-stone-300 border-t-stone-900" />
                        ) : (
                          <Send size={14} />
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </section>
          ) : page === "overview" ? (
            <section className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-7 md:px-9 md:py-10">
              <div className="mx-auto max-w-7xl">
                <div className="grid gap-8 border-b border-stone-300 pb-8 lg:grid-cols-[1.4fr_0.6fr] lg:items-end">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#a94328]">
                      {namespace}
                    </p>

                    <h1 className="mt-3 max-w-3xl font-serif text-5xl leading-[0.95] tracking-[-0.06em] md:text-6xl">
                      A cache that learns the meaning behind every question.
                    </h1>
                  </div>

                  <p className="max-w-md text-sm leading-7 text-stone-600">
                    A concise read on cache behavior, retrieved directly from
                    this namespace’s live request logs.
                  </p>
                </div>

                <div className="mt-8 grid gap-px border border-stone-200 bg-stone-200 sm:grid-cols-2 xl:grid-cols-3">
                  <Metric
                    label="Total queries"
                    value={total.toLocaleString()}
                    detail="All recorded cache lookups"
                    icon={Activity}
                    dark
                  />

                  <Metric
                    label="Cache hits"
                    value={hits.toLocaleString()}
                    detail="Responses served without a new model call"
                    icon={Zap}
                  />

                  <Metric
                    label="Cache misses"
                    value={misses.toLocaleString()}
                    detail="Queries that required model generation"
                    icon={ArrowDownRight}
                  />

                  <Metric
                    label="Hit rate"
                    value={hitRate + "%"}
                    detail="Share of requests resolved from cache"
                    icon={ArrowUpRight}
                  />

                  <Metric
                    label="LLM calls saved"
                    value={hits.toLocaleString()}
                    detail="One avoided model call for every cache hit"
                    icon={MessageSquare}
                  />

                  <Metric
                    label="Estimated savings"
                    value={"$" + (hits * 0.002).toFixed(2)}
                    detail="At an illustrative $0.002 per avoided call"
                    icon={CircleDollarSign}
                  />
                </div>

                <div className="mt-10 grid gap-8 xl:grid-cols-[1.45fr_0.55fr]">
                  <section className="border-y border-stone-300 py-6">
                    <div className="flex flex-wrap items-baseline justify-between gap-3">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-stone-500">
                          Last 24 hours
                        </p>

                        <h2 className="mt-2 font-serif text-3xl tracking-[-0.045em]">
                          Request activity
                        </h2>
                      </div>

                      <p className="text-xs text-stone-500">
                        Hits and misses per hour
                      </p>
                    </div>

                    <TrendChart data={trend} />
                  </section>

                  <section className="border-t-2 border-stone-900 pt-5">
                    <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-stone-500">
                      Efficiency signal
                    </p>

                    <p className="mt-5 font-serif text-5xl tracking-[-0.06em]">
                      {total ? Math.round((hits / total) * 100) : 0}%
                    </p>

                    <p className="mt-3 text-sm leading-6 text-stone-600">
                      Of this namespace’s recorded requests were answered by
                      semantic retrieval.
                    </p>

                    <div className="mt-7 h-2 overflow-hidden bg-stone-200">
                      <div
                        className="h-full bg-[#a94328]"
                        style={{
                          width:
                            (total ? Math.round((hits / total) * 100) : 0) +
                            "%",
                        }}
                      />
                    </div>

                    <dl className="mt-8 space-y-4 border-t border-stone-300 pt-5">
                      <div className="flex items-baseline justify-between gap-4">
                        <dt className="font-mono text-[10px] uppercase tracking-[0.13em] text-stone-500">
                          Average response
                        </dt>

                        <dd className="text-sm font-medium">
                          {averageResponse}
                        </dd>
                      </div>

                      <div className="flex items-baseline justify-between gap-4">
                        <dt className="font-mono text-[10px] uppercase tracking-[0.13em] text-stone-500">
                          Hit / miss delta
                        </dt>

                        <dd className="text-sm font-medium">
                          {hits - misses >= 0 ? "+" : ""}
                          {hits - misses}
                        </dd>
                      </div>
                    </dl>
                  </section>
                </div>
              </div>
            </section>
          ) : page === "analytics" ? (
            <section className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-7 md:px-9 md:py-10">
              <div className="mx-auto max-w-7xl">
                <div className="flex flex-wrap items-end justify-between gap-6 border-b border-stone-300 pb-8">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#a94328]">
                      Live cache logs
                    </p>

                    <h1 className="mt-3 font-serif text-5xl leading-none tracking-[-0.06em]">
                      The shape of retrieval.
                    </h1>
                  </div>

                  <p className="max-w-md text-sm leading-7 text-stone-600">
                    Traffic, reuse, and latency from the active namespace. No
                    modeled data is mixed into these charts.
                  </p>
                </div>

                <div className="mt-8 grid gap-8 xl:grid-cols-[1.65fr_0.65fr]">
                  <section className="border border-stone-300 bg-[#fdfcf9] p-5 md:p-7">
                    <div className="flex items-baseline justify-between gap-4">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-stone-500">
                          Traffic by hour
                        </p>

                        <h2 className="mt-2 font-serif text-3xl tracking-[-0.04em]">
                          Hits versus misses
                        </h2>
                      </div>

                      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-stone-500">
                        24H
                      </span>
                    </div>

                    <TrendChart data={trend} detailed />
                  </section>

                  <aside className="border-t-2 border-stone-900">
                    <div className="border-b border-stone-300 py-5">
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-stone-500">
                        Cache hit rate
                      </p>

                      <p className="mt-3 font-serif text-5xl tracking-[-0.06em]">
                        {hitRate}%
                      </p>

                      <p className="mt-2 text-xs text-stone-500">
                        From all requests in this namespace.
                      </p>
                    </div>

                    <div className="border-b border-stone-300 py-5">
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-stone-500">
                        Average response time
                      </p>

                      <p className="mt-3 font-serif text-5xl tracking-[-0.06em]">
                        {averageResponse}
                      </p>

                      <p className="mt-2 text-xs text-stone-500">
                        Across logged semantic cache queries.
                      </p>
                    </div>

                    <div className="border-b border-stone-300 py-5">
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-stone-500">
                        Saved LLM calls
                      </p>

                      <p className="mt-3 font-serif text-5xl tracking-[-0.06em]">
                        {hits.toLocaleString()}
                      </p>

                      <p className="mt-2 text-xs text-stone-500">
                        Calls avoided by cache reuse.
                      </p>
                    </div>
                  </aside>
                </div>
              </div>
            </section>
          ) : (
            <section className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-7 md:px-9 md:py-10">
              <div className="mx-auto max-w-7xl">
                <div className="flex flex-wrap items-end justify-between gap-6 border-b border-stone-300 pb-8">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#a94328]">
                      {namespace}
                    </p>

                    <h1 className="mt-3 font-serif text-5xl leading-none tracking-[-0.06em]">
                      Cache management
                    </h1>

                    <p className="mt-4 max-w-xl text-sm leading-7 text-stone-600">
                      Search, inspect, and remove semantic responses stored for
                      this namespace.
                    </p>
                  </div>

                  <button
                    onClick={handleDeleteNamespace}
                    className="inline-flex items-center gap-2 border border-[#a94328] px-3 py-2.5 text-xs font-medium text-[#8c3622] hover:bg-[#a94328] hover:text-white"
                  >
                    <Trash2 size={14} />
                    Delete namespace
                  </button>
                </div>

                <div className="mt-7 flex items-center gap-3 border-b border-stone-400 py-3">
                  <Search size={17} className="text-stone-500" />

                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search cached questions"
                    className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-stone-400"
                  />

                  <span className="font-mono text-[10px] uppercase tracking-[0.11em] text-stone-500">
                    {filteredEntries.length} records
                  </span>
                </div>

                <div className="mt-7 overflow-x-auto border-t-2 border-stone-900">
                  <table className="min-w-[860px] w-full border-collapse text-left">
                    <thead>
                      <tr className="border-b border-stone-300">
                        <th className="w-[45%] py-4 pr-6 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-stone-500">
                          Question & response
                        </th>

                        <th className="w-[16%] py-4 pr-6 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-stone-500">
                          Namespace
                        </th>

                        <th className="w-[19%] py-4 pr-6 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-stone-500">
                          Retention
                        </th>

                        <th className="w-[12%] py-4 pr-6 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-stone-500">
                          Record
                        </th>

                        <th className="py-4 text-right font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-stone-500">
                          Action
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredEntries.length === 0 ? (
                        <tr>
                          <td colSpan="5" className="py-20 text-center">
                            <Database
                              size={22}
                              className="mx-auto text-stone-400"
                            />

                            <p className="mt-4 font-serif text-2xl tracking-[-0.03em]">
                              No matching entries.
                            </p>

                            <p className="mt-2 text-sm text-stone-500">
                              Try a different search or ask a question in the
                              playground.
                            </p>
                          </td>
                        </tr>
                      ) : (
                        filteredEntries.map((entry) => (
                          <tr
                            key={entry.id}
                            className="border-b border-stone-300 align-top hover:bg-[#eee9df]"
                          >
                            <td className="py-5 pr-6">
                              <p className="max-w-xl text-sm font-semibold leading-6 text-stone-900">
                                {entry.question}
                              </p>

                              <p className="mt-2 line-clamp-2 max-w-xl text-xs leading-5 text-stone-500">
                                {entry.answer}
                              </p>
                            </td>

                            <td className="py-5 pr-6">
                              <span className="border border-stone-300 bg-[#fdfcf9] px-2 py-1 font-mono text-[10px] text-stone-600">
                                {entry.namespace}
                              </span>
                            </td>

                            <td className="py-5 pr-6 font-mono text-[10px] leading-5 text-stone-500">
                              <span className="block">
                                Created{" "}
                                {new Date(
                                  entry.created_at,
                                ).toLocaleDateString()}
                              </span>

                              <span className="block">
                                Expires{" "}
                                {new Date(
                                  entry.expires_at,
                                ).toLocaleDateString()}
                              </span>
                            </td>

                            <td className="py-5 pr-6 font-mono text-[10px] text-stone-500">
                              #{entry.id}
                            </td>

                            <td className="py-5 text-right">
                              <button
                                onClick={() => handleDelete(entry.id)}
                                className="inline-flex items-center gap-1.5 border border-transparent px-2 py-1.5 text-xs text-[#943924] hover:border-[#a94328] hover:bg-[#f7ddd5]"
                              >
                                <Trash2 size={14} />
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
