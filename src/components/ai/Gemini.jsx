import React, { useState, useRef, useEffect } from "react";
import axios from "axios";
import { FiSend, FiCopy } from "react-icons/fi";
import { ImSpinner2 } from "react-icons/im";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import Nav from "../home/Nav";
import SideBar from "../home/SideBar";

const Gemini = () => {
  const [prompt, setPrompt] = useState("");
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sideBar, setSidebar] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const scrollContainerRef = useRef(null);
  const typingRef = useRef(true);

  const handleSend = async () => {
    if (!prompt.trim()) return;

    try {
      setLoading(true);
      setError("");
      setResponse("");
      setPrompt("");
      setIsTyping(true);

      const res = await axios.post("/api/ai/gemini", { prompt });
      const fullText = res.data.response;

      let index = 0;
      typingRef.current = true;

      const typeText = () => {
        if (!typingRef.current) return;
        if (index < fullText.length) {
          setResponse((prev) => prev + fullText.charAt(index));
          index++;
          setTimeout(typeText, 1); // ultra fast
        } else {
          setLoading(false);
          setIsTyping(false);
        }
      };

      typeText();
    } catch (err) {
      console.error(err);
      setError("⚠️ Error getting response");
      setLoading(false);
      setIsTyping(false);
    }
  };

  const handleStop = () => {
    typingRef.current = false;
    setIsTyping(false);
    setLoading(false);
  };

  const copyToClipboard = (code) => {
    navigator.clipboard.writeText(code);
  };

  const renderStyledText = (text) => {
    const lines = text.split("\n");

    return lines.map((line, idx) => {
      if (line.startsWith("### ")) {
        return (
          <h3 key={idx} className="text-lg font-bold mt-4 mb-2 text-blue-700 dark:text-blue-300">
            {line.replace("### ", "")}
          </h3>
        );
      } else if (line.startsWith("- ")) {
        return (
          <ul key={idx} className="ml-6 list-disc text-base text-gray-800 dark:text-gray-200">
            <li>{line.slice(2)}</li>
          </ul>
        );
      } else {
        const parts = [];
        let remaining = line;
        let match;
        const regex = /(\*\*[^*]+\*\*|\*[^*]+\*)/;

        while ((match = regex.exec(remaining))) {
          const [token] = match;
          const before = remaining.slice(0, match.index);
          if (before) parts.push(<span key={parts.length}>{before}</span>);

          if (token.startsWith("**")) {
            parts.push(<strong key={parts.length}>{token.slice(2, -2)}</strong>);
          } else if (token.startsWith("*")) {
            parts.push(<em key={parts.length}>{token.slice(1, -1)}</em>);
          }

          remaining = remaining.slice(match.index + token.length);
        }

        if (remaining) parts.push(<span key={parts.length}>{remaining}</span>);

        return (
          <p key={idx} className="mb-2 text-base text-gray-800 dark:text-gray-200">
            {parts}
          </p>
        );
      }
    });
  };

const renderResponse = () => {
  const codeBlockRegex = /```(\w*)\n([\s\S]*?)```/g;
  const imageRegex = /!\[.*?\]\(.*?\)|<img[^>]*>/gi;
  const cleanedResponse = response.replace(imageRegex, ""); // 🧹 Remove image parts

  const parts = [];
  let lastIndex = 0;
  let match;

  while ((match = codeBlockRegex.exec(cleanedResponse)) !== null) {
    const [fullMatch, language, code] = match;
    const matchStart = match.index;

    // 👉 Text before code block (now render as code with copy button)
    if (lastIndex < matchStart) {
      const textPart = cleanedResponse.slice(lastIndex, matchStart);
      parts.push(
        <div key={`text-as-code-${matchStart}`} className="relative mb-6 group dark:bg-white">
          <div className="absolute top-2 right-2 z-10">
            <button
              onClick={() => copyToClipboard(textPart.trim())}
              className="bg-gray-700 text-white px-3 py-1 text-sm rounded hover:bg-gray-600 transition"
            >
              <FiCopy className="inline mr-1" /> Copy
            </button>
          </div>
          <SyntaxHighlighter
            language="javascript"
            style={vscDarkPlus}
            customStyle={{
              padding: "15px",
              borderRadius: "10px",
              fontSize: "0.9rem",
              background: "#1e1e1e",
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
            }}
          >
            {textPart.trim()}
          </SyntaxHighlighter>
        </div>
      );
    }

    // 👉 Code block (now render as plain styled text, NO copy button)
    parts.push(
      <div key={`code-as-text-${matchStart}`} className="mb-4">
        {renderStyledText(code.trim())}
      </div>
    );

    lastIndex = match.index + fullMatch.length;
  }

  // 👉 Text after last code block (also as code with copy)
  if (lastIndex < cleanedResponse.length) {
    const textPart = cleanedResponse.slice(lastIndex);
    parts.push(
      <div key={`text-end-as-code`} className="relative mb-6 group">
        <div className="absolute top-2 right-2 z-10">
          <button
            onClick={() => copyToClipboard(textPart.trim())}
            className="bg-gray-700 text-white px-3 py-1 text-sm rounded hover:bg-gray-600 transition"
          >
            <FiCopy className="inline mr-1" /> Copy
          </button>
        </div>
        <SyntaxHighlighter
          language="javascript"
          style={vscDarkPlus}
          customStyle={{
            padding: "15px",
            borderRadius: "10px",
            fontSize: "0.9rem",
            background: "#1e1e1e",
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
          }}
        >
          {textPart.trim()}
        </SyntaxHighlighter>
      </div>
    );
  }

  return parts;
};





  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [response]);

  return (
    <div className="bg-gray-100 dark:bg-gray-900 text-black dark:text-white flex flex-col">
      <Nav sideBar={sideBar} setSidebar={setSidebar} />
      <SideBar sideBar={sideBar} />

      <div
        className={`transition-all duration-300 ease-in-out flex-1 flex flex-col ${
          sideBar
            ? "pl-[60px] sm:pl-[60px] md:pl-[180px] lg:pl-[220px]"
            : "pl-[60px]"
        }`}
      >
        {/* Response Area */}
        <div
          ref={scrollContainerRef}
          className="flex-1 overflow-y-auto px-6 py-4 max-w-5xl mx-auto w-full bg-gray-100 dark:bg-gray-900"
        >
          <h2 className="text-3xl font-bold mb-6 text-blue-700 dark:text-blue-400">
            🧠 Gemini AI Assistant
          </h2>

          {error && <p className="text-red-500 mb-4">{error}</p>}

          {response && (
            <div className="p-6 bg-white dark:bg-gray-800 rounded-xl border dark:border-gray-600 shadow-inner">
              <h3 className="font-semibold text-lg text-blue-700 dark:text-blue-300 mb-4">
                🤖 Gemini’s Response:
              </h3>
              <div>{renderResponse()}</div>
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="sticky bottom-0 mt-100 bg-white dark:bg-gray-800 border-t dark:border-gray-700 px-6 py-4 z-10">
          <div className="flex flex-col gap-3 max-w-5xl mx-auto">
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Type your question or request here..."
              className="w-full p-3 border border-gray-300 dark:border-gray-600 rounded-lg resize-none bg-gray-50 dark:bg-gray-700 text-gray-800 dark:text-white placeholder:italic focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={handleStop}
                disabled={!isTyping}
                className="bg-red-600 hover:bg-red-700 text-white py-2 px-5 rounded-lg transition disabled:opacity-50"
              >
                🛑 Stop
              </button>
              <button
                onClick={handleSend}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white py-2 px-5 rounded-lg transition disabled:opacity-50"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <ImSpinner2 className="animate-spin" /> Generating...
                  </>
                ) : (
                  <>
                    <FiSend /> Send
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Gemini;
