import React, { useState, useEffect, useRef } from 'react';
import { 
  Bot, 
  Send, 
  Sparkles, 
  User, 
  FileText, 
  BookOpen, 
  Quote, 
  Layers, 
  Lightbulb, 
  HelpCircle, 
  ChevronRight, 
  RefreshCw, 
  ArrowRight,
  Code,
  CheckCircle2,
  Trash2,
  Film,
  Play,
  Bookmark,
  ShieldCheck,
  Zap
} from 'lucide-react';
import { useStudyMate } from '../../context/StudyMateContext';
import { retrieveAndGenerateAnswer } from '../../services/ragPipeline';
import { ChatMessage, ExplainPersona } from '../../types';
import { loadChatHistory, saveChatHistory } from '../../services/storage';
import { MarkdownRenderer } from './MarkdownRenderer';
import { TopicVideoRecommendations } from '../video/TopicVideoRecommendations';

export const AIChatInterface: React.FC = () => {
  const { 
    currentUser,
    documents, 
    subjects, 
    selectedSubjectId, 
    setSelectedSubjectId,
    selectedDocId,
    setSelectedDocId,
    globalSearch,
    setGlobalSearch,
    videoSearchTopic,
    setVideoSearchTopic
  } = useStudyMate();

  const [persona, setPersona] = useState<ExplainPersona>('college');
  const [chatViewMode, setChatViewMode] = useState<'chat' | 'videos'>('chat');
  const [currentTopicForVideos, setCurrentTopicForVideos] = useState<string>('Deadlocks & Banker\'s Algorithm');
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    return loadChatHistory(selectedDocId || undefined, selectedSubjectId || undefined);
  });
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // If global search came from navbar / hero, trigger query
  useEffect(() => {
    if (globalSearch && globalSearch.trim()) {
      handleSendMessage(globalSearch);
      setGlobalSearch('');
    }
  }, [globalSearch]);

  // Load chat history when subject / doc changes
  useEffect(() => {
    const history = loadChatHistory(selectedDocId || undefined, selectedSubjectId || undefined);
    if (history.length > 0) {
      setMessages(history);
    } else {
      const sub = subjects.find(s => s.id === selectedSubjectId);
      setMessages([
        {
          id: 'msg-welcome',
          sender: 'ai',
          text: `👋 Hello! I am your **GenAmigo Personal Tutor** ${sub ? `for **${sub.name}**` : ''}.\n\nAsk me anything about your uploaded notes, concepts, formulas, or past exams. I can also detect **what topics are NOT in your PDF** to make sure you have complete curriculum coverage!`,
          timestamp: new Date().toISOString(),
          scopeStatus: 'in_document',
          isInDocument: true,
          followUpSuggestions: [
            '🔍 What topics are NOT in this PDF?',
            'Explain deadlock like I am a beginner',
            'What is the difference between Inorder and Preorder traversal?'
          ]
        }
      ]);
    }
  }, [selectedSubjectId, selectedDocId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (queryText?: string) => {
    const textToSend = queryText || inputText;
    if (!textToSend.trim() || isLoading) return;

    setCurrentTopicForVideos(textToSend.trim());

    const userMessage: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toISOString()
    };

    const updated = [...messages, userMessage];
    setMessages(updated);
    setInputText('');
    setIsLoading(true);

    try {
      const activeSubject = subjects.find(s => s.id === selectedSubjectId);

      // Execute Production-Grade RAG Pipeline
      const ragResponse = await retrieveAndGenerateAnswer({
        query: textToSend,
        documents,
        selectedDocId,
        selectedSubjectId,
        chatHistory: messages,
        persona,
        userId: currentUser?.id
      });

      const aiMessage: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: ragResponse.answer,
        timestamp: new Date().toISOString(),
        citations: ragResponse.citations,
        diagram: ragResponse.diagram,
        analogy: ragResponse.analogy,
        scopeStatus: ragResponse.scopeStatus,
        isInDocument: ragResponse.isInDocument,
        confidence: ragResponse.confidence,
        confidenceScore: ragResponse.confidenceScore,
        missingTopicsList: ragResponse.missingTopicsList,
        followUpSuggestions: ragResponse.followUpSuggestions,
        persona
      };

      const finalMessages = [...updated, aiMessage];
      setMessages(finalMessages);
      saveChatHistory(finalMessages, selectedDocId || undefined, selectedSubjectId || undefined);

    } catch (err) {
      console.error('Chat error:', err);
      const errorMessage: ChatMessage = {
        id: `err-${Date.now()}`,
        sender: 'ai',
        text: 'Sorry, I encountered an issue processing your query. Please check your settings or try again.',
        timestamp: new Date().toISOString()
      };
      setMessages([...updated, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([]);
    saveChatHistory([], selectedDocId || undefined, selectedSubjectId || undefined);
  };

  const personasList: Array<{ id: ExplainPersona; label: string; icon: string; desc: string }> = [
    { id: 'college', label: 'College Tutor', icon: '🎓', desc: 'Academic rigor with clear definitions' },
    { id: 'beginner', label: '5-Year-Old / Beginner', icon: '👶', desc: 'Intuitive analogies & zero jargon' },
    { id: 'interview', label: 'Tech Interviewer', icon: '💼', desc: 'Complexity, trade-offs & edge cases' },
    { id: 'teacher', label: 'Professor Step-by-Step', icon: '🧑‍🏫', desc: 'Scaffolded pedagogical breakdown' },
    { id: 'speedrun', label: '30-Sec Speed Run', icon: '⚡', desc: 'Rapid bulleted TL;DR' },
    { id: 'deepdive', label: 'Deep Dive Master', icon: '📖', desc: 'Exhaustive textbook theoretical depth' }
  ];

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] max-w-5xl mx-auto transition-colors duration-200">
      
      {/* Top Controller Bar */}
      <div className="glass-panel rounded-2xl p-3.5 mb-4 space-y-3 shadow-sm bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-3">
          
          {/* Subject & Doc filter selector */}
          <div className="flex items-center gap-2 flex-wrap text-xs">
            <span className="font-bold text-slate-500 dark:text-slate-400">Context Source:</span>
            
            <select
              value={selectedSubjectId || 'all'}
              onChange={(e) => {
                const val = e.target.value === 'all' ? null : e.target.value;
                setSelectedSubjectId(val);
                setSelectedDocId(null);
              }}
              className="rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-slate-800 dark:text-slate-200 font-semibold focus:outline-none focus:border-indigo-500 shadow-sm"
            >
              <option value="all">🌐 All Subjects ({documents.length} notes)</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>{s.icon} {s.name}</option>
              ))}
            </select>

            {documents.length > 0 && (
              <select
                value={selectedDocId || 'all_docs'}
                onChange={(e) => setSelectedDocId(e.target.value === 'all_docs' ? null : e.target.value)}
                className="rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-slate-800 dark:text-slate-200 font-semibold focus:outline-none focus:border-indigo-500 max-w-[200px] truncate shadow-sm"
              >
                <option value="all_docs">📄 All Uploaded Notes</option>
                {documents.map((d) => (
                  <option key={d.id} value={d.id}>{d.title}</option>
                ))}
              </select>
            )}
          </div>

          {/* Clear history */}
          <button
            onClick={clearChat}
            className="flex items-center gap-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear History</span>
          </button>
        </div>

        {/* Top Segmented Mode Switcher: AI Chat vs Recommended YouTube Videos */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800/80 p-1 rounded-xl">
            <button
              onClick={() => setChatViewMode('chat')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                chatViewMode === 'chat'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Bot className="h-3.5 w-3.5" />
              <span>AI Tutor Chat</span>
            </button>

            <button
              onClick={() => setChatViewMode('videos')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                chatViewMode === 'videos'
                  ? 'bg-white dark:bg-slate-900 text-red-600 dark:text-red-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Film className="h-3.5 w-3.5 text-red-600 fill-current" />
              <span>Recommended YouTube Videos</span>
              <span className="px-1.5 py-0.2 rounded-full bg-red-100 dark:bg-red-950 text-[10px] font-mono font-bold text-red-600 dark:text-red-400">
                NEW
              </span>
            </button>
          </div>

          {chatViewMode === 'videos' && (
            <button
              onClick={() => setChatViewMode('chat')}
              className="flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              <span>← Back to AI Chat</span>
            </button>
          )}
        </div>

        {/* Persona Selector Strip (only in chat mode) */}
        {chatViewMode === 'chat' && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 flex-shrink-0">Persona:</span>
            {personasList.map((p) => {
              const isSelected = persona === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => setPersona(p.id)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                    isSelected
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  title={p.desc}
                >
                  <span>{p.icon}</span>
                  <span>{p.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Active Grounding Status Banner */}
        {chatViewMode === 'chat' && (
          <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-800/60 text-[11px] font-semibold text-indigo-900 dark:text-indigo-200">
            <div className="flex items-center gap-1.5 truncate">
              <Sparkles className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 flex-shrink-0" />
              <span className="truncate">
                {selectedDocId
                  ? `⚡ Grounded in "${documents.find(d => d.id === selectedDocId)?.title || 'Note'}" (${documents.find(d => d.id === selectedDocId)?.chunks?.length || 0} chunks, ${documents.find(d => d.id === selectedDocId)?.definitions?.length || 0} terms)`
                  : `⚡ Reading ${documents.length} uploaded notes (${documents.reduce((acc, d) => acc + (d.chunks?.length || 0), 0)} indexed chunks)`}
              </span>
            </div>
            {selectedDocId && (
              <button
                type="button"
                onClick={() => setSelectedDocId(null)}
                className="text-[10px] text-indigo-600 dark:text-indigo-400 hover:underline font-bold whitespace-nowrap"
              >
                Search All Notes
              </button>
            )}
          </div>
        )}
      </div>

      {/* Conditionally render Videos section or Chat Messages */}
      {chatViewMode === 'videos' ? (
        <div className="flex-1 overflow-y-auto pb-6">
          <TopicVideoRecommendations 
            initialTopic={currentTopicForVideos}
            subjectName={subjects.find(s => s.id === selectedSubjectId)?.name}
            onSelectTopic={(t) => setCurrentTopicForVideos(t)}
          />
        </div>
      ) : (
        <>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto space-y-4 pr-2 pb-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.sender === 'ai' && (
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 to-cyan-500 text-white flex-shrink-0 shadow-md shadow-indigo-500/20">
                <Bot className="h-5 w-5" />
              </div>
            )}

            <div className={`max-w-2xl space-y-3 ${
              msg.sender === 'user'
                ? 'rounded-2xl rounded-tr-sm bg-indigo-600 text-white p-4 shadow-md'
                : 'glass-panel rounded-2xl rounded-tl-sm p-5 text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm'
            }`}>
              {/* Scope & Grounding Badge with Confidence Level */}
              {msg.sender === 'ai' && (
                <div className="flex items-center gap-2 flex-wrap">
                  {msg.scopeStatus === 'gap_analysis' ? (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-purple-100 dark:bg-purple-950/80 border border-purple-300 dark:border-purple-800 text-purple-800 dark:text-purple-300 text-[10px] font-bold shadow-sm">
                      <Sparkles className="h-3 w-3 text-purple-600 dark:text-purple-400" />
                      <span>📋 Syllabus Gap Analysis (Topics NOT in PDF)</span>
                    </div>
                  ) : msg.scopeStatus === 'partially_in_document' ? (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-100 dark:bg-sky-950/80 border border-sky-300 dark:border-sky-800 text-sky-800 dark:text-sky-300 text-[10px] font-bold shadow-sm">
                      <span className="text-sky-600 dark:text-sky-400">⚡</span>
                      <span>Partially in Uploaded Notes</span>
                    </div>
                  ) : msg.scopeStatus === 'not_in_document' || msg.isInDocument === false ? (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950/80 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-[10px] font-bold shadow-sm">
                      <span className="text-amber-600 dark:text-amber-400">⚠️</span>
                      <span>Not in Uploaded PDF (General Curriculum)</span>
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold shadow-sm">
                      <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                      <span>Grounded in Uploaded PDF / Notes</span>
                    </div>
                  )}

                  {/* Confidence Pill */}
                  {msg.confidence && msg.scopeStatus !== 'not_in_document' && (
                    <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase border ${
                      msg.confidence === 'high'
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                        : msg.confidence === 'medium'
                        ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300'
                        : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}>
                      <ShieldCheck className="h-2.5 w-2.5" />
                      <span>{msg.confidence} Confidence</span>
                    </div>
                  )}
                </div>
              )}

              {/* Message text with Rich Markdown, Math & Code blocks */}
              <div className="font-sans">
                <MarkdownRenderer content={msg.text} />
              </div>

              {/* Missing Topics Actionable Card Grid */}
              {msg.missingTopicsList && msg.missingTopicsList.length > 0 && (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 uppercase tracking-wider">
                      <span>❌ Omitted / Missing Topics from this Material</span>
                    </span>
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">{msg.missingTopicsList.length} topics</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {msg.missingTopicsList.map((topic, idx) => (
                      <div key={idx} className="flex items-center justify-between p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs shadow-sm">
                        <span className="font-semibold text-slate-800 dark:text-slate-200 truncate mr-2 text-[11px]">• {topic}</span>
                        <button
                          type="button"
                          onClick={() => handleSendMessage(`Explain the missing topic: "${topic}"`)}
                          className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 whitespace-nowrap px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 transition-colors"
                        >
                          Learn →
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Analogy Box */}
              {msg.analogy && (
                <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 p-3 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
                  <Lightbulb className="h-4 w-4 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold uppercase tracking-wider text-[10px] text-amber-800 dark:text-amber-300 block mb-0.5">
                      Intuitive Analogy
                    </span>
                    <span className="font-medium">{msg.analogy}</span>
                  </div>
                </div>
              )}

              {/* ASCII / Visual Flow Diagram */}
              {msg.diagram && (
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    <Code className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span>Visual Architecture Diagram</span>
                  </div>
                  <pre className="rounded-xl bg-slate-900 dark:bg-slate-950 p-4 font-mono text-xs text-emerald-400 dark:text-emerald-300 border border-slate-800 dark:border-slate-800 overflow-x-auto leading-tight shadow-sm">
                    {msg.diagram}
                  </pre>
                </div>
              )}

              {/* Citations Grounding Chips with Page and Section info */}
              {msg.citations && msg.citations.length > 0 && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1">
                    <Quote className="h-3 w-3 text-indigo-600 dark:text-indigo-400" />
                    <span>Verified Citations ({msg.citations.length})</span>
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {msg.citations.map((cit, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs text-slate-700 dark:text-slate-300 shadow-xs hover:border-indigo-400 transition-colors"
                        title={cit.snippet}
                      >
                        <span className="font-bold text-indigo-700 dark:text-indigo-300">
                          [{idx + 1}] {cit.docTitle}
                        </span>
                        {cit.pageNumber !== undefined && cit.pageNumber !== null && (
                          <span className="px-1.5 py-0.2 rounded-md bg-indigo-100 dark:bg-indigo-950/80 text-[10px] font-mono font-bold text-indigo-700 dark:text-indigo-300">
                            Page {cit.pageNumber}
                          </span>
                        )}
                        {cit.sectionTitle && (
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 truncate max-w-[120px]">
                            · {cit.sectionTitle}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Follow-up Suggestions */}
              {msg.followUpSuggestions && msg.followUpSuggestions.length > 0 && (
                <div className="pt-2 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Suggested Next Questions:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {msg.followUpSuggestions.map((sug, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSendMessage(sug)}
                        className="rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/80 transition-colors text-left shadow-sm"
                      >
                        → {sug}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Watch Recommended YouTube Videos on this topic CTA */}
              {msg.sender === 'ai' && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      // Extract key topic from query or default
                      const subName = subjects.find(s => s.id === selectedSubjectId)?.name;
                      setChatViewMode('videos');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-800/80 hover:bg-red-100 dark:hover:bg-red-900 text-red-700 dark:text-red-300 text-xs font-bold transition-all shadow-2xs group/btn"
                  >
                    <Film className="h-3.5 w-3.5 text-red-600 fill-current" />
                    <span>🎬 Watch Recommended YouTube Videos on this Topic</span>
                    <ArrowRight className="h-3 w-3 group-hover/btn:translate-x-0.5 transition-transform" />
                  </button>
                </div>
              )}

              <div className={`text-[10px] text-right font-medium ${msg.sender === 'user' ? 'text-indigo-200' : 'text-slate-400 dark:text-slate-500'}`}>
                {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>

            {msg.sender === 'user' && (
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex-shrink-0 shadow-sm">
                <User className="h-5 w-5" />
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex gap-3 items-center text-slate-600 dark:text-slate-400 text-xs">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 shadow-sm">
              <Bot className="h-5 w-5 animate-pulse" />
            </div>
            <div className="glass-panel rounded-xl px-4 py-3 flex items-center gap-2 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="h-2 w-2 rounded-full bg-indigo-600 animate-bounce" />
              <div className="h-2 w-2 rounded-full bg-indigo-600 animate-bounce [animation-delay:0.2s]" />
              <div className="h-2 w-2 rounded-full bg-indigo-600 animate-bounce [animation-delay:0.4s]" />
              <span className="ml-1 font-mono text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">Searching notes & reasoning...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Message Input Box */}
      <form onSubmit={(e) => { e.preventDefault(); handleSendMessage(); }} className="pt-2">
        <div className="relative flex items-center rounded-2xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 p-2 shadow-lg shadow-indigo-500/5 dark:shadow-black/40 focus-within:border-indigo-500 focus-within:ring-4 focus-within:ring-indigo-500/15 transition-all">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={`Ask GenAmigo about your notes (Persona: ${persona})...`}
            className="w-full bg-transparent px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none font-medium"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isLoading}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white shadow-md shadow-indigo-600/25 transition-all flex-shrink-0"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
      </>
      )}

    </div>
  );
};
