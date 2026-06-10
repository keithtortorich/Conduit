import React, { useState, useRef, useEffect } from 'react';
import type { ChatMessage } from '@shared/types';

interface ChatInterfaceProps {
  selectedModel: string;
  activeProvider: string;
  reasoningEnabled: boolean;
  onSendMessage: (message: string) => Promise<void>;
  messages: ChatMessage[];
  isWaiting: boolean;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  selectedModel,
  activeProvider,
  reasoningEnabled,
  onSendMessage,
  messages,
  isWaiting,
}) => {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 200) + 'px';
    }
  }, [input]);

  const handleSubmit = async () => {
    const trimmed = input.trim();
    if (!trimmed || isWaiting || !selectedModel) return;
    setInput('');
    try {
      await onSendMessage(trimmed);
    } catch (err) {
      console.error('Failed to send message:', err);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  if (!selectedModel) {
    return (
      <div className="chat-empty">
        <div className="chat-empty-icon">🎯</div>
        <div className="chat-empty-text">Select a Model</div>
        <div className="chat-empty-hint">Choose a model from the sidebar to start chatting</div>
      </div>
    );
  }

  return (
    <div className="chat-container">
      <div className="chat-messages">
        {messages.length === 0 ? (
          <div className="chat-empty">
            <div className="chat-empty-icon">💬</div>
            <div className="chat-empty-text">Start a Conversation</div>
            <div className="chat-empty-hint">
              Send a message to {selectedModel.split('/').pop()} via {activeProvider === 'nvidia' ? 'NVIDIA NIM' : 'OpenRouter'}
              {reasoningEnabled && ' (Reasoning Mode)'}
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => (
            <div key={idx} className={`chat-message ${msg.role}`}>
              <div className="chat-message-header">
                {msg.role === 'user' ? 'You' : 'Assistant'}
              </div>
              <div className="chat-message-bubble">{msg.content}</div>
              <div className="chat-message-time">
                {new Date(msg.timestamp).toLocaleTimeString()}
              </div>
            </div>
          ))
        )}

        {isWaiting && (
          <div className="chat-message assistant">
            <div className="chat-message-header">Assistant</div>
            <div className="chat-message-bubble">
              <div className="typing-indicator">
                <span className="typing-dot" />
                <span className="typing-dot" />
                <span className="typing-dot" />
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="chat-input-area">
        <div className="chat-input-row">
          <textarea
            ref={textareaRef}
            className="chat-input"
            placeholder={`Message ${selectedModel.split('/').pop() || 'the model'}...`}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            disabled={isWaiting}
          />
          <button
            className="chat-send-button"
            onClick={handleSubmit}
            disabled={!input.trim() || isWaiting}
          >
            {isWaiting ? '...' : 'Send'}
          </button>
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
          Shift+Enter for new line · Enter to send
        </div>
      </div>
    </div>
  );
};