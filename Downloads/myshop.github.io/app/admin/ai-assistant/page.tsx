'use client';

import { useState, useRef, useEffect } from 'react';
import { 
  Plus, 
  Send, 
  Image, 
  Video, 
  Music, 
  FileText, 
  ChevronRight,
  Sparkles,
  Settings,
  Copy,
  Check,
  X,
  Trash2,
  PlusCircle,
  AlertCircle,
  Download,
  RotateCcw
} from 'lucide-react';
import MarkdownRenderer from '@/components/MarkdownRenderer';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface PromptTemplate {
  id: string;
  name: string;
  template: string;
  enabled: boolean;
}

interface AIConfig {
  provider: string;
  apiKey: string;
  endpoint: string;
  model: string;
  temperature: number;
  maxTokens: number;
  systemPrompt: string;
}

interface OllamaModel {
  name: string;
  size: number;
  modified_at: string;
}

const defaultPrompts: PromptTemplate[] = [
  { id: '1', name: 'Blog Post', template: 'Write a blog post about...', enabled: true },
  { id: '2', name: 'Product Description', template: 'Create a product description for...', enabled: true },
  { id: '3', name: 'Email Template', template: 'Write an email about...', enabled: true },
  { id: '4', name: 'Social Media Post', template: 'Create a social media post about...', enabled: true },
  { id: '5', name: 'Newsletter', template: 'Write a newsletter about...', enabled: true },
];

const defaultAIConfig: AIConfig = {
  provider: 'ollama',
  apiKey: '',
  endpoint: 'http://localhost:11434/api/chat',
  model: 'llama3.2',
  temperature: 0.7,
  maxTokens: 2000,
  systemPrompt: 'You are a helpful AI assistant.',
};

export default function AIAssistantPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showPromptsSubmenu, setShowPromptsSubmenu] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [streamingMessage, setStreamingMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const [showSettings, setShowSettings] = useState(false);
  const [activeSettingsTab, setActiveSettingsTab] = useState<'prompts' | 'ai'>('prompts');
  const [prompts, setPrompts] = useState<PromptTemplate[]>(defaultPrompts);
  const [aiConfig, setAIConfig] = useState<AIConfig>(defaultAIConfig);
  const [newPromptName, setNewPromptName] = useState('');
  const [newPromptTemplate, setNewPromptTemplate] = useState('');
  const [ollamaModels, setOllamaModels] = useState<OllamaModel[]>([]);
  const [isLoadingModels, setIsLoadingModels] = useState(false);
  const [customModel, setCustomModel] = useState('');

  useEffect(() => {
    const savedPrompts = localStorage.getItem('ai_prompts');
    const savedConfig = localStorage.getItem('ai_config');
    if (savedPrompts) setPrompts(JSON.parse(savedPrompts));
    if (savedConfig) setAIConfig({ ...defaultAIConfig, ...JSON.parse(savedConfig) });
  }, []);

  const saveSettings = () => {
    localStorage.setItem('ai_prompts', JSON.stringify(prompts));
    localStorage.setItem('ai_config', JSON.stringify(aiConfig));
    setShowSettings(false);
  };

  const fetchOllamaModels = async () => {
    setIsLoadingModels(true);
    try {
      const response = await fetch('http://localhost:11434/api/tags');
      if (response.ok) {
        const data = await response.json();
        setOllamaModels(data.models || []);
        if (data.models?.length > 0) {
          const modelNames = data.models.map((m: OllamaModel) => m.name);
          if (!modelNames.includes(aiConfig.model)) {
            setAIConfig(prev => ({ ...prev, model: data.models[0].name }));
          }
        }
      }
    } catch (err) {
      console.error('Failed to fetch Ollama models:', err);
    } finally {
      setIsLoadingModels(false);
    }
  };

  useEffect(() => {
    if (showSettings && aiConfig.provider === 'ollama') {
      fetchOllamaModels();
    }
  }, [showSettings, aiConfig.provider]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingMessage]);

  const buildMessagesArray = (userMessage: string) => {
    const msgs: { role: string; content: string }[] = [];
    if (aiConfig.systemPrompt?.trim()) {
      msgs.push({ role: 'system', content: aiConfig.systemPrompt });
    }
    messages.forEach(m => {
      msgs.push({ role: m.role, content: m.content });
    });
    msgs.push({ role: 'user', content: userMessage });
    return msgs;
  };

  const callOllamaAPI = async (userMessage: string, onStream: (text: string) => void): Promise<string> => {
    const endpoint = aiConfig.endpoint || 'http://localhost:11434/api/chat';
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: aiConfig.model || 'llama3.2',
        messages: buildMessagesArray(userMessage),
        stream: true,
        options: { temperature: aiConfig.temperature, num_predict: aiConfig.maxTokens }
      })
    });
    if (!response.ok) throw new Error('Ollama API error: ' + response.status);
    const reader = response.body?.getReader();
    if (!reader) throw new Error('No response body');
    let fullContent = '';
    const decoder = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split('\n').filter(line => line.trim());
      for (const line of lines) {
        try {
          const data = JSON.parse(line);
          if (data.message?.content) {
            fullContent += data.message.content;
            onStream(fullContent);
          }
        } catch {}
      }
    }
    return fullContent || 'No response from Ollama';
  };

  const callOpenAIAPI = async (userMessage: string, onStream: (text: string) => void): Promise<string> => {
    const endpoint = aiConfig.endpoint || 'https://api.openai.com/v1/chat/completions';
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + aiConfig.apiKey
      },
      body: JSON.stringify({
        model: aiConfig.model || 'gpt-4',
        messages: buildMessagesArray(userMessage),
        temperature: aiConfig.temperature,
        max_tokens: aiConfig.maxTokens,
        stream: true
      })
    });
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error?.message || 'OpenAI API error: ' + response.status);
    }
    const reader = response.body?.getReader();
    if (!reader) throw new Error('No response body');
    let fullContent = '';
    const decoder = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split('\n').filter(line => line.startsWith('data: '));
      for (const line of lines) {
        const data = line.replace('data: ', '');
        if (data === '[DONE]') continue;
        try {
          const parsed = JSON.parse(data);
          const content = parsed.choices?.[0]?.delta?.content;
          if (content) {
            fullContent += content;
            onStream(fullContent);
          }
        } catch {}
      }
    }
    return fullContent || 'No response from OpenAI';
  };

  const callCustomAPI = async (userMessage: string): Promise<string> => {
    if (!aiConfig.endpoint) throw new Error('Custom endpoint URL is required');
    const response = await fetch(aiConfig.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(aiConfig.apiKey && { 'Authorization': 'Bearer ' + aiConfig.apiKey })
      },
      body: JSON.stringify({
        message: userMessage,
        model: aiConfig.model,
        temperature: aiConfig.temperature,
        max_tokens: aiConfig.maxTokens,
        system_prompt: aiConfig.systemPrompt,
        history: messages
      })
    });
    if (!response.ok) throw new Error('API error: ' + response.status);
    const data = await response.json();
    return data.response || data.message || data.content || JSON.stringify(data);
  };

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date(),
    };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    setShowMenu(false);
    setError(null);
    setStreamingMessage('');

    try {
      let response: string;
      const onStream = (text: string) => setStreamingMessage(text);

      switch (aiConfig.provider) {
        case 'ollama':
          response = await callOllamaAPI(userMessage.content, onStream);
          break;
        case 'openai':
          if (!aiConfig.apiKey) throw new Error('OpenAI API key is required. Add it in Settings.');
          response = await callOpenAIAPI(userMessage.content, onStream);
          break;
        case 'anthropic':
          if (!aiConfig.apiKey) throw new Error('Anthropic API key is required. Add it in Settings.');
          response = await callOpenAIAPI(userMessage.content, onStream);
          break;
        case 'custom':
          response = await callCustomAPI(userMessage.content);
          break;
        default:
          response = await callOllamaAPI(userMessage.content, onStream);
      }

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: response,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, assistantMessage]);
      setStreamingMessage('');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to get response';
      setError(errorMessage);
      console.error('AI API Error:', err);
    } finally {
      setIsLoading(false);
      setStreamingMessage('');
    }
  };

  const handlePromptSelect = (template: string) => {
    setInput(template);
    setShowMenu(false);
    setShowPromptsSubmenu(false);
  };

  const copyToClipboard = async (text: string, id: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const clearChat = () => {
    setMessages([]);
    setError(null);
    setStreamingMessage('');
    setShowMenu(false);
  };

  const exportAsJSON = () => {
    const exportData = {
      exportedAt: new Date().toISOString(),
      config: { provider: aiConfig.provider, model: aiConfig.model, systemPrompt: aiConfig.systemPrompt },
      messages: messages.map(m => ({ role: m.role, content: m.content, timestamp: m.timestamp }))
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'chat-export-' + new Date().toISOString().split('T')[0] + '.json';
    a.click();
    URL.revokeObjectURL(url);
    setShowMenu(false);
  };

  const exportAsMarkdown = () => {
    let markdown = '# Chat Export\n\n**Exported:** ' + new Date().toLocaleString() + '\n**Provider:** ' + aiConfig.provider + '\n**Model:** ' + aiConfig.model + '\n\n---\n\n';
    messages.forEach(m => {
      const role = m.role === 'user' ? '**You:**' : '**Assistant:**';
      markdown += role + '\n\n' + m.content + '\n\n---\n\n';
    });
    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'chat-export-' + new Date().toISOString().split('T')[0] + '.md';
    a.click();
    URL.revokeObjectURL(url);
    setShowMenu(false);
  };

  const addNewPrompt = () => {
    if (!newPromptName.trim() || !newPromptTemplate.trim()) return;
    setPrompts(prev => [...prev, { id: Date.now().toString(), name: newPromptName, template: newPromptTemplate, enabled: true }]);
    setNewPromptName('');
    setNewPromptTemplate('');
  };

  const deletePrompt = (id: string) => setPrompts(prev => prev.filter(p => p.id !== id));
  const togglePrompt = (id: string) => setPrompts(prev => prev.map(p => p.id === id ? { ...p, enabled: !p.enabled } : p));
  const enabledPrompts = prompts.filter(p => p.enabled);

  const getModelOptions = () => {
    switch (aiConfig.provider) {
      case 'ollama':
        return [
          { value: 'llama3.2', label: 'Llama 3.2' },
          { value: 'llama3.1', label: 'Llama 3.1' },
          { value: 'mistral', label: 'Mistral' },
          { value: 'mixtral', label: 'Mixtral' },
        ];
      case 'openai':
        return [
          { value: 'gpt-4o', label: 'GPT-4o' },
          { value: 'gpt-4', label: 'GPT-4' },
          { value: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo' },
        ];
      case 'anthropic':
        return [
          { value: 'claude-3-5-sonnet-20241022', label: 'Claude 3.5 Sonnet' },
          { value: 'claude-3-opus-20240229', label: 'Claude 3 Opus' },
        ];
      default:
        return [{ value: 'custom', label: 'Custom Model' }];
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-200px)] min-h-[400px]">
      {showSettings && (
        <>
          <div className="fixed inset-0 bg-black/50 z-40" onClick={() => setShowSettings(false)} />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="glass-card rounded-2xl w-full max-w-md max-h-[80vh] overflow-hidden flex flex-col">
              <div className="flex items-center justify-between p-4 border-b border-white/10">
                <h2 className="font-bold gradient-text">Settings</h2>
                <button onClick={() => setShowSettings(false)} className="p-2 rounded-lg hover:bg-white/10"><X className="w-5 h-5" /></button>
              </div>
              <div className="flex border-b border-white/10">
                <button onClick={() => setActiveSettingsTab('prompts')} className={'flex-1 py-3 text-sm font-medium ' + (activeSettingsTab === 'prompts' ? 'text-accent-green border-b-2 border-accent-green' : 'text-gray-400')}>Prompts</button>
                <button onClick={() => setActiveSettingsTab('ai')} className={'flex-1 py-3 text-sm font-medium ' + (activeSettingsTab === 'ai' ? 'text-accent-green border-b-2 border-accent-green' : 'text-gray-400')}>AI Configuration</button>
              </div>
              <div className="flex-1 overflow-y-auto p-4">
                {activeSettingsTab === 'prompts' ? (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      {prompts.map((prompt) => (
                        <div key={prompt.id} className={'flex items-center justify-between p-3 rounded-xl border ' + (prompt.enabled ? 'border-white/20 bg-white/5' : 'border-white/10 bg-white/5 opacity-50')}>
                          <div className="flex items-center gap-3">
                            <button onClick={() => togglePrompt(prompt.id)} className={'w-4 h-4 rounded border ' + (prompt.enabled ? 'bg-accent-green border-accent-green' : 'border-gray-400')} />
                            <span className="text-sm">{prompt.name}</span>
                          </div>
                          <button onClick={() => deletePrompt(prompt.id)} className="p-1 rounded hover:bg-red-500/20 text-red-400"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      ))}
                    </div>
                    <div className="border-t border-white/10 pt-4">
                      <h3 className="text-sm font-medium mb-3">Add Custom Prompt</h3>
                      <input type="text" value={newPromptName} onChange={(e) => setNewPromptName(e.target.value)} placeholder="Prompt name..." className="w-full px-3 py-2 rounded-lg border border-white/20 bg-white/5 text-sm mb-2 focus:border-accent-green focus:outline-none" />
                      <input type="text" value={newPromptTemplate} onChange={(e) => setNewPromptTemplate(e.target.value)} placeholder="Template text..." className="w-full px-3 py-2 rounded-lg border border-white/20 bg-white/5 text-sm mb-2 focus:border-accent-green focus:outline-none" />
                      <button onClick={addNewPrompt} disabled={!newPromptName.trim() || !newPromptTemplate.trim()} className="flex items-center gap-2 px-3 py-2 rounded-lg gradient-bg text-white text-sm disabled:opacity-50"><PlusCircle className="w-4 h-4" /> Add Prompt</button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div><label className="text-xs text-gray-400 mb-1 block">Provider</label><select value={aiConfig.provider} onChange={(e) => setAIConfig(prev => ({ ...prev, provider: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-white/20 bg-white/5 text-sm focus:border-accent-green focus:outline-none"><option value="ollama">Ollama (Local)</option><option value="openai">OpenAI</option><option value="anthropic">Anthropic</option><option value="custom">Custom / n8n</option></select></div>
                    <div><label className="text-xs text-gray-400 mb-1 block">System Prompt</label><textarea value={aiConfig.systemPrompt} onChange={(e) => setAIConfig(prev => ({ ...prev, systemPrompt: e.target.value }))} placeholder="You are a helpful AI assistant..." rows={3} className="w-full px-3 py-2 rounded-lg border border-white/20 bg-white/5 text-sm focus:border-accent-green focus:outline-none resize-none" /></div>
                    {aiConfig.provider !== 'ollama' && <div><label className="text-xs text-gray-400 mb-1 block">API Key</label><input type="password" value={aiConfig.apiKey} onChange={(e) => setAIConfig(prev => ({ ...prev, apiKey: e.target.value }))} placeholder="sk-..." className="w-full px-3 py-2 rounded-lg border border-white/20 bg-white/5 text-sm focus:border-accent-green focus:outline-none" /></div>}
                    <div><label className="text-xs text-gray-400 mb-1 block">{aiConfig.provider === 'ollama' ? 'Ollama Endpoint' : aiConfig.provider === 'custom' ? 'Webhook URL' : 'Endpoint URL'}</label><input type="text" value={aiConfig.endpoint} onChange={(e) => setAIConfig(prev => ({ ...prev, endpoint: e.target.value }))} placeholder="http://localhost:11434/api/chat" className="w-full px-3 py-2 rounded-lg border border-white/20 bg-white/5 text-sm focus:border-accent-green focus:outline-none" /></div>
                    <div><label className="text-xs text-gray-400 mb-1 block">{aiConfig.provider === 'ollama' ? 'Installed Models' : 'Model'}</label>
                      {aiConfig.provider === 'ollama' ? (
                        isLoadingModels ? <div className="text-sm text-gray-400 py-2">Loading models...</div> :
                        ollamaModels.length > 0 ? (
                          <select value={aiConfig.model} onChange={(e) => setAIConfig(prev => ({ ...prev, model: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-white/20 bg-white/5 text-sm focus:border-accent-green focus:outline-none">
                            {ollamaModels.map(model => <option key={model.name} value={model.name}>{model.name} ({(model.size / 1e9).toFixed(1)} GB)</option>)}
                          </select>
                        ) : <input type="text" value={customModel} onChange={(e) => { setCustomModel(e.target.value); setAIConfig(prev => ({ ...prev, model: e.target.value })); }} placeholder="Enter model name" className="w-full px-3 py-2 rounded-lg border border-white/20 bg-white/5 text-sm focus:border-accent-green focus:outline-none" />
                      ) : (
                        <select value={aiConfig.model} onChange={(e) => setAIConfig(prev => ({ ...prev, model: e.target.value }))} className="w-full px-3 py-2 rounded-lg border border-white/20 bg-white/5 text-sm focus:border-accent-green focus:outline-none">
                          {getModelOptions().map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                        </select>
                      )}
                    </div>
                    <div><label className="text-xs text-gray-400 mb-1 block">Temperature: {aiConfig.temperature}</label><input type="range" min="0" max="1" step="0.1" value={aiConfig.temperature} onChange={(e) => setAIConfig(prev => ({ ...prev, temperature: parseFloat(e.target.value) }))} className="w-full accent-accent-green" /></div>
                    <div><label className="text-xs text-gray-400 mb-1 block">Max Tokens</label><input type="number" value={aiConfig.maxTokens} onChange={(e) => setAIConfig(prev => ({ ...prev, maxTokens: parseInt(e.target.value) || 2000 }))} className="w-full px-3 py-2 rounded-lg border border-white/20 bg-white/5 text-sm focus:border-accent-green focus:outline-none" /></div>
                  </div>
                )}
              </div>
              <div className="flex gap-2 p-4 border-t border-white/10">
                <button onClick={() => setShowSettings(false)} className="flex-1 py-2 rounded-lg border border-white/20 text-sm hover:bg-white/10">Cancel</button>
                <button onClick={saveSettings} className="flex-1 py-2 rounded-lg gradient-bg text-white text-sm hover:opacity-90">Save</button>
              </div>
            </div>
          </div>
        </>
      )}

      {error && <div className="mb-3 p-3 rounded-xl bg-red-500/10 border border-red-500/20 flex items-start gap-2"><AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" /><p className="text-sm text-red-400">{error}</p></div>}

      <div className="flex-1 overflow-y-auto space-y-3 mb-4 pr-1">
        {messages.length === 0 && !streamingMessage && <div className="flex items-center justify-center h-full"><p className="text-gray-400 text-sm">Start a conversation...</p></div>}
        {messages.map((message) => (
          <div key={message.id} className={'flex ' + (message.role === 'user' ? 'justify-end' : 'justify-start')}>
            <div className={'rounded-2xl p-3 max-w-[85%] ' + (message.role === 'user' ? 'gradient-bg text-white rounded-br-md' : 'glass-card rounded-bl-md')}>
              {message.role === 'assistant' ? <MarkdownRenderer content={message.content} /> : <p className="text-sm whitespace-pre-wrap">{message.content}</p>}
              {message.role === 'assistant' && (
                <button onClick={() => copyToClipboard(message.content, message.id)} className="mt-2 flex items-center gap-1 text-xs text-gray-400 hover:text-accent-green">
                  {copiedId === message.id ? <><Check className="w-3 h-3" /> Copied!</> : <><Copy className="w-3 h-3" /> Copy</>}
                </button>
              )}
            </div>
          </div>
        ))}
        {streamingMessage && <div className="flex justify-start"><div className="glass-card rounded-2xl rounded-bl-md p-3 max-w-[85%]"><MarkdownRenderer content={streamingMessage} /><span className="inline-block w-1.5 h-4 bg-accent-green animate-pulse ml-1" /></div></div>}
        {isLoading && !streamingMessage && <div className="flex justify-start"><div className="glass-card rounded-2xl rounded-bl-md px-4 py-3"><div className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-pulse" /><span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-pulse" style={{ animationDelay: '150ms' }} /><span className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-pulse" style={{ animationDelay: '300ms' }} /></div></div></div>}
        <div ref={messagesEndRef} />
      </div>

      <div className="relative">
        {showMenu && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => { setShowMenu(false); setShowPromptsSubmenu(false); }} />
            <div className="absolute bottom-full left-0 mb-2 w-56 glass-card rounded-xl p-2 z-50 shadow-xl">
              <button className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-white/10 text-left"><Image className="w-4 h-4 text-accent-green" /><span className="text-sm">Image Upload</span></button>
              <button className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-white/10 text-left"><Video className="w-4 h-4 text-accent-green" /><span className="text-sm">Video Upload</span></button>
              <button className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-white/10 text-left"><Music className="w-4 h-4 text-accent-green" /><span className="text-sm">Audio Upload</span></button>
              <button className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-white/10 text-left"><FileText className="w-4 h-4 text-accent-green" /><span className="text-sm">File Upload</span></button>
              <div className="border-t border-white/10 my-2" />
              <div className="relative">
                <button className="flex items-center justify-between w-full px-3 py-2 rounded-lg hover:bg-white/10 text-left" onClick={() => setShowPromptsSubmenu(!showPromptsSubmenu)}>
                  <div className="flex items-center gap-3"><Sparkles className="w-4 h-4 text-accent-green" /><span className="text-sm">Prompts</span></div>
                  <ChevronRight className={'w-4 h-4 transition-transform ' + (showPromptsSubmenu ? 'rotate-90' : '')} />
                </button>
                {showPromptsSubmenu && (
                  <div className="pl-4 mt-1 space-y-1">
                    {enabledPrompts.map((prompt) => (
                      <button key={prompt.id} onClick={() => handlePromptSelect(prompt.template)} className="flex items-center gap-2 w-full px-3 py-1.5 rounded-lg hover:bg-white/10 text-left text-sm text-gray-400"><span className="w-1 h-1 bg-accent-green rounded-full" />{prompt.name}</button>
                    ))}
                  </div>
                )}
              </div>
              <div className="border-t border-white/10 my-2" />
              <button onClick={clearChat} className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-white/10 text-left"><RotateCcw className="w-4 h-4 text-yellow-500" /><span className="text-sm">Clear Chat</span></button>
              <button onClick={exportAsJSON} className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-white/10 text-left"><Download className="w-4 h-4 text-blue-400" /><span className="text-sm">Export JSON</span></button>
              <button onClick={exportAsMarkdown} className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-white/10 text-left"><FileText className="w-4 h-4 text-purple-400" /><span className="text-sm">Export Markdown</span></button>
              <div className="border-t border-white/10 my-2" />
              <button onClick={() => { setShowMenu(false); setShowSettings(true); }} className="flex items-center gap-3 w-full px-3 py-2 rounded-lg hover:bg-white/10 text-left"><Settings className="w-4 h-4 text-accent-green" /><span className="text-sm">Settings</span></button>
            </div>
          </>
        )}

        <div className="glass-card rounded-xl p-2 flex items-center gap-2">
          <button onClick={() => setShowMenu(!showMenu)} className="p-2 rounded-lg hover:bg-white/10"><Plus className="w-5 h-5" /></button>
          <input type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()} placeholder="Type a message..." className="flex-1 bg-transparent border-none outline-none text-sm placeholder:text-gray-400" />
          <button onClick={handleSend} disabled={!input.trim() || isLoading} className="p-2 rounded-lg gradient-bg text-white disabled:opacity-50 disabled:cursor-not-allowed"><Send className="w-5 h-5" /></button>
        </div>
      </div>
    </div>
  );
}
