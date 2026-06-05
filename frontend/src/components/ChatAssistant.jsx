import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, CornerDownLeft, Sparkles, MessageCircle } from 'lucide-react';

export default function ChatAssistant() {
  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'assistant',
      text: "Hello! I am the PMGSY Intelligent Assistant powered by **IBM Granite**. \n\nYou can ask me questions about PMGSY guidelines, eligibility criteria, road and bridge specifications, funding patterns, or how our machine learning models estimate project classifications and delay risks.",
      model: "IBM Granite (Local Guide)"
    }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const SUGGESTIONS = [
    "What is PMGSY-I vs PMGSY-II?",
    "Tell me about the RCPLWEA scheme.",
    "How does the ML classifier categorize roads?",
    "How is project delay risk calculated?"
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async (textToSend) => {
    if (!textToSend.trim()) return;

    const userMessage = {
      id: Date.now(),
      sender: 'user',
      text: textToSend
    };

    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch('/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: textToSend })
      });

      if (!response.ok) throw new Error("Failed to communicate with chat engine.");
      const data = await response.json();

      setMessages(prev => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'assistant',
          text: data.response,
          model: data.model || "IBM Granite"
        }
      ]);
    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'assistant',
          text: `Error: ${err.message}. Please check that the backend server is running and accessible.`,
          model: "System Error"
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleSuggestionClick = (suggestion) => {
    sendMessage(suggestion);
  };

  const formatText = (text) => {
    // Basic text to HTML conversion for bold markdown **text** and lists
    let formatted = text;
    // Replace **bold** with <strong>bold</strong>
    formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    
    // Split by lines and parse
    return formatted.split('\n').map((line, idx) => {
      if (line.trim().startsWith('- ') || line.trim().startsWith('1. ') || line.trim().startsWith('2. ') || line.trim().startsWith('3. ') || line.trim().startsWith('4. ')) {
        return <p key={idx} className="mb-1 ms-3" style={{ fontSize: '0.92rem' }}>{line}</p>;
      }
      return <p key={idx} className="mb-2" style={{ fontSize: '0.92rem' }}>{line}</p>;
    });
  };

  return (
    <div className="animate-fade-in d-flex flex-column" style={{ height: 'calc(100vh - 100px)' }}>
      <div className="mb-3">
        <h2 className="fw-bold mb-1">PMGSY AI Chat Assistant</h2>
        <p className="text-muted mb-0">Ask questions regarding guidelines, classifications, and parameters using IBM Granite foundation models.</p>
      </div>

      <div className="row g-4 flex-grow-1 overflow-hidden">
        {/* Chat Window Column */}
        <div className="col-lg-8 d-flex flex-column h-100 pb-3">
          <div className="glass-panel d-flex flex-column flex-grow-1 overflow-hidden" style={{ minHeight: '400px' }}>
            <div className="glass-card-header d-flex justify-content-between align-items-center bg-secondary bg-opacity-20">
              <div className="d-flex align-items-center gap-2">
                <Bot className="text-info" size={22} />
                <div>
                  <h6 className="mb-0 fw-bold">IBM Granite LLM</h6>
                  <span className="text-success" style={{ fontSize: '0.75rem' }}>● Online Agent</span>
                </div>
              </div>
              <span className="badge bg-dark border border-secondary text-info">Granite Chat v2</span>
            </div>

            {/* Message Pane */}
            <div className="flex-grow-1 p-4 overflow-y-auto d-flex flex-column gap-3" style={{ background: 'rgba(10, 10, 15, 0.2)' }}>
              {messages.map((m) => {
                const isAssistant = m.sender === 'assistant';
                return (
                  <div key={m.id} className={`d-flex ${isAssistant ? 'justify-content-start' : 'justify-content-end'}`}>
                    <div className="d-flex gap-2.5 max-width-75">
                      {isAssistant && (
                        <div className="p-2 rounded-circle bg-teal bg-opacity-10 text-teal d-flex align-items-start justify-content-center h-fit mt-1" style={{ color: '#009d9a', width: '36px', height: '36px', minWidth: '36px' }}>
                          <Bot size={18} />
                        </div>
                      )}
                      <div>
                        <div className={`p-3 rounded-3 ${isAssistant ? 'bg-secondary bg-opacity-35 text-white border border-secondary' : 'bg-primary bg-opacity-70 text-info border border-info border-opacity-25'}`} style={{ borderRadius: isAssistant ? '0px 12px 12px 12px' : '12px 0px 12px 12px' }}>
                          {formatText(m.text)}
                        </div>
                        {isAssistant && m.model && (
                          <span className="text-muted d-block mt-1 ms-1" style={{ fontSize: '0.75rem' }}>Model: {m.model}</span>
                        )}
                      </div>
                      {!isAssistant && (
                        <div className="p-2 rounded-circle bg-info bg-opacity-10 text-info d-flex align-items-start justify-content-center h-fit mt-1" style={{ width: '36px', height: '36px', minWidth: '36px' }}>
                          <User size={18} />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {loading && (
                <div className="d-flex justify-content-start">
                  <div className="d-flex gap-2">
                    <div className="p-2 rounded-circle bg-teal bg-opacity-10 text-teal d-flex align-items-center justify-content-center" style={{ color: '#009d9a', width: '36px', height: '36px' }}>
                      <Bot size={18} />
                    </div>
                    <div className="p-3 bg-secondary bg-opacity-35 text-white border border-secondary rounded-3" style={{ borderRadius: '0px 12px 12px 12px' }}>
                      <div className="d-flex gap-1.5 align-items-center">
                        <span className="spinner-grow spinner-grow-sm text-info" style={{ animationDelay: '0s' }} role="status"></span>
                        <span className="spinner-grow spinner-grow-sm text-info" style={{ animationDelay: '0.2s' }} role="status"></span>
                        <span className="spinner-grow spinner-grow-sm text-info" style={{ animationDelay: '0.4s' }} role="status"></span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Bar */}
            <div className="p-3 border-top border-secondary">
              <form onSubmit={handleSubmit} className="d-flex gap-2">
                <input
                  type="text"
                  className="form-control custom-input flex-grow-1"
                  placeholder="Ask about PMGSY schemes, models, or guidelines..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  disabled={loading}
                />
                <button 
                  type="submit" 
                  className="btn-primary-custom px-4" 
                  disabled={loading || !input.trim()}
                >
                  <Send size={16} />
                  <span className="d-none d-md-inline">Send</span>
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Guidelines / Tips Column */}
        <div className="col-lg-4 d-none d-lg-block h-100">
          <div className="glass-panel p-4 h-100 d-flex flex-column">
            <h5 className="fw-bold mb-3 d-flex align-items-center gap-2">
              <Sparkles className="text-info" size={18} />
              Quick Suggestions
            </h5>
            <p className="text-muted" style={{ fontSize: '0.85rem' }}>
              Select one of the topics below to instantly query the PMGSY intelligent model assistant.
            </p>

            <div className="d-flex flex-column gap-2 mb-4">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => handleSuggestionClick(s)}
                  className="btn btn-dark text-start border border-secondary hover-bg-secondary p-2.5 rounded text-white"
                  style={{ fontSize: '0.85rem', backgroundColor: 'rgba(255, 255, 255, 0.02)', transition: '0.2s' }}
                  disabled={loading}
                >
                  {s}
                </button>
              ))}
            </div>

            <div className="mt-auto border-top border-secondary pt-3">
              <div className="d-flex align-items-center gap-2 mb-2">
                <MessageCircle size={16} className="text-teal" style={{ color: '#009d9a' }} />
                <span className="fw-bold text-white" style={{ fontSize: '0.85rem' }}>About IBM Granite</span>
              </div>
              <p className="text-muted mb-0" style={{ fontSize: '0.8rem', lineHeight: '1.4' }}>
                IBM Granite is a collection of open generative AI foundation models built by IBM. Our application connects the chat widget directly to Watsonx.ai to run real-time inference on the Granite models for policy documentation analysis.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
