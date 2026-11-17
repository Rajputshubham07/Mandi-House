'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../common/language-context';
import { SmartRecommendationResult, SelectedFarmerLocation } from '@/types/advisor';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Send,
  Sparkles,
  Bot,
  User,
  Loader2,
  CheckCircle2,
  MessageSquare,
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
  selectedLocation?: SelectedFarmerLocation | null;
  searchRadiusKm?: number;
}

export const AdvisorChat: React.FC<AdvisorChatProps> = ({
  currentRecommendation,
  selectedLocation,
  searchRadiusKm = 100,
}) => {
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
        ? 'नमस्ते किसान भाई! मैं मंडी हाउस (Mandi House) AI सलाहकार हूँ। मैं सरकारी मंडी भावों और आपके परिवहन खर्च की सटीक गणना के आधार पर सलाह देता हूँ। आप मुझसे बोलकर या लिखकर पूछ सकते हैं।'
        : 'Hello Farmer! I am your Mandi House AI advisor. I explain verified mandi prices and net in-pocket transport calculations. Ask me anything via voice or text.';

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

  // Auto-scroll chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  // Voice Speech Recognition Setup
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = language === 'hi' ? 'hi-IN' : 'en-IN';

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInputQuery(transcript);
        setIsListening(false);
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  }, [language]);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert(
        language === 'hi'
          ? 'आपके ब्राउज़र में आवाज़ पहचान (Voice Input) समर्थित नहीं है।'
          : 'Voice speech recognition not supported in this browser.'
      );
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
        recognitionRef.current.start();
        setIsListening(true);
      } catch (err) {
        console.error('Speech recognition start failed:', err);
      }
    }
  };

  const speakText = (text: string) => {
    if (!('speechSynthesis' in window)) return;

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    // Strip markdown characters before speech
    const cleanText = text.replace(/[*#_`]/g, '');
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    utterance.rate = 0.95;

    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleSendMessage = async (textToSend: string) => {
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

    // Build grounded payload from current calculation
    const contextPayload =
      currentRecommendation && currentRecommendation.verdict && currentRecommendation.options.length > 0
        ? {
            location_name:
              selectedLocation?.label_en || currentRecommendation.input.farmer_location_name,
            search_radius_km:
              currentRecommendation.input.max_travel_radius_km || searchRadiusKm,
            crop_name: currentRecommendation.input.crop_code,
            quantity_quintals: currentRecommendation.input.quantity_quintals,
            best_mandi_name: currentRecommendation.verdict.best_mandi_name,
            best_distance_km: currentRecommendation.options[0]?.distance_km,
            best_road_km: currentRecommendation.options[0]?.road_distance_km,
            best_modal_price: currentRecommendation.options[0]?.modal_price_per_qtl,
            best_gross_revenue: currentRecommendation.options[0]?.gross_revenue_inr,
            best_transport_cost: currentRecommendation.options[0]?.total_transport_cost_inr,
            best_other_costs:
              (currentRecommendation.options[0]?.apmc_cess_amount_inr || 0) +
              (currentRecommendation.options[0]?.unloading_labor_cost_inr || 0),
            best_net_earnings: currentRecommendation.verdict.best_net_earnings_inr,
            best_net_price: currentRecommendation.verdict.best_net_price_per_qtl,
            price_date: currentRecommendation.options[0]?.reporting_date,
            data_source: currentRecommendation.options[0]?.data_source,
            baseline_mandi_name: currentRecommendation.verdict.baseline_mandi_name,
            baseline_net_earnings: currentRecommendation.verdict.baseline_net_earnings_inr,
            additional_gain: currentRecommendation.verdict.additional_gain_inr,
            percent_gain: currentRecommendation.verdict.percent_gain,
            nearby_mandis: currentRecommendation.options.slice(0, 5).map((opt) => ({
              mandi_name: opt.mandi_name,
              distance_km: opt.distance_km,
              road_distance_km: opt.road_distance_km,
              modal_price_per_qtl: opt.modal_price_per_qtl,
              net_earnings_inr: opt.net_earnings_inr,
              reporting_date: opt.reporting_date,
            })),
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
          selectedLocation: selectedLocation || null,
          searchRadiusKm,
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
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `bot-err-${Date.now()}`,
            sender: 'assistant',
            text:
              data.error ||
              (language === 'hi'
                ? 'सलाह लाने में समस्या आई। कृपया पुनः प्रयास करें।'
                : 'Could not retrieve advisory right now. Please try again.'),
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
      }
    } catch (err) {
      console.error('Failed to get AI advisory:', err);
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-neterr-${Date.now()}`,
          sender: 'assistant',
          text:
            language === 'hi'
              ? 'नेटवर्क त्रुटि हुई। कृपया इंटरनेट जांचकर दोबारा पूछें।'
              : 'Network error while reaching the advisory engine. Please try again.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  // Location-aware farmer prompt chips
  const promptChips =
    language === 'hi'
      ? [
          'मेरे आसपास गेहूं की सबसे अच्छी मंडी कौन सी है?',
          'Siwan ke paas sabse achhi mandi batao',
          '50 km के अंदर मंडियां दिखाओ',
          'मेरे आसपास आज गेहूं का भाव क्या है?',
        ]
      : [
          'Compare nearby wheat mandis',
          'Which mandi gives me the highest estimated earnings?',
          'Show mandis within 50 km',
          'Siwan ke paas sabse achhi mandi batao',
        ];

  return (
    <div className="bg-white border border-[#087F5B]/15 rounded-3xl shadow-card overflow-hidden" id="ai-assistant">
      
      {/* Header */}
      <div className="p-5 sm:p-6 border-b border-stone-100 bg-gradient-to-r from-white to-[#F8FAF9] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#087F5B] text-white flex items-center justify-center shadow-sm">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base sm:text-lg font-black text-[#064E3B]">
                {language === 'hi' ? 'मंडी हाउस AI सलाहकार' : 'Mandi House AI Advisor'}
              </h3>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#E6F4EA] text-[#087F5B]">
                <CheckCircle2 className="w-3 h-3 text-[#087F5B]" />
                {language === 'hi' ? 'सत्यापित गणना पर आधारित' : 'Grounded Financials'}
              </span>
            </div>
            <p className="text-xs text-[#64748B]">
              {language === 'hi'
                ? 'सरकारी मंडी भावों और आपके वाहन भाड़े के आधार पर ईमानदार सलाह'
                : 'Honest selling recommendations grounded in verified APMC numbers'}
            </p>
          </div>
        </div>

        {/* Mute / Audio Playback Control */}
        <button
          onClick={() => {
            const lastBotMsg = [...messages].reverse().find((m) => m.sender === 'assistant');
            if (lastBotMsg) speakText(lastBotMsg.text);
          }}
          className={`p-2.5 rounded-xl border transition ${
            isSpeaking
              ? 'bg-amber-100 text-amber-800 border-amber-300 animate-pulse'
              : 'bg-[#F8FAF9] text-[#64748B] hover:text-[#172B24] border-stone-200'
          }`}
          title={isSpeaking ? 'Stop reading' : 'Read last response aloud'}
        >
          {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>

      {/* Grounding & Location Context Banner */}
      {currentRecommendation && currentRecommendation.verdict ? (
        <div className="bg-[#E6F4EA]/60 border-b border-[#087F5B]/10 px-5 py-2.5 text-xs text-[#064E3B] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#087F5B] animate-pulse flex-shrink-0" />
            <span>
              <strong>{language === 'hi' ? 'सक्रिय गणना:' : 'Active Context:'}</strong>{' '}
              {selectedLocation ? `${language === 'hi' ? selectedLocation.label_hi : selectedLocation.label_en} • ` : ''}
              {currentRecommendation.input.crop_code} ({currentRecommendation.input.quantity_quintals} Qtl) • Best:{' '}
              {currentRecommendation.verdict.best_mandi_name} (+₹
              {currentRecommendation.verdict.additional_gain_inr.toLocaleString('en-IN')})
            </span>
          </div>
          <span className="text-[10px] text-[#087F5B] font-bold hidden sm:inline-block whitespace-nowrap">
            {language === 'hi' ? 'सत्यापित डेटा' : 'Verified Grounding'}
          </span>
        </div>
      ) : selectedLocation ? (
        <div className="bg-[#E6F4EA]/40 border-b border-[#087F5B]/10 px-5 py-2 text-xs text-[#064E3B] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#087F5B]" />
            <span>
              <strong>{language === 'hi' ? 'चुना गया स्थान:' : 'Active Location:'}</strong>{' '}
              {language === 'hi' ? selectedLocation.label_hi : selectedLocation.label_en} ({searchRadiusKm} km)
            </span>
          </div>
          <span className="text-[10px] text-[#087F5B] font-bold hidden sm:inline-block">
            {language === 'hi' ? 'स्थान-आधारित AI तैयार' : 'Location-Aware AI Ready'}
          </span>
        </div>
      ) : (
        <div className="bg-amber-50/70 border-b border-amber-200/60 px-5 py-2 text-xs text-amber-900 flex items-center justify-between gap-2">
          <span>
            📍{' '}
            {language === 'hi'
              ? 'अभी कोई स्थान चुना नहीं गया है। ऊपर स्थान चुनें या प्रश्न में ज़िले का नाम लिखें।'
              : 'No location selected yet. Choose your location above or mention your district in your question.'}
          </span>
        </div>
      )}

      {/* Messages Thread Container */}
      <div className="p-5 sm:p-6 space-y-4 max-h-[380px] overflow-y-auto bg-[#F8FAF9]/50">
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold ${
                  isUser ? 'bg-[#087F5B] text-white' : 'bg-white border border-[#087F5B]/20 text-[#087F5B] shadow-sm'
                }`}
              >
                {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              <div
                className={`max-w-[85%] sm:max-w-[75%] rounded-2xl p-4 text-xs sm:text-sm leading-relaxed ${
                  isUser
                    ? 'bg-[#087F5B] text-white rounded-tr-none shadow-sm'
                    : 'bg-white text-[#172B24] border border-stone-200 rounded-tl-none shadow-soft'
                }`}
              >
                <div className="whitespace-pre-line">{msg.text}</div>
                <div
                  className={`text-[10px] mt-2 flex items-center gap-1 ${
                    isUser ? 'text-emerald-100 justify-end' : 'text-[#64748B]'
                  }`}
                >
                  <span>{msg.timestamp}</span>
                  {msg.isGrounded && <span>• Verified calculation</span>}
                </div>
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-center gap-2 text-xs text-[#087F5B] font-semibold p-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#087F5B]" />
            <span>
              {language === 'hi'
                ? 'मंडी हाउस AI आपके डेटा का विश्लेषण कर रहा है...'
                : 'Mandi House AI is analyzing verified data...'}
            </span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Quick Prompt Chips */}
      <div className="p-3 sm:px-6 bg-white border-t border-stone-100 flex items-center gap-2 overflow-x-auto scrollbar-none">
        <span className="text-[11px] font-bold text-[#64748B] whitespace-nowrap hidden sm:inline-block">
          Suggestions:
        </span>
        {promptChips.map((chip, idx) => (
          <button
            key={idx}
            onClick={() => handleSendMessage(chip)}
            disabled={isLoading}
            className="text-xs px-3 py-1.5 rounded-full bg-[#F8FAF9] hover:bg-[#E6F4EA] text-[#172B24] hover:text-[#087F5B] border border-stone-200 transition-all whitespace-nowrap active:scale-95 disabled:opacity-50"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Text & Voice Input Bar */}
      <div className="p-4 sm:p-5 bg-white border-t border-stone-100">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage(inputQuery);
          }}
          className="flex items-center gap-2"
        >
          {/* Voice Input Button */}
          <button
            type="button"
            onClick={toggleListening}
            className={`p-2.5 rounded-xl border transition ${
              isListening
                ? 'bg-red-500 text-white border-red-600 animate-pulse'
                : 'bg-[#F8FAF9] text-[#64748B] hover:text-[#087F5B] hover:bg-[#E6F4EA] border-stone-200'
            }`}
            title="Click and speak in Hindi or English"
          >
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          <input
            type="text"
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            placeholder={
              isListening
                ? language === 'hi'
                  ? 'सुन रहा हूँ... बोलिए'
                  : 'Listening... speak now'
                : language === 'hi'
                ? 'अपना सवाल यहाँ लिखें (उदा. आज सोयाबीन कहाँ बेचूँ?)...'
                : 'Ask advice (e.g. Where should I sell soyabean today?)...'
            }
            className="flex-1 px-4 py-2.5 bg-[#F8FAF9] border border-stone-200 rounded-xl text-xs sm:text-sm text-[#172B24] placeholder-[#64748B] focus:bg-white focus:border-[#087F5B] focus:ring-1 focus:ring-[#087F5B] transition shadow-inner"
          />

          <button
            type="submit"
            disabled={!inputQuery.trim() || isLoading}
            className="px-4 py-2.5 bg-[#087F5B] hover:bg-[#064E3B] text-white rounded-xl text-xs sm:text-sm font-bold transition flex items-center gap-1.5 shadow-sm active:scale-95 disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>

    </div>
  );
};
