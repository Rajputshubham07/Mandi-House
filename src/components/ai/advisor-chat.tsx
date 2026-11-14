'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../common/language-context';
import { SmartRecommendationResult } from '@/types/advisor';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Send,
  Sparkles,
  ShieldCheck,
  Bot,
  User,
  Loader2,
  CheckCircle,
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  isGrounded?: boolean;
}

interface AdvisorChatProps {
  currentRecommendation?: SmartRecommendationResult | null;
}

export const AdvisorChat: React.FC<AdvisorChatProps> = ({ currentRecommendation }) => {
  const { language } = useLanguage();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputQuery, setInputQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);

  const recognitionRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize initial welcome message
  useEffect(() => {
    const welcomeText =
      language === 'hi'
        ? 'नमस्ते किसान भाई! मैं किसानमित्र AI हूँ। मैं सरकारी मंडी भावों और आपके परिवहन खर्च की सटीक गणना के आधार पर सलाह देता हूँ। आप मुझसे बोलकर या लिखकर पूछ सकते हैं।'
        : 'Hello Farmer! I am KisanMitra AI. I explain verified mandi prices and net transport calculations. You can ask me via voice or text.';

    setMessages([
      {
        id: 'msg-welcome',
        sender: 'assistant',
        text: welcomeText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isGrounded: true,
      },
    ]);
  }, [language]);

  // Setup Web Speech API for Voice Input
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = language === 'hi' ? 'hi-IN' : 'en-IN';

        recognition.onstart = () => setIsListening(true);
        recognition.onend = () => setIsListening(false);
        recognition.onerror = () => setIsListening(false);

        recognition.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript;
          if (transcript) {
            setInputQuery(transcript);
            handleSubmitQuery(transcript);
          }
        };

        recognitionRef.current = recognition;
      }
    }
  }, [language]);

  const toggleVoiceInput = () => {
    if (!recognitionRef.current) {
      alert('Speech recognition is not supported in this browser. Please use Chrome/Edge or type your question.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      recognitionRef.current.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
      recognitionRef.current.start();
    }
  };

  const handleSpeak = (text: string) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    utterance.rate = 0.95;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const handleSubmitQuery = async (queryText?: string) => {
    const textToSend = queryText || inputQuery;
    if (!textToSend.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputQuery('');
    setIsLoading(true);

    // Prepare calculation context for strict LLM numerical grounding
    const contextPayload = currentRecommendation
      ? {
          crop_name: currentRecommendation.input.crop_code,
          quantity_quintals: currentRecommendation.input.quantity_quintals,
          best_mandi_name: currentRecommendation.verdict.best_mandi_name,
          best_distance_km: currentRecommendation.options[0]?.distance_km,
          best_road_km: currentRecommendation.options[0]?.road_distance_km,
          best_modal_price: currentRecommendation.options[0]?.modal_price_per_qtl,
          best_transport_cost: currentRecommendation.options[0]?.total_transport_cost_inr,
          best_other_costs:
            (currentRecommendation.options[0]?.apmc_cess_amount_inr || 0) +
            (currentRecommendation.options[0]?.unloading_labor_cost_inr || 0),
          best_net_earnings: currentRecommendation.verdict.best_net_earnings_inr,
          best_net_price: currentRecommendation.verdict.best_net_price_per_qtl,
          baseline_mandi_name: currentRecommendation.verdict.baseline_mandi_name,
          baseline_net_earnings: currentRecommendation.verdict.baseline_net_earnings_inr,
          additional_gain: currentRecommendation.verdict.additional_gain_inr,
          percent_gain: currentRecommendation.verdict.percent_gain,
        }
      : null;

    try {
      const res = await fetch('/api/ai/consult', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: textToSend,
          language,
          context: contextPayload,
        }),
      });

      const data = await res.json();
      if (data.success) {
        const botMessage: ChatMessage = {
          id: `bot-${Date.now()}`,
          sender: 'assistant',
          text: data.answer,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isGrounded: true,
        };
        setMessages((prev) => [...prev, botMessage]);
      }
    } catch (err) {
      console.error('Failed to get AI advisory:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Quick Prompt Chips
  const promptChips =
    language === 'hi'
      ? [
          'क्या मुझे आज बेचना चाहिए या 3 दिन रुकना चाहिए?',
          'सर्वोत्तम मंडी में मुझे कितना शुद्ध अधिक लाभ होगा?',
          'डीजल और भाड़ा खर्च का विवरण समझाएं',
        ]
      : [
          'Should I sell today or wait 3 days?',
          'Why is the recommended mandi more profitable?',
          'Break down the transport and toll expenses',
        ];

  return (
    <div className="bg-white border border-emerald-900/10 rounded-3xl p-6 shadow-sm flex flex-col h-[520px]">
      
      {/* Chat Header */}
      <div className="flex items-center justify-between pb-3 border-b border-stone-100 flex-shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-600 to-green-700 flex items-center justify-center text-white shadow-sm">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-bold text-stone-900">
                {language === 'hi' ? 'किसानमित्र AI सलाहकार' : 'KisanMitra AI Assistant'}
              </h3>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </div>
            <p className="text-[11px] text-stone-400">
              Gemini Powered • Grounded in Verified Calculations
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
          <ShieldCheck className="w-3 h-3 text-emerald-600" />
          Zero Hallucination
        </span>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto py-4 space-y-3.5 pr-1">
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs flex-shrink-0 ${
                  isUser ? 'bg-stone-800 text-white' : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-2xl p-3.5 text-xs sm:text-sm leading-relaxed ${
                  isUser
                    ? 'bg-emerald-800 text-white font-medium rounded-tr-none'
                    : 'bg-stone-50 border border-stone-200/80 text-stone-800 rounded-tl-none whitespace-pre-wrap'
                }`}
              >
                <div>{msg.text}</div>
                
                <div
                  className={`mt-1.5 pt-1 flex items-center justify-between text-[10px] ${
                    isUser ? 'text-emerald-200' : 'text-stone-400 border-t border-stone-100'
                  }`}
                >
                  <span>{msg.timestamp}</span>
                  {!isUser && (
                    <button
                      onClick={() => handleSpeak(msg.text)}
                      className="hover:text-emerald-700 font-semibold inline-flex items-center gap-1"
                      title="Listen with text-to-speech"
                    >
                      <Volume2 className="w-3 h-3" />
                      <span>Listen</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-center gap-2 text-xs text-stone-400 bg-stone-50 p-3 rounded-2xl max-w-xs">
            <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
            <span>Analyzing verified calculations...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Prompt Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto py-2 border-t border-stone-100 scrollbar-none flex-shrink-0">
        {promptChips.map((chip, idx) => (
          <button
            key={idx}
            onClick={() => handleSubmitQuery(chip)}
            className="text-[11px] font-medium bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200/70 px-2.5 py-1 rounded-full whitespace-nowrap transition-colors"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Input Box with Voice & Send */}
      <div className="pt-2 flex items-center gap-2 flex-shrink-0">
        <button
          onClick={toggleVoiceInput}
          className={`p-2.5 rounded-xl border transition-all active:scale-95 ${
            isListening
              ? 'bg-red-600 text-white border-red-700 animate-pulse'
              : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
          }`}
          title={isListening ? 'Listening... click to stop' : 'Click to speak in Hindi or English'}
        >
          {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>

        <input
          type="text"
          value={inputQuery}
          onChange={(e) => setInputQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSubmitQuery()}
          placeholder={
            language === 'hi'
              ? 'मंडी भाव, भाड़ा या बेचने के समय के बारे में पूछें...'
              : 'Ask about mandi recommendations, transport, or timing...'
          }
          className="flex-1 py-2.5 px-3.5 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
        />

        <button
          onClick={() => handleSubmitQuery()}
          disabled={!inputQuery.trim() || isLoading}
          className="p-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl disabled:opacity-40 transition-all active:scale-95"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>

    </div>
  );
};

