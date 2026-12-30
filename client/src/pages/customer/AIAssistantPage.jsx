import { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, Bot, User, Info } from 'lucide-react';
import DashboardLayout from '../../components/common/DashboardLayout';
import api from '../../services/api';

const SUGGESTED_PROMPTS = [
  'Which services are currently available?',
  'What is my current token status and estimated wait?',
  'How can I reschedule or cancel my appointment?',
  'How does the digital queue token system work?',
];

const AIAssistantPage = () => {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content:
        'Hi! I am the **QueueWise AI Assistant**. I can help answer questions about available services, your own appointments and live token status, wait-time explanations, and how to book or reschedule. How can I help you today?',
      source: 'welcome',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const sendMessage = async (textOverride) => {
    const messageText = (textOverride ?? input).trim();
    if (!messageText || sending) return;

    const nextMessages = [...messages, { role: 'user', content: messageText }];
    setMessages(nextMessages);
    setInput('');
    setSending(true);

    try {
      const historyPayload = nextMessages
        .filter((m) => m.source !== 'welcome')
        .slice(-8)
        .map((m) => ({ role: m.role, content: m.content }));

      const { data } = await api.post('/ai/chat', {
        message: messageText,
        history: historyPayload,
      });

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.data.reply,
          source: data.data.source,
          aiAvailable: data.data.aiAvailable,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            err.friendlyMessage ||
            'Unable to reach the AI assistant right now. Core booking and live queue features continue to work normally.',
          source: 'error',
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  return (
    <DashboardLayout
      title="QueueWise AI Assistant"
      subtitle="Powered by Google Gemini API with verified live access to only your own appointments"
    >
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Chat Card */}
        <div className="card lg:col-span-8 flex flex-col h-[calc(100vh-190px)] min-h-[500px] overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-3.5 flex items-center gap-3 bg-gradient-to-r from-indigo-50/60 to-purple-50/60">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">QueueWise AI Assistant</h2>
              <p className="text-xs text-slate-500">Privacy-scoped • Never invents slots or wait times</p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700">
                    <Bot className="h-4 w-4" />
                  </div>
                )}
                <div
                  className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-indigo-600 text-white rounded-br-sm'
                      : 'bg-slate-100 text-slate-800 rounded-bl-sm'
                  }`}
                >
                  {msg.content.replace(/\*\*/g, '')}
                  {msg.source === 'fallback' && (
                    <span className="mt-2 block text-[11px] font-medium text-amber-700">
                      Note: Gemini fallback response active.
                    </span>
                  )}
                </div>
                {msg.role === 'user' && (
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-800 text-white">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            ))}

            {sending && (
              <div className="flex gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-700">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="rounded-2xl rounded-bl-sm bg-slate-100 px-4 py-3 text-sm text-slate-500">
                  Thinking...
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form onSubmit={handleSubmit} className="border-t border-slate-100 p-4 bg-white flex gap-2.5">
            <input
              type="text"
              value={input}
              maxLength={800}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about services, your token, or how to book..."
              className="input-field flex-1"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="btn-primary shrink-0 px-4"
            >
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </div>

        {/* Prompt Suggestions Sidebar */}
        <div className="lg:col-span-4 space-y-4">
          <div className="card p-5">
            <h3 className="text-sm font-bold text-slate-900">Quick Questions</h3>
            <div className="mt-3 space-y-2">
              {SUGGESTED_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={sending}
                  onClick={() => sendMessage(q)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div className="card p-5 bg-slate-50/70">
            <div className="flex items-start gap-2.5">
              <Info className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-600 space-y-1.5">
                <p className="font-semibold text-slate-800">How QueueWise AI stays accurate</p>
                <p>
                  Wait-time estimates come directly from our backend queue engine using real service durations and queue counts.
                </p>
                <p>
                  Only your own appointments and active public services are shared with Gemini. No other customer data is ever accessible.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default AIAssistantPage;
