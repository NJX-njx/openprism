'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/lib/store';
import {
  X,
  Send,
  Image,
  Mic,
  Sparkles,
  ChevronUp,
  ChevronDown,
} from 'lucide-react';

interface AIChatPanelProps {
  projectId: string;
  context?: string;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export function AIChatPanel({ projectId, context }: AIChatPanelProps) {
  const { token } = useAuthStore();
  const [isOpen, setIsOpen] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setShowWelcome(false);
    setIsLoading(true);

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/ai/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          project_id: projectId,
          message: input,
          context: context?.slice(0, 4000),
        }),
      });

      const data = await res.json();

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.response || 'Sorry, I could not process this request.',
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      console.error('AI chat error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const quickActions = [
    { label: 'Summarize', icon: '📝' },
    { label: 'Proofread', icon: '✏️' },
    { label: 'Find Citations', icon: '📚' },
  ];

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-4 right-4 w-12 h-12 bg-primary rounded-full flex items-center justify-center shadow-lg hover:bg-primary/90 transition-colors"
      >
        <Sparkles className="w-6 h-6 text-white" />
      </button>
    );
  }

  return (
    <div
      className={`border-t border-gray-800 bg-gray-900 transition-all ${
        isExpanded ? 'h-96' : 'h-auto'
      }`}
    >
      {/* Header */}
      {showWelcome && messages.length === 0 && (
        <div className="px-4 py-3 border-b border-gray-800">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-white font-medium flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                Welcome to ChatGPT!
              </h3>
              <p className="text-gray-400 text-sm mt-1">
                ChatGPT is your friendly AI assistant that makes writing LaTeX a breeze. Ask any question, upload images, or switch to voice mode to speak directly — simple and efficient.
              </p>
            </div>
            <button
              onClick={() => setShowWelcome(false)}
              className="text-gray-500 hover:text-gray-300"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Messages */}
      {messages.length > 0 && (
        <div className={`overflow-y-auto ${isExpanded ? 'h-64' : 'max-h-48'} px-4 py-3`}>
          {messages.map((message) => (
            <div
              key={message.id}
              className={`mb-3 ${message.role === 'user' ? 'text-right' : ''}`}
            >
              <div
                className={`inline-block max-w-[80%] px-3 py-2 rounded-lg text-sm ${
                  message.role === 'user'
                    ? 'bg-primary text-white'
                    : 'bg-gray-800 text-gray-300'
                }`}
              >
                {message.content}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="mb-3">
              <div className="inline-block px-3 py-2 rounded-lg bg-gray-800">
                <div className="flex gap-1">
                  <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce" />
                  <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce [animation-delay:0.1s]" />
                  <span className="w-2 h-2 bg-gray-500 rounded-full animate-bounce [animation-delay:0.2s]" />
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      )}

      {/* Quick Actions */}
      {messages.length === 0 && (
        <div className="flex gap-2 px-4 py-2">
          {quickActions.map((action) => (
            <button
              key={action.label}
              onClick={() => setInput(action.label)}
              className="flex items-center gap-2 px-3 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-sm text-gray-300 transition-colors"
            >
              <span>{action.icon}</span>
              {action.label}
            </button>
          ))}
        </div>
      )}

      {/* Input Area */}
      <div className="px-4 py-3 flex items-end gap-2">
        <div className="flex-1 relative">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder="Ask anything"
            className="w-full bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 pr-24 text-white placeholder-gray-500 resize-none focus:outline-none focus:ring-2 focus:ring-primary/50 min-h-[48px] max-h-32"
            rows={1}
          />
          <div className="absolute right-2 bottom-2 flex items-center gap-1">
            <button className="p-2 text-gray-400 hover:text-white rounded-lg hover:bg-gray-700">
              <Image className="w-5 h-5" />
            </button>
            <button className="p-2 text-gray-400 hover:text-white rounded-lg hover:bg-gray-700">
              <Mic className="w-5 h-5" />
            </button>
            <button
              onClick={handleSubmit}
              disabled={!input.trim() || isLoading}
              className="p-2 text-primary hover:bg-primary/20 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send className="w-5 h-5" />
            </button>
          </div>
        </div>
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="p-2 text-gray-400 hover:text-white"
        >
          {isExpanded ? (
            <ChevronDown className="w-5 h-5" />
          ) : (
            <ChevronUp className="w-5 h-5" />
          )}
        </button>
      </div>
    </div>
  );
}
