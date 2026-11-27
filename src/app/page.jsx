"use client";
import React, { useState, useRef, useEffect, useCallback } from "react";

import { useHandleStreamResponse } from "../utilities/runtime-helpers";

function MainComponent() {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState("");
  const [selectedProvider, setSelectedProvider] = useState("openai");
  const [selectedModel, setSelectedModel] = useState("gpt-4");
  const [streamingMessage, setStreamingMessage] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const chatContainerRef = useRef(null);

  const modelOptions = {
    openai: [
      { value: "gpt-4", label: "GPT-4" },
      { value: "gpt-3.5-turbo", label: "GPT-3.5 Turbo" },
    ],
    anthropic: [
      { value: "claude-3-sonnet", label: "Claude 3 Sonnet" },
      { value: "claude-2.1", label: "Claude 2.1" },
    ],
    google: [
      { value: "gemini-1.5-pro", label: "Gemini 1.5 Pro" },
      { value: "gemini-1.0-pro", label: "Gemini 1.0 Pro" },
    ],
    perplexity: [
      { value: "sonar-pro", label: "Sonar Pro" },
      { value: "sonar-small", label: "Sonar Small" },
    ],
  };

  const handleStreamResponse = useHandleStreamResponse({
    onChunk: setStreamingMessage,
    onFinish: (message) => {
      setMessages((prev) => [...prev, { role: "assistant", content: message }]);
      setStreamingMessage("");
      setLoading(false);
    },
  });

  const scrollToBottom = useCallback(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop =
        chatContainerRef.current.scrollHeight;
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, streamingMessage, scrollToBottom]);

  const sendMessage = async () => {
    if (!inputMessage.trim()) return;

    setError(null);
    setLoading(true);
    const userMessage = { role: "user", content: inputMessage };
    setMessages((prev) => [...prev, userMessage]);
    setInputMessage("");

    try {
      let endpoint;
      switch (selectedProvider) {
        case "openai":
          endpoint = "/integrations/chat-gpt/conversationgpt4";
          break;
        case "anthropic":
          endpoint = "/integrations/anthropic-claude-sonnet-3-5/";
          break;
        case "google":
          endpoint = "/integrations/google-gemini-1-5/";
          break;
        case "perplexity":
          endpoint = "/api/sonar-chat-completion";
          break;
        default:
          endpoint = "/integrations/chat-gpt/conversationgpt4";
      }

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...messages, userMessage],
          stream: selectedProvider !== "perplexity",
          model: selectedModel,
        }),
      });

      if (!response.ok) {
        throw new Error(`Error: ${response.status}`);
      }

      if (selectedProvider !== "perplexity") {
        handleStreamResponse(response);
      } else {
        const data = await response.json();
        const aiResponse = data.response.choices[0].message.content;
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: aiResponse },
        ]);
        setLoading(false);
      }
    } catch (err) {
      console.error(err);
      setError("Failed to send message. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#1a1a1a] text-gray-100 p-4 md:p-8">
      <div className="max-w-4xl mx-auto flex flex-col h-[90vh]">
        <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
          <h1 className="text-2xl font-bold font-roboto">AI Hub</h1>
          <div className="flex gap-4">
            <select
              value={selectedProvider}
              onChange={(e) => {
                setSelectedProvider(e.target.value);
                setSelectedModel(modelOptions[e.target.value][0].value);
              }}
              className="bg-[#2a2a2a] text-gray-100 px-4 py-2 rounded-lg border border-gray-600 focus:outline-none focus:border-blue-500"
            >
              <option value="openai">OpenAI</option>
              <option value="anthropic">Anthropic</option>
              <option value="google">Google</option>
              <option value="perplexity">Perplexity</option>
            </select>
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="bg-[#2a2a2a] text-gray-100 px-4 py-2 rounded-lg border border-gray-600 focus:outline-none focus:border-blue-500"
            >
              {modelOptions[selectedProvider].map((model) => (
                <option key={model.value} value={model.value}>
                  {model.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div
          ref={chatContainerRef}
          className="flex-1 overflow-y-auto mb-4 bg-[#2a2a2a] rounded-lg p-4"
        >
          {messages.map((message, index) => (
            <div
              key={index}
              className={`mb-4 ${
                message.role === "user" ? "ml-auto" : "mr-auto"
              }`}
            >
              <div
                className={`max-w-[80%] p-3 rounded-lg ${
                  message.role === "user"
                    ? "bg-blue-600 ml-auto"
                    : "bg-[#3a3a3a]"
                }`}
              >
                {message.content}
              </div>
            </div>
          ))}
          {streamingMessage && (
            <div className="mb-4">
              <div className="max-w-[80%] p-3 rounded-lg bg-[#3a3a3a]">
                {streamingMessage}
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="bg-red-500 text-white p-3 rounded-lg mb-4">
            {error}
          </div>
        )}

        <div className="flex gap-2">
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && sendMessage()}
            placeholder="Type your message..."
            className="flex-1 bg-[#2a2a2a] text-gray-100 px-4 py-3 rounded-lg border border-gray-600 focus:outline-none focus:border-blue-500"
            disabled={loading}
          />
          <button
            onClick={sendMessage}
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <i className="fas fa-spinner fa-spin"></i>
            ) : (
              <i className="fas fa-paper-plane"></i>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default MainComponent;
