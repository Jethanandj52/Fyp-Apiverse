import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import { FaTimes, FaCopy } from "react-icons/fa";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vs, okaidia } from "react-syntax-highlighter/dist/esm/styles/prism";

const ViewDocApi = ({ setShowModal, id }) => {
  const [docData, setDocData] = useState(null);
  const [copied, setCopied] = useState(false);
  const [isDark, setIsDark] = useState(false);

  // ✅ Detect dark mode dynamically
  useEffect(() => {
    const updateDarkMode = () =>
      setIsDark(document.body.classList.contains("dark"));
    updateDarkMode();

    const observer = new MutationObserver(updateDarkMode);
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => observer.disconnect();
  }, []);

  // ✅ Fetch API data by id
  useEffect(() => {
    if (!id) return;

    const fetchApiData = async () => {
      try {
        const res = await axios.get(`/api/rApi/getApiById/${id}`);
        setDocData(res.data);
      } catch (err) {
        console.error("Error loading API:", err.message);
      }
    };

    fetchApiData();
  }, [id]);

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 3000);
  };

  const formatText = (text) => {
    if (!text) return null;
    const str = Array.isArray(text) ? text.join(", ") : text;
    const urlRegex = /(https?:\/\/[^\s]+)/g;

    return str.split(urlRegex).map((part, idx) =>
      urlRegex.test(part) ? (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 underline hover:text-blue-800"
        >
          {part}
        </a>
      ) : (
        part
      )
    );
  };

  // ✅ Render fields with unique keys
  const renderField = ({ label, field, nestedKey, isCode, isSteps }) => {
    const value = nestedKey ? docData?.[nestedKey]?.[field] : docData?.[field];
    if (!value) return null;

    const uniqueKey = `${nestedKey || "root"}-${field}`;

    if (isSteps) {
      const steps = Array.isArray(value) ? value : value.split("\n");
      return (
        <div className="mb-4" key={uniqueKey}>
          <h3 className="text-lg font-bold text-blue-500 pb-2">{label}</h3>
          <ul className="list-disc list-inside space-y-1 bg-gray-100 dark:bg-gray-700 p-3 rounded">
            {steps.map((step, idx) => (
              <li key={`${uniqueKey}-${idx}`}>{step}</li>
            ))}
          </ul>
        </div>
      );
    }

    if (isCode) {
      return (
        <div className="mb-4 relative" key={uniqueKey}>
          <h3 className="text-lg font-bold text-blue-500 pb-2">{label}</h3>

          <SyntaxHighlighter
            language="javascript"
            style={isDark ? okaidia : vs}
            wrapLines
            className="rounded overflow-x-auto"
          >
            {value}
          </SyntaxHighlighter>

          <button
            onClick={() => handleCopy(value)}
            className="absolute top-2 right-2 text-white bg-blue-600 px-3 py-1 rounded hover:bg-blue-700"
          >
            {copied ? "Copied!" : <FaCopy />}
          </button>
        </div>
      );
    }

    return (
      <div className="mb-4" key={uniqueKey}>
        <h3 className="text-lg font-bold text-blue-500 pb-2">{label}</h3>
        <p className="bg-gray-100 dark:bg-gray-900 p-3 rounded whitespace-pre-wrap">
          {formatText(value)}
        </p>
      </div>
    );
  };

  if (!docData) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      >
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg w-[90%] max-w-4xl overflow-y-auto max-h-[90vh] text-black dark:text-white shadow-lg">
          <div className="flex justify-between items-center border-b-2 border-blue-400 mb-5">
            <h2 className="text-2xl font-semibold mb-6 text-blue-600">
              {docData.name}
            </h2>
            <FaTimes
              onClick={() => setShowModal(false)}
              className="cursor-pointer text-red-400 text-3xl hover:text-red-500"
            />
          </div>

          {renderField({ label: "API Name", field: "name" })}
          {renderField({ label: "Description", field: "description" })}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {renderField({ label: "Language(s)", field: "language" })}
            {renderField({ label: "Category", field: "category" })}
            {renderField({ label: "Version", field: "version" })}
            {renderField({ label: "License", field: "license" })}
          </div>

          <hr className="my-6 border-gray-300" />
          <h2 className="text-2xl font-semibold mb-4 text-blue-600">
            📄 Documentation
          </h2>
          {renderField({
            label: "Title",
            field: "title",
            nestedKey: "documentation",
          })}
          {renderField({
            label: "Description",
            field: "description",
            nestedKey: "documentation",
          })}
          {renderField({
            label: "Endpoints",
            field: "endpoints",
            nestedKey: "documentation",
          })}
          {renderField({
            label: "Parameters",
            field: "parameters",
            nestedKey: "documentation",
          })}
          {renderField({
            label: "Examples",
            field: "example",
            nestedKey: "documentation",
            isCode: true,
          })}

          <hr className="my-6 border-gray-300" />
          <h2 className="text-2xl font-semibold mb-4 text-green-600">
            🔌 Integration Guide
          </h2>
          {renderField({
            label: "Title",
            field: "title",
            nestedKey: "integration",
          })}
          {renderField({
            label: "Description",
            field: "description",
            nestedKey: "integration",
          })}
          {renderField({
            label: "Setup Steps",
            field: "setupSteps",
            nestedKey: "integration",
            isSteps: false,
          })}
          {renderField({
            label: "Code Examples",
            field: "codeExamples",
            nestedKey: "integration",
            isCode: true,
          })}

          <div className="flex justify-end mt-6">
            <button
              onClick={() => setShowModal(false)}
              className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-red-600 transition-all active:scale-90"
            >
              Close
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default ViewDocApi;
