import React, { useState, useEffect, useCallback } from 'react';
import { Mic, Send, Sparkles, Plus, Moon, Sun } from 'lucide-react';
import { generateAffirmationAudio } from './services/gemini';
import { saveAffirmation, getAllAffirmations, deleteAffirmation } from './services/idb';
import { AffirmationCard } from './components/AffirmationCard';
import { VoiceRecorder } from './components/VoiceRecorder';
import { Affirmation } from './types';

function App() {
  const [input, setInput] = useState('');
  const [affirmations, setAffirmations] = useState<Affirmation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);
  const [hasVoiceProfile, setHasVoiceProfile] = useState(false);

  const loadAffirmations = useCallback(async () => {
    try {
      const data = await getAllAffirmations();
      setAffirmations(data);
    } catch (error) {
      console.error("Failed to load affirmations", error);
    }
  }, []);

  useEffect(() => {
    loadAffirmations();
    const storedProfile = localStorage.getItem('hasVoiceProfile');
    if (storedProfile === 'true') {
      setHasVoiceProfile(true);
    }
  }, [loadAffirmations]);

  const handleGenerate = async () => {
    if (!input.trim()) return;

    // Check for voice profile first
    if (!hasVoiceProfile) {
      setShowVoiceRecorder(true);
      return;
    }

    setIsLoading(true);
    try {
      // Generate audio using Gemini TTS
      const audioBase64 = await generateAffirmationAudio(input.trim());

      const newAffirmation: Affirmation = {
        id: crypto.randomUUID(),
        text: input.trim(),
        audioBase64,
        createdAt: Date.now(),
      };

      await saveAffirmation(newAffirmation);
      setAffirmations(prev => [newAffirmation, ...prev]);
      setInput('');
    } catch (error) {
      console.error("Generation failed:", error);
      alert("生成失败，请检查网络设置或 API Key。");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("确定要删除这条语音吗？")) {
      await deleteAffirmation(id);
      setAffirmations(prev => prev.filter(item => item.id !== id));
    }
  };

  const handleVoiceSaved = () => {
    setHasVoiceProfile(true);
    // If the user had text ready, automatically proceed to generate
    if (input.trim().length > 0) {
       // We don't auto-call handleGenerate here to avoid async state loops, 
       // just let the user click send again now that profile is saved.
    }
  };

  return (
    <div className="pb-32 px-4 max-w-xl mx-auto">
      {/* Header */}
      <header className="pt-8 pb-6 sticky top-0 bg-[#0f0c29]/90 backdrop-blur-md z-10 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-white/60">
            潜意识回响
          </h1>
          <p className="text-xs text-accent/80 tracking-wider uppercase mt-1">重塑潜意识</p>
        </div>
        
        <button
          onClick={() => setShowVoiceRecorder(true)}
          className={`relative p-2 rounded-full border transition-all ${
            hasVoiceProfile 
              ? 'border-accent/30 bg-accent/10 text-accent' 
              : 'border-white/20 text-white/60 hover:text-white hover:bg-white/10'
          }`}
        >
          <Mic size={20} />
          {!hasVoiceProfile && (
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse" />
          )}
        </button>
      </header>

      {/* Main Content */}
      <main className="space-y-4 min-h-[60vh]">
        {affirmations.length === 0 && !isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 text-center opacity-50">
            <Sparkles size={48} className="mb-4 text-accent animate-pulse-slow" />
            <h3 className="text-xl font-medium mb-2">开启潜意识之旅</h3>
            <p className="text-sm max-w-xs">
              在下方添加你的第一条自我对话。建议早晚反复收听，以强化潜意识。
            </p>
          </div>
        ) : (
          affirmations.map(item => (
            <AffirmationCard 
              key={item.id} 
              data={item} 
              onDelete={handleDelete} 
            />
          ))
        )}

        {isLoading && (
          <div className="bg-white/5 border border-white/10 rounded-2xl p-6 mb-4 animate-pulse">
            <div className="h-4 bg-white/20 rounded w-3/4 mb-4"></div>
            <div className="h-2 bg-white/10 rounded w-full mb-6"></div>
            <div className="flex justify-between items-center">
              <div className="h-3 bg-white/10 rounded w-20"></div>
              <div className="h-10 w-10 bg-white/10 rounded-full"></div>
            </div>
            <div className="mt-4 text-center text-xs text-accent">
              正在根据您的声纹合成语音...
            </div>
          </div>
        )}
      </main>

      {/* Input Area */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-[#0f0c29] via-[#0f0c29] to-transparent z-20">
        <div className="max-w-xl mx-auto relative">
          <div className="absolute inset-0 bg-accent/20 blur-2xl rounded-full opacity-20 pointer-events-none"></div>
          <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl p-2 flex items-end gap-2 shadow-2xl">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="在此输入你想对自己说的话..."
              className="bg-transparent text-white w-full p-3 max-h-32 min-h-[56px] focus:outline-none resize-none placeholder:text-white/30 text-lg"
              rows={1}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleGenerate();
                }
              }}
            />
            <button
              onClick={handleGenerate}
              disabled={isLoading || !input.trim()}
              className={`p-3 rounded-xl mb-1 transition-all flex-shrink-0 ${
                input.trim() 
                  ? 'bg-accent text-black shadow-[0_0_20px_rgba(0,210,255,0.4)] hover:scale-105 active:scale-95' 
                  : 'bg-white/10 text-white/20 cursor-not-allowed'
              }`}
            >
              <Send size={24} />
            </button>
          </div>
          <p className="text-center text-[10px] text-white/30 mt-2">
            建议佩戴耳机收听，效果更佳。
          </p>
        </div>
      </div>

      <VoiceRecorder 
        isOpen={showVoiceRecorder} 
        onClose={() => setShowVoiceRecorder(false)}
        onSave={handleVoiceSaved}
      />
    </div>
  );
}

export default App;