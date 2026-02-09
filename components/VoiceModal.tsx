
import React, { useState, useEffect, useRef } from 'react';
import { X, Mic, MicOff, Loader2, Save, Sparkles, Languages, Info, CheckCircle2, ListFilter, AlertCircle, PlayCircle } from 'lucide-react';
import { GoogleGenAI, LiveServerMessage, Modality, Type, FunctionDeclaration } from '@google/genai';
import { decode, decodeAudioData, encode, createPcmBlob, getVolume } from '../services/audio';
import { parseJournalEntry } from '../services/gemini';
import { JournalEntry, VoiceTranscriptPart } from '../types';
import { getCategoryStyles } from '../utils/colors';

interface VoiceModalProps {
  onClose: () => void;
  onFinish: (entries: JournalEntry[]) => void;
  date: Date;
}

const logActivityFunction: FunctionDeclaration = {
  name: 'log_activity',
  parameters: {
    type: Type.OBJECT,
    description: 'Logs a specific activity mentioned by the user.',
    properties: {
      activity: { type: Type.STRING, description: 'The name of the activity (e.g. "Gym", "Team Meeting").' },
      startTime: { type: Type.STRING, description: 'The start time in HH:mm format (24h).' },
      endTime: { type: Type.STRING, description: 'The end time in HH:mm format (24h).' },
      category: { type: Type.STRING, description: 'A tag or category for the activity.' },
      description: { type: Type.STRING, description: 'Optional extra details or notes.' },
      date: { type: Type.STRING, description: 'ISO date YYYY-MM-DD. Resolve relative terms like "yesterday"!' }
    },
    required: ['activity', 'startTime', 'endTime', 'category', 'date']
  }
};

const VoiceModal: React.FC<VoiceModalProps> = ({ onClose, onFinish, date }) => {
  const [hasStarted, setHasStarted] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [connError, setConnError] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<VoiceTranscriptPart[]>([]);
  const [stagedEntries, setStagedEntries] = useState<JournalEntry[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [volume, setVolume] = useState(0);

  const sessionRef = useRef<any>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  const formattedRefDate = date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const isoRefDate = date.toISOString().split('T')[0];

  const startSession = async () => {
    setConnError(null);
    setIsConnecting(true);
    setHasStarted(true);
    
    try {
      // AudioContext must be created/resumed in a user gesture (like this click)
      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      inputAudioCtxRef.current = inputCtx;

      const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      outputAudioCtxRef.current = outputCtx;
      
      // Ensure contexts are running
      if (inputCtx.state === 'suspended') await inputCtx.resume();
      if (outputCtx.state === 'suspended') await outputCtx.resume();

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          tools: [{ functionDeclarations: [logActivityFunction] }],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
          },
          systemInstruction: `You are an intelligent, proactive journaling biographer.
          Today's Date is ${formattedRefDate} (${isoRefDate}).
          
          CRITICAL INSTRUCTIONS:
          1. Use the 'log_activity' tool IMMEDIATELY when the user describes an activity with enough detail.
          2. Resolve relative dates based on ${isoRefDate}.
          3. Support English and Mandarin Chinese.
          4. Be warm and efficient. Your goal is to fill the user's schedule correctly.`,
          inputAudioTranscription: {},
          outputAudioTranscription: {}
        },
        callbacks: {
          onopen: () => {
            setIsConnecting(false);
            setIsActive(true);
            const source = inputCtx.createMediaStreamSource(stream);
            const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
            
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmBlob = createPcmBlob(inputData);
              sessionPromise.then(session => {
                if (session && session.sendRealtimeInput) {
                  session.sendRealtimeInput({ media: pcmBlob });
                }
              }).catch(() => {});
              setVolume(getVolume(inputData));
            };
            
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputCtx.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            if (message.toolCall) {
              for (const fc of message.toolCall.functionCalls) {
                if (fc.name === 'log_activity') {
                  const args = fc.args as any;
                  const newEntry: JournalEntry = {
                    id: Math.random().toString(36).substr(2, 9),
                    activity: args.activity,
                    startTime: args.startTime,
                    endTime: args.endTime,
                    category: args.category,
                    description: args.description || '',
                    date: args.date
                  };
                  setStagedEntries(prev => {
                    const exists = prev.some(e => e.activity === newEntry.activity && e.startTime === newEntry.startTime && e.date === newEntry.date);
                    return exists ? prev : [...prev, newEntry];
                  });

                  sessionPromise.then(s => {
                    s.sendToolResponse({
                      functionResponses: [{ id: fc.id, name: fc.name, response: { result: "success" } }]
                    });
                  });
                }
              }
            }

            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio && outputAudioCtxRef.current) {
              const ctx = outputAudioCtxRef.current;
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
              const audioBuffer = await decodeAudioData(decode(base64Audio), ctx, 24000, 1);
              const source = ctx.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(ctx.destination);
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += audioBuffer.duration;
              sourcesRef.current.add(source);
            }

            if (message.serverContent?.inputTranscription) {
              const text = message.serverContent.inputTranscription.text;
              if (text.trim()) setTranscript(prev => [...prev, { text, isUser: true }]);
            }
            if (message.serverContent?.outputTranscription) {
              const text = message.serverContent.outputTranscription.text;
              if (text.trim()) setTranscript(prev => [...prev, { text, isUser: false }]);
            }

            if (message.serverContent?.interrupted) {
              sourcesRef.current.forEach(s => { try { s.stop(); } catch(e){} });
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
            }
          },
          onerror: (e) => {
            console.error("Gemini Live Error:", e);
            setConnError("Connection error occurred. Please check your internet and API key.");
            setIsConnecting(false);
            setIsActive(false);
          },
          onclose: () => {
            setIsActive(false);
            setIsConnecting(false);
          },
        },
      });

      sessionRef.current = await sessionPromise;
    } catch (err) {
      console.error("Initialization failed:", err);
      setConnError("Could not initialize microphone or AI session. Ensure you have given permission.");
      setIsConnecting(false);
    }
  };

  const stopSession = () => {
    if (sessionRef.current) sessionRef.current.close();
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop());
    if (inputAudioCtxRef.current) inputAudioCtxRef.current.close();
    if (outputAudioCtxRef.current) outputAudioCtxRef.current.close();
    setIsActive(false);
    setIsConnecting(false);
    setVolume(0);
  };

  const handleFinish = async () => {
    stopSession();
    setIsProcessing(true);
    
    if (stagedEntries.length > 0) {
      onFinish(stagedEntries);
      onClose();
      return;
    }

    const fullTranscript = transcript.map(p => p.text).join(" ");
    if (fullTranscript.trim().length > 5) {
      try {
        const parsed = await parseJournalEntry(fullTranscript, isoRefDate);
        if (parsed.length > 0) {
          onFinish(parsed);
          onClose();
        } else {
          alert("I heard you, but I couldn't find specific activities. Try mentioning times and activity names!");
          setIsProcessing(false);
        }
      } catch (e) {
        setIsProcessing(false);
      }
    } else {
      onClose();
    }
  };

  useEffect(() => {
    // We don't auto-start here to avoid AudioContext issues on mobile.
    // User must click "Start"
    return () => stopSession();
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md">
      <div className="bg-white w-full max-w-4xl rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col md:flex-row h-[80vh] border border-white/20">
        
        {/* Left Side: Conversation & Controls */}
        <div className="flex-1 flex flex-col border-r border-slate-100 min-w-0 bg-white">
          {/* Header */}
          <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-gradient-to-br from-indigo-50/50 to-white">
            <div className="flex flex-col">
              <h2 className="text-xl font-bold flex items-center gap-2 text-slate-800">
                <div className="p-2 bg-indigo-600 rounded-xl text-white shadow-lg shadow-indigo-200">
                  <Sparkles size={18} />
                </div>
                Live Biographer
              </h2>
              <div className="flex items-center gap-3 mt-1.5">
                <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1">
                  <Languages size={10} /> EN & 中文
                </span>
                {isActive && (
                  <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full uppercase tracking-wider animate-pulse flex items-center gap-1">
                    <CheckCircle2 size={10} /> Live
                  </span>
                )}
              </div>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full text-slate-400">
              <X size={20} />
            </button>
          </div>

          {/* Chat Area */}
          <div className="flex-1 overflow-auto p-8 space-y-6 custom-scrollbar bg-slate-50/20">
            {!hasStarted && (
              <div className="flex flex-col items-center justify-center h-full space-y-6 text-center">
                <div className="w-24 h-24 bg-indigo-50 rounded-full flex items-center justify-center">
                  <PlayCircle className="text-indigo-600" size={64} />
                </div>
                <div className="max-w-xs">
                  <h3 className="text-xl font-bold text-slate-800">Ready to speak?</h3>
                  <p className="text-sm text-slate-500 mt-2">Tap below to wake up your personal biographer and start tracking your day with your voice.</p>
                </div>
                <button 
                  onClick={startSession}
                  className="px-10 py-4 bg-indigo-600 text-white rounded-[1.5rem] font-black text-lg shadow-xl shadow-indigo-200 hover:bg-indigo-700 transition-all active:scale-95"
                >
                  Start Biographer
                </button>
              </div>
            )}

            {isConnecting && (
              <div className="flex flex-col items-center justify-center h-full space-y-4">
                <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
                <p className="text-slate-600 font-bold animate-pulse uppercase tracking-widest text-xs">Waking up AI...</p>
              </div>
            )}

            {connError && (
              <div className="flex flex-col items-center justify-center h-full space-y-6 text-center px-4">
                <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center">
                  <AlertCircle size={32} />
                </div>
                <div className="max-w-xs">
                  <h3 className="text-lg font-bold text-slate-800">Connection Failed</h3>
                  <p className="text-xs text-slate-500 mt-2">{connError}</p>
                </div>
                <button 
                  onClick={startSession}
                  className="px-8 py-3 bg-slate-900 text-white rounded-xl font-bold text-sm shadow-lg hover:bg-slate-800 transition-all"
                >
                  Try Again
                </button>
              </div>
            )}

            {hasStarted && !isConnecting && !connError && transcript.length === 0 && (
              <div className="text-center py-20 space-y-6">
                <div className="relative inline-block">
                  <div className="absolute inset-0 bg-indigo-100 rounded-full animate-ping opacity-25"></div>
                  <div className="w-20 h-20 bg-white rounded-3xl shadow-sm border border-slate-100 flex items-center justify-center relative z-10 mx-auto">
                    <Mic className="text-indigo-500" size={32} />
                  </div>
                </div>
                <div className="space-y-2">
                  <p className="text-xl font-bold text-slate-800">I'm listening...</p>
                  <p className="text-slate-500 max-w-xs mx-auto text-sm leading-relaxed italic">
                    "Today I went to the gym at 8am and then had a meeting at 10."
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-4">
              {transcript.map((part, i) => (
                <div key={i} className={`flex ${part.isUser ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
                  <div className={`max-w-[85%] rounded-[1.25rem] px-5 py-3 text-sm shadow-sm transition-all ${
                    part.isUser 
                      ? 'bg-indigo-600 text-white rounded-br-none' 
                      : 'bg-white border border-slate-200 text-slate-800 rounded-bl-none'
                  }`}>
                    {part.text}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Controls */}
          {hasStarted && !connError && (
            <div className="p-8 bg-white border-t border-slate-100 space-y-6">
              <div className="flex items-center justify-center gap-8">
                <div className="flex-1 h-1 bg-slate-100 rounded-full overflow-hidden flex justify-end">
                  <div className="h-full bg-indigo-400 transition-all duration-75" style={{ width: `${Math.min(volume * 500, 100)}%` }}></div>
                </div>
                
                <button 
                  onClick={isActive ? stopSession : startSession}
                  className={`relative w-16 h-16 rounded-full flex items-center justify-center transition-all shadow-xl active:scale-90 ${
                    isActive ? 'bg-red-500 hover:bg-red-600' : 'bg-indigo-600 hover:bg-indigo-700'
                  }`}
                >
                  {isActive && <div className="absolute inset-0 rounded-full border-4 border-white/20 animate-ping"></div>}
                  {isActive ? <MicOff size={28} className="text-white" /> : <Mic size={28} className="text-white" />}
                </button>

                <div className="flex-1 h-1 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-400 transition-all duration-75" style={{ width: `${Math.min(volume * 500, 100)}%` }}></div>
                </div>
              </div>

              <div className="flex gap-4">
                <button 
                  disabled={isProcessing || (transcript.length === 0 && stagedEntries.length === 0)}
                  onClick={handleFinish}
                  className="flex-1 bg-slate-900 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-3 hover:bg-slate-800 transition-all disabled:opacity-20"
                >
                  {isProcessing ? <Loader2 size={20} className="animate-spin" /> : <Save size={20} />}
                  Confirm & Save
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Structured Data Panel */}
        <div className="hidden md:flex w-80 bg-slate-50 flex-col border-l border-slate-100">
          <div className="px-6 py-6 border-b border-slate-200 bg-white">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <ListFilter size={16} className="text-indigo-500" />
              Detected Activities
            </h3>
          </div>
          
          <div className="flex-1 overflow-auto p-4 space-y-3 custom-scrollbar">
            {stagedEntries.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center p-6 opacity-40">
                <CheckCircle2 size={32} className="text-slate-300 mb-2" />
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">No activities detected yet</p>
              </div>
            ) : (
              stagedEntries.map((entry, idx) => (
                <div key={idx} className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm animate-in slide-in-from-right-4">
                  <div className="flex justify-between items-start mb-1">
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full border uppercase ${getCategoryStyles(entry.category)}`}>
                      {entry.category}
                    </span>
                    <span className="text-[10px] font-black text-indigo-500">{entry.startTime}</span>
                  </div>
                  <h4 className="text-xs font-bold text-slate-800 truncate">{entry.activity}</h4>
                </div>
              ))
            )}
          </div>
          
          <div className="p-4 bg-indigo-600 text-white">
            <div className="flex items-center gap-2">
              <Sparkles size={14} />
              <span className="text-[11px] font-bold uppercase tracking-wider">AI Insight</span>
            </div>
            <p className="text-[10px] mt-1 leading-relaxed opacity-90">
              Mention specific times like "at 9 AM" or "for two hours" for better accuracy.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VoiceModal;
