import React, { useEffect, useState } from "react";
import Nav from "../home/Nav";
import SideBar from "./SideBar";
import AceEditor from "react-ace";
import "ace-builds/src-noconflict/mode-json";
import "ace-builds/src-noconflict/theme-monokai";
import { motion, AnimatePresence } from "framer-motion";

const Postman = () => {
  const [sideBar, setSidebar] = useState(true);

  // Token manager
  const [token, setToken] = useState("");
  const [autoSaveToken, setAutoSaveToken] = useState(true);
  const [showTokenPopup, setShowTokenPopup] = useState(false);
  const TOKEN_KEY = "api_tester_jwt";

  // Multiple requests store
  const [requests, setRequests] = useState([
    { id: 1, method: "GET", url: "", body: "", response: null, loading: false },
  ]);
  const [activeTab, setActiveTab] = useState(1);

  useEffect(() => {
    const saved = localStorage.getItem(TOKEN_KEY);
    if (saved) setToken(saved);
  }, []);

  const saveToken = (tkn) => {
    setToken(tkn);
    if (tkn) localStorage.setItem(TOKEN_KEY, tkn);
    else localStorage.removeItem(TOKEN_KEY);
  };

  const findTokenInObject = (obj) => {
    if (!obj || typeof obj !== "object") return null;
    const keys = ["token", "accessToken", "authToken", "jwt", "access_token"];
    for (const k of keys) {
      if (k in obj && typeof obj[k] === "string" && obj[k].length > 10) return obj[k];
    }
    for (const key of Object.keys(obj)) {
      const val = obj[key];
      if (typeof val === "object") {
        const found = findTokenInObject(val);
        if (found) return found;
      }
    }
    return null;
  };

  const current = requests.find((req) => req.id === activeTab);

  const sendRequest = async () => {
    if (!current || !current.url) return;
    updateRequest(activeTab, { loading: true, response: null });

    try {
      const res = await fetch(current.url, {
        method: current.method,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: current.method !== "GET" && current.body ? current.body : undefined,
      });

      const headerAuth = res.headers.get("authorization");
      const headerXAuth = res.headers.get("x-auth-token");
      let json = null;
      try {
        json = await res.json();
      } catch {}

      const responseToShow = {
        status: res.status,
        ok: res.ok,
        headers: {
          authorization: headerAuth || null,
          "x-auth-token": headerXAuth || null,
        },
        body: json,
      };

      if (autoSaveToken) {
        if (headerAuth) {
          const parts = headerAuth.split(" ");
          const maybe = parts.length > 1 ? parts[1] : parts[0];
          if (maybe && maybe.length > 10) saveToken(maybe);
        } else if (headerXAuth) {
          saveToken(headerXAuth);
        } else if (json) {
          const found = findTokenInObject(json);
          if (found) saveToken(found);
        }
      }

      updateRequest(activeTab, { response: responseToShow });
    } catch (err) {
      updateRequest(activeTab, { response: { error: err.message } });
    }

    updateRequest(activeTab, { loading: false });
  };

  const updateRequest = (id, updates) => {
    setRequests((prev) =>
      prev.map((req) => (req.id === id ? { ...req, ...updates } : req))
    );
  };

  const addRequest = () => {
    const newId = Date.now();
    setRequests((prev) => [
      ...prev,
      { id: newId, method: "GET", url: "", body: "", response: null, loading: false },
    ]);
    setActiveTab(newId);
  };

  const closeRequest = (id) => {
    let newReqs = requests.filter((req) => req.id !== id);
    setRequests(newReqs);
    if (activeTab === id && newReqs.length > 0) {
      setActiveTab(newReqs[0].id);
    } else if (newReqs.length === 0) {
      addRequest();
    }
  };

  const clearToken = () => saveToken("");

  return (
    <div className="bg-gray-100 dark:bg-gray-900 min-h-screen text-gray-900 dark:text-white p-10">
      <Nav sideBar={sideBar} setSidebar={setSidebar} />
      <SideBar sideBar={sideBar} />

      <div
        className={`pt-[70px] transition-all duration-300 ${
          sideBar ? "pl-[220px]" : "pl-[60px]"
        } p-6`}
      >
        <div className="flex items-center justify-between mb-6">
          <motion.h2
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-2xl font-bold text-blue-500 flex items-center gap-2"
          >
            🚀 API Tester
          </motion.h2>
          <button
            onClick={() => setShowTokenPopup(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-md shadow bg-gray-200 dark:bg-gray-800 dark:text-white dark:hover:bg-gray-700 transition"
          >
            🔑 Manage Token
            {token && <span className="w-2 h-2 bg-green-400 rounded-full"></span>}
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 mb-4">
          {requests.map((req) => (
            <motion.div
              key={req.id}
              onClick={() => setActiveTab(req.id)}
              whileHover={{ scale: 1.05 }}
              className={`px-4 py-2 rounded-t-lg cursor-pointer transition ${
                activeTab === req.id
                  ? "bg-white dark:bg-gray-800 border border-b-0 shadow"
                  : "bg-gray-300 dark:bg-gray-700"
              }`}
            >
              <span className="font-medium mr-2">{req.method}</span>
              <span className="text-xs truncate max-w-[150px] inline-block align-middle">
                {req.url ? req.url.replace(/https?:\/\//, "") : "New Request"}
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  closeRequest(req.id);
                }}
                className="ml-2 text-red-500 hover:text-red-700"
                title="Close tab"
              >
                ✕
              </button>
            </motion.div>
          ))}
          <button
            onClick={addRequest}
            className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg shadow transition"
            title="New request"
          >
            +
          </button>
        </div>

        {/* Active Request Form */}
        {current && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-gray-800 rounded-lg p-4 space-y-4 shadow-lg"
          >
            <div className="flex gap-2">
              <select
                value={current.method}
                onChange={(e) => updateRequest(activeTab, { method: e.target.value })}
                className="px-3 py-2 rounded-md bg-gray-100 dark:bg-gray-700"
              >
                <option>GET</option>
                <option>POST</option>
                <option>PUT</option>
                <option>DELETE</option>
                <option>PATCH</option>
              </select>
              <input
                type="text"
                placeholder="Enter API URL..."
                value={current.url}
                onChange={(e) => updateRequest(activeTab, { url: e.target.value })}
                className="flex-1 px-3 py-2 rounded-md bg-gray-100 dark:bg-gray-700"
              />
            </div>

            {current.method !== "GET" && (
              <AceEditor
                mode="json"
                theme="monokai"
                value={current.body}
                onChange={(val) => updateRequest(activeTab, { body: val })}
                fontSize={14}
                width="100%"
                height="200px"
                showPrintMargin={false}
              />
            )}

            <button
              onClick={sendRequest}
              disabled={current.loading}
              className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-md flex items-center gap-2 transition"
            >
              {current.loading && (
                <motion.span
                  className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"
                ></motion.span>
              )}
              {current.loading ? "Sending..." : "Send"}
            </button>
          </motion.div>
        )}

        {/* Response */}
        <AnimatePresence>
          {current?.response && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-6 bg-white dark:bg-gray-800 text-green-700 dark:text-green-400 rounded-xl p-4 shadow-inner"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">Response:</h3>
                <div className="text-xs text-gray-800 dark:text-gray-300">
                  Status: {current.response.status} • OK: {String(current.response.ok)}
                </div>
              </div>
              <pre className="whitespace-pre-wrap break-words text-sm">
                {JSON.stringify(current.response, null, 2)}
              </pre>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 🔑 Token Popup */}
      {showTokenPopup && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ opacity: 0 }}
            className="bg-white dark:bg-gray-800 rounded-lg p-6 w-[500px] shadow-lg space-y-4"
          >
            <h3 className="text-lg font-bold text-blue-500">🔑 Manage JWT Token</h3>
            <textarea
              value={token}
              onChange={(e) => saveToken(e.target.value)}
              placeholder="Paste your JWT token here..."
              className="w-full h-28 px-3 py-2 rounded-md bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 break-words"
            />
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={autoSaveToken}
                  onChange={(e) => setAutoSaveToken(e.target.checked)}
                />
                Auto-save token from responses
              </label>
              <button
                onClick={clearToken}
                className="px-3 py-2 bg-red-500 hover:bg-red-600 text-white rounded-md"
              >
                Clear Token
              </button>
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowTokenPopup(false)}
                className="px-4 py-2 rounded-md bg-gray-300 dark:bg-gray-700 hover:bg-gray-400"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default Postman;
