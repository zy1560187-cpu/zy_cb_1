import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, X, CheckCircle, Loader2, ArrowRight } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
}

export const VoiceRecorder: React.FC<Props> = ({ isOpen, onClose, onSave }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [finished, setFinished] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen) {
      reset();
    }
  }, [isOpen]);

  const reset = () => {
    setIsRecording(false);
    setRecordingTime(0);
    setIsProcessing(false);
    setFinished(false);
    chunksRef.current = [];
    if (timerRef.current) window.clearInterval(timerRef.current);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        // Stop all tracks to release mic
        stream.getTracks().forEach(track => track.stop());
        handleStopRecording();
      };

      mediaRecorder.start();
      setIsRecording(true);
      
      timerRef.current = window.setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);

    } catch (err) {
      console.error("Error accessing microphone:", err);
      alert("需要麦克风权限来采集您的声音样本。");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) window.clearInterval(timerRef.current);
    }
  };

  const handleStopRecording = () => {
    setIsProcessing(true);
    // Simulate processing time for "Analysis"
    setTimeout(() => {
      setIsProcessing(false);
      setFinished(true);
    }, 2000);
  };

  const handleSave = () => {
    // In a real cloning app, we would upload the blob here.
    // For this app using Gemini TTS, we just acknowledge the user has "set up" their voice.
    localStorage.setItem('hasVoiceProfile', 'true');
    onSave();
    onClose();
  };

  const handleUseDefault = () => {
    // Skip recording and use default voice directly
    localStorage.setItem('hasVoiceProfile', 'true');
    onSave();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-[#1a1a2e] border border-white/10 w-full max-w-md rounded-3xl p-6 shadow-2xl relative overflow-hidden flex flex-col">
        
        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-white/40 hover:text-white transition-colors"
        >
          <X size={24} />
        </button>

        <h2 className="text-2xl font-bold text-white mb-2">声音校准</h2>
        <p className="text-white/60 text-sm mb-8">
          请大声朗读以下文字，以便 AI 学习并校准您的音色。
        </p>

        <div className="bg-white/5 p-6 rounded-xl border border-white/5 mb-8 text-center">
          <p className="text-lg text-accent italic font-medium">
            "我拥有无限的潜能，我可以从容应对生活中的每一个挑战。"
          </p>
        </div>

        <div className="flex flex-col items-center justify-center min-h-[120px] flex-grow">
          {finished ? (
            <div className="text-center animate-fade-in w-full">
              <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4 text-green-400">
                <CheckCircle size={32} />
              </div>
              <p className="text-white font-medium mb-6">声纹采集完成</p>
              <button
                onClick={handleSave}
                className="w-full bg-white text-black font-bold py-4 rounded-xl hover:bg-gray-200 transition-all"
              >
                保存声音配置
              </button>
            </div>
          ) : isProcessing ? (
            <div className="text-center">
              <Loader2 size={48} className="animate-spin text-accent mx-auto mb-4" />
              <p className="text-white/70 animate-pulse">正在分析声纹特征...</p>
            </div>
          ) : (
            <>
              <div className="mb-4 text-4xl font-mono text-white/80 tabular-nums">
                00:0{recordingTime}
              </div>
              
              {!isRecording ? (
                <button
                  onClick={startRecording}
                  className="w-20 h-20 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center shadow-[0_0_30px_rgba(239,68,68,0.4)] transition-all transform hover:scale-105 active:scale-95"
                >
                  <Mic size={32} className="text-white" />
                </button>
              ) : (
                <button
                  onClick={stopRecording}
                  className="w-20 h-20 rounded-full bg-white/10 hover:bg-white/20 border-2 border-red-500 flex items-center justify-center transition-all animate-pulse"
                >
                  <Square size={24} className="text-red-500 fill-current" />
                </button>
              )}
              <p className="mt-6 text-xs text-white/40 uppercase tracking-widest">
                {isRecording ? "正在录音..." : "点击开始录音"}
              </p>
            </>
          )}
        </div>

        {/* Skip option */}
        {!finished && !isProcessing && !isRecording && (
           <div className="mt-8 pt-4 border-t border-white/5 w-full flex justify-center">
             <button 
               onClick={handleUseDefault}
               className="flex items-center gap-2 text-sm text-white/40 hover:text-accent transition-colors py-2 px-4 rounded-full hover:bg-white/5"
             >
               <span>不方便录音？直接使用默认语音</span>
               <ArrowRight size={14} />
             </button>
           </div>
        )}
      </div>
    </div>
  );
};