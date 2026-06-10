import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// --- Web Audio API SFX Generator ---
class SoundEffects {
  constructor() {
    this.ctx = null;
  }
  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
  }
  playType() {
    this.init();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(150 + Math.random() * 100, this.ctx.currentTime);
    gain.gain.setValueAtTime(0.02, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.05);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.05);
  }
  playClick() {
    this.init();
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(300, this.ctx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.05, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.1);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.1);
  }
  playStamp() {
    this.init();
    if (!this.ctx) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(80, this.ctx.currentTime);
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(120, this.ctx.currentTime);
    gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.3);
    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.ctx.destination);
    osc1.start();
    osc2.start();
    osc1.stop(this.ctx.currentTime + 0.3);
    osc2.stop(this.ctx.currentTime + 0.3);
  }
  playSuccess() {
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const notes = [261.63, 329.63, 392.00, 523.25]; // C4, E4, G4, C5
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.1);
      gain.gain.setValueAtTime(0.05, now + idx * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.2);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.1);
      osc.stop(now + idx * 0.1 + 0.2);
    });
  }
}

const sfx = new SoundEffects();

// Built-in Wacky Cases
const PRESET_CASES = [
  {
    id: 'pyramid_cola',
    title: '埃及金字塔頂的草莓可樂',
    location: '西元前 2500 年，建造中的埃及大金字塔頂端',
    item: '一罐拉環拉開過、散發著神秘香氣的「草莓口味可口可樂」',
    hint: '提示：想想看當時的工匠如何保持清醒，或者外星人的飲食習慣？'
  },
  {
    id: 'moon_sword',
    title: '靜海基地的中世紀大劍',
    location: '西元 1969 年，阿波羅 11 號登陸的月球靜海基地',
    item: '一把插在月球土壤中、鑄有十字軍東征刻文的鋼鐵「雙手大劍」',
    hint: '提示：難道阿姆斯壯並不是第一個登陸月球的「騎士」？'
  },
  {
    id: 'dino_iphone',
    title: '侏儸紀巢穴的 iPhone 15',
    location: '一億五千萬年前，一隻暴龍剛築好的產卵巢穴深處',
    item: '一支螢幕亮著、正在循環播放《江南Style》MV 的 iPhone 15 Pro Max',
    hint: '提示：時空旅行者的遺落物，還是暴龍其實是矽谷科技巨擘？'
  },
  {
    id: 'versailles_wifi',
    title: '凡爾賽宮的 Wi-Fi 路由器',
    location: '西元 1715 年，法國國王路易十四的凡爾賽宮鏡廳',
    item: '一個插在純金雕花燭台旁、指示燈狂閃的「ASUS 高階 Wi-Fi 6 路由器」',
    hint: '提示：國王的「太陽王」稱號，是不是因為他掌握了全法最強的寬頻頻寬？'
  }
];

// Fallback response parsing
function parseJSON(text) {
  try {
    // Attempt parsing directly
    return JSON.parse(text);
  } catch (e) {
    // Attempt markdown block regex
    const match = text.match(/```json\s*([\s\S]*?)\s*```/);
    if (match) {
      try { return JSON.parse(match[1]); } catch (e2) {}
    }
    // Deep fallback extraction
    const scoreMatch = text.match(/"score"\s*:\s*(\d+)/);
    const rankMatch = text.match(/"rank"\s*:\s*"([^"]+)"/);
    const critiqueMatch = text.match(/"critique"\s*:\s*"([^"]+)"/);
    return {
      score: scoreMatch ? parseInt(scoreMatch[1], 10) : 75,
      rank: rankMatch ? rankMatch[1] : "優秀觀察家",
      critique: critiqueMatch ? critiqueMatch[1] : text.replace(/[{}]/g, '').substring(0, 200)
    };
  }
}

// PCM 16-bit to WAV Helper for Gemini TTS
function pcmToWav(pcmBase64, sampleRate = 24000) {
  const raw = atob(pcmBase64);
  const buffer = new ArrayBuffer(44 + raw.length);
  const view = new DataView(buffer);
  
  const writeString = (v, offset, str) => {
    for (let i = 0; i < str.length; i++) {
      v.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + raw.length, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM Format
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // Byte rate
  view.setUint16(32, 2, true); // Block align
  view.setUint16(34, 16, true); // Bits per sample
  writeString(view, 36, 'data');
  view.setUint32(40, raw.length, true);
  
  for (let i = 0; i < raw.length; i++) {
    view.setUint8(44 + i, raw.charCodeAt(i));
  }
  
  return new Blob([view], { type: 'audio/wav' });
}

export default function App() {
  const [currentCase, setCurrentCase] = useState(PRESET_CASES[0]);
  const [deductionText, setDeductionText] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState('');
  const [result, setResult] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  
  // Custom case generation fields
  const [customLocation, setCustomLocation] = useState('');
  const [customItem, setCustomItem] = useState('');
  const [isCustomMode, setIsCustomMode] = useState(false);

  const audioRef = useRef(null);

  // Initialize SFX context on user activity
  const handleInteraction = () => {
    sfx.init();
  };

  const handleSelectCase = (c) => {
    sfx.playClick();
    setCurrentCase(c);
    setIsCustomMode(false);
    setResult(null);
    setAudioUrl(null);
    setDeductionText('');
  };

  const handleCustomModeSetup = () => {
    sfx.playClick();
    setIsCustomMode(true);
    setResult(null);
    setAudioUrl(null);
    setDeductionText('');
  };

  const handleCreateCustomCase = () => {
    if (!customLocation || !customItem) {
      setErrorMsg('請填寫自訂的時間地點與神秘物件！');
      return;
    }
    sfx.playClick();
    const newCase = {
      id: 'custom_' + Date.now(),
      title: `自訂案發現場：${customItem.substring(0, 10)}...`,
      location: customLocation,
      item: customItem,
      hint: '發揮你的神邏輯，拼湊這幅荒謬的景象！'
    };
    setCurrentCase(newCase);
    setIsCustomMode(false);
  };

  // call text generation API with Exponential Backoff
  const callGeminiText = async (promptText, systemPrompt, retries = 5, delay = 1000) => {
    const apiKey = ""; // Runtime resolves this key
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;
    const payload = {
      contents: [{ parts: [{ text: promptText }] }],
      systemInstruction: { parts: [{ text: systemPrompt }] },
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: {
            score: { type: "INTEGER", description: "給予玩家推理的幽默創意分數，範圍 0-100" },
            rank: { type: "STRING", description: "極具幽默感的偵探頭銜，如『穿越維度妄想症患者』" },
            critique: { type: "STRING", description: "150字內、繁體中文，言詞辛辣、崇尚荒誕邏輯的大督察講評。" }
          },
          required: ["score", "rank", "critique"]
        }
      }
    };

    for (let i = 0; i < retries; i++) {
      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (!response.ok) throw new Error(`HTTP error ${response.status}`);
        const data = await response.json();
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (rawText) return parseJSON(rawText);
      } catch (err) {
        if (i === retries - 1) throw err;
        await new Promise((resolve) => setTimeout(resolve, delay * Math.pow(2, i)));
      }
    }
  };

  // call Text to Speech API with Exponential Backoff
  const callGeminiTTS = async (textToSpeak, retries = 5, delay = 1000) => {
    const apiKey = "";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${apiKey}`;
    const payload = {
      contents: [{ parts: [{ text: `用極度高傲、優雅、挑剔、熱愛諷刺的英國紳士警官口氣，戲劇性地唸出以下這段講評：${textToSpeak}` }] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: "Puck" // High-quality expressive character voice
            }
          }
        }
      }
    };

    for (let i = 0; i < retries; i++) {
      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (!response.ok) throw new Error(`HTTP error ${response.status}`);
        const data = await response.json();
        const pcmData = data.candidates?.[0]?.content?.parts?.find(p => p.inlineData)?.inlineData?.data;
        if (pcmData) return pcmData;
      } catch (err) {
        if (i === retries - 1) throw err;
        await new Promise((resolve) => setTimeout(resolve, delay * Math.pow(2, i)));
      }
    }
  };

  const handleSubmitDeduction = async () => {
    if (!deductionText.trim()) {
      setErrorMsg('神探！你必須寫下你的推理，哪怕是一本正經的胡說八道！');
      return;
    }
    
    handleInteraction();
    setLoading(true);
    setErrorMsg(null);
    setResult(null);
    setAudioUrl(null);
    
    try {
      setLoadingStage('皇家調查局正在審核您的卷宗...');
      
      const systemPrompt = `
        你是在皇家調查局服務 40 年的「大英帝國首席奇葩案件總督察 Sir Barnaby」。
        你負責審查時空管理局移送的奇怪物品案件。
        你非常看不起無聊、死板、毫無創意的學術性推論。
        反之，如果玩家能給出「荒謬絕倫卻能完美自圓其說」、「極富幽默感與量子力學胡謅」或者「時空悖論陰謀論」的推導，你會給予超高分！
        請使用繁體中文（zh-TW）回答。
        
        評分標準：
        - 0-40分：太過平凡無奇、像在寫歷史報告，或者是隨便敷衍。
        - 41-75分：有創意的苗頭，但胡扯的功力還不夠震撼靈魂。
        - 76-95分：大師級的腦洞大開，邏輯嚴密到連時空局都想聘請你！
        - 96-100分：完美！這不可能是編的，你一定就是幕後黑手。
      `;
      
      const userPrompt = `
        【案發時間與地點】：${currentCase.location}
        【現場遺留物】：${currentCase.item}
        【玩家偵探的推理】：
        "${deductionText}"
        
        請立刻對這項推理進行評估，並回傳評分與精闢幽默的督察講評。
      `;

      // 1. Get Text Assessment
      const parsedResult = await callGeminiText(userPrompt, systemPrompt);
      setResult(parsedResult);
      sfx.playStamp();

      // 2. Generate Spoken Critique via TTS
      setLoadingStage('大督察正在清嗓子，準備親自發表諭令...');
      const pcmBase64 = await callGeminiTTS(parsedResult.critique);
      
      if (pcmBase64) {
        const wavBlob = pcmToWav(pcmBase64, 24000); // 24kHz matches standard TTS delivery
        const audioObjectUrl = URL.createObjectURL(wavBlob);
        setAudioUrl(audioObjectUrl);
      }
      
      sfx.playSuccess();
    } catch (err) {
      console.error(err);
      setErrorMsg('皇家調查局線路繁忙！請再試一次或檢視您的網路連接。');
    } finally {
      setLoading(false);
      setLoadingStage('');
    }
  };

  const handlePlayAudio = () => {
    if (audioRef.current && audioUrl) {
      if (isPlayingAudio) {
        audioRef.current.pause();
        setIsPlayingAudio(false);
      } else {
        audioRef.current.play().then(() => {
          setIsPlayingAudio(true);
        }).catch(err => {
          console.error("Audio play failed:", err);
        });
      }
    }
  };

  const handleAudioEnded = () => {
    setIsPlayingAudio(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans selection:bg-amber-500 selection:text-slate-950 flex flex-col justify-between">
      {/* Dynamic Sound Effect Init Layer */}
      <div className="absolute inset-0 pointer-events-none opacity-5 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-amber-500 via-slate-950 to-slate-950"></div>

      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur px-6 py-4 sticky top-0 z-30 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-amber-500 rounded-lg flex items-center justify-center shadow-lg shadow-amber-500/20 text-slate-950 font-black text-xl">
            🕵️‍♂️
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold tracking-wider text-amber-400 font-mono">
              PARADOX SLEUTH
            </h1>
            <p className="text-xs text-slate-400">「萬物皆有理」超展開神探大賽</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <span className="hidden md:inline px-3 py-1 bg-slate-800 text-xs rounded-full border border-slate-700 text-slate-300">
            AI 驅動：Gemini 2.5 Pro & TTS
          </span>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-6xl w-full mx-auto p-4 md:p-8 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 relative z-10">
        
        {/* Left Column: Case files & Selection */}
        <section className="lg:col-span-5 flex flex-col space-y-6">
          <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-6 backdrop-blur">
            <h2 className="text-sm font-semibold uppercase tracking-widest text-amber-500/80 mb-4 flex items-center">
              <span className="mr-2">📁</span> 時空異常案件卷宗
            </h2>
            <div className="space-y-3">
              {PRESET_CASES.map((c) => (
                <button
                  key={c.id}
                  onClick={() => handleSelectCase(c)}
                  className={`w-full text-left p-4 rounded-xl border transition-all flex items-start space-x-3 ${
                    currentCase.id === c.id && !isCustomMode
                      ? 'bg-amber-950/20 border-amber-500/50 shadow-md shadow-amber-500/5'
                      : 'bg-slate-900 border-slate-800 hover:border-slate-700 hover:bg-slate-800/50'
                  }`}
                >
                  <span className="text-2xl mt-1">📌</span>
                  <div>
                    <h3 className="font-bold text-slate-200 text-sm md:text-base">{c.title}</h3>
                    <p className="text-xs text-slate-400 line-clamp-1 mt-1">{c.location}</p>
                  </div>
                </button>
              ))}

              <div className="border-t border-slate-800/80 my-3 pt-3">
                <button
                  onClick={handleCustomModeSetup}
                  className={`w-full p-4 rounded-xl border transition-all flex items-center justify-center space-x-2 text-sm font-bold ${
                    isCustomMode
                      ? 'bg-amber-900/30 border-amber-500 text-amber-400'
                      : 'bg-slate-900/30 border-dashed border-slate-700 text-slate-400 hover:text-slate-200 hover:border-slate-500'
                  }`}
                >
                  <span>✏️</span>
                  <span>建立你的專屬自訂案件</span>
                </button>
              </div>
            </div>
          </div>

          {/* Quick instructions / Rules */}
          <div className="bg-slate-900/30 border border-slate-800/60 rounded-2xl p-6">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">⚖️ 帝國奇葩偵探公約</h3>
            <ul className="text-xs text-slate-400 space-y-2 list-disc list-inside">
              <li>拒絕死板！請給出最令人震驚的超展開推理。</li>
              <li>巧用物理、平行宇宙、魔法與人類奇妙的歷史。</li>
              <li>如果能說服極度挑剔的大督察，你將獲得「大師級稱號」。</li>
              <li>大督察將會用語音為你朗讀講評，請打開喇叭！</li>
            </ul>
          </div>
        </section>

        {/* Right Column: Case Details & Input & Results */}
        <section className="lg:col-span-7 flex flex-col space-y-6">
          
          {/* Active Case Document Card */}
          <div className="bg-amber-500/[0.01] border-2 border-slate-800/80 rounded-2xl p-6 shadow-2xl relative overflow-hidden flex-1 flex flex-col justify-between">
            {/* Stamp BG Effect */}
            <div className="absolute right-[-40px] top-[-20px] text-[180px] font-extrabold text-slate-900/10 pointer-events-none select-none select-none font-mono tracking-tighter rotate-12">
              CONFIDENTIAL
            </div>

            {/* Case details */}
            <div>
              {isCustomMode ? (
                <div className="space-y-4">
                  <div className="flex items-center space-x-2 border-b border-slate-800 pb-3 mb-4">
                    <span className="text-xl">🛠️</span>
                    <h2 className="text-lg font-bold text-amber-400">建立全新悖論案件</h2>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs text-slate-400 uppercase tracking-wider mb-1 font-mono">案發時間與特殊地點</label>
                      <input
                        type="text"
                        placeholder="例如：西元 1912 年，即將撞上冰山的鐵達尼號頭等艙餐廳..."
                        value={customLocation}
                        onChange={(e) => setCustomLocation(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-amber-500 text-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-400 uppercase tracking-wider mb-1 font-mono">遺留現場的荒謬物件</label>
                      <input
                        type="text"
                        placeholder="例如：一台完好無損、插著蠟燭的現代微波爐..."
                        value={customItem}
                        onChange={(e) => setCustomItem(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-amber-500 text-slate-200"
                      />
                    </div>
                    <button
                      onClick={handleCreateCustomCase}
                      className="w-full py-3 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl shadow-lg transition-all text-sm"
                    >
                      生成案卷並開始挑戰 📁
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  {/* Case header info */}
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
                    <div className="flex items-center space-x-2">
                      <span className="px-2 py-0.5 bg-amber-500/10 text-amber-500 text-[10px] font-mono rounded font-bold uppercase">
                        ACTIVE FILE
                      </span>
                      <h2 className="text-base font-bold text-slate-300 font-mono">No. {currentCase.id.substring(0, 8).toUpperCase()}</h2>
                    </div>
                    <span className="text-xs text-slate-500 font-mono">時空混亂指數：★★★★★</span>
                  </div>

                  {/* Location & Object */}
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-xs font-mono uppercase text-amber-500/80 tracking-wider">📍 案發地點與時代</h3>
                      <p className="text-lg font-bold text-slate-100 mt-1 leading-relaxed">
                        {currentCase.location}
                      </p>
                    </div>

                    <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800/80">
                      <h3 className="text-xs font-mono uppercase text-rose-400 tracking-wider flex items-center">
                        <span className="mr-1">🚨</span> 現場遺留物
                      </h3>
                      <p className="text-sm font-semibold text-slate-300 mt-2 leading-relaxed">
                        {currentCase.item}
                      </p>
                    </div>

                    <p className="text-xs italic text-slate-400 flex items-center bg-slate-900/30 p-2.5 rounded-lg border border-dashed border-slate-800">
                      <span className="mr-1">💡</span> {currentCase.hint}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Deduction Input */}
            {!isCustomMode && (
              <div className="mt-8 pt-6 border-t border-slate-800/80">
                <label className="block text-xs uppercase tracking-widest text-slate-400 mb-2 font-mono flex items-center justify-between">
                  <span>✍️ 提交你的推理（100 - 300 字為佳）：</span>
                  <span className="text-amber-500/80 font-normal lowercase">{deductionText.length} 字</span>
                </label>
                <textarea
                  className="w-full bg-slate-950/80 border-2 border-slate-800/80 rounded-xl p-4 text-sm focus:outline-none focus:border-amber-500/80 text-slate-100 placeholder-slate-600 transition-all resize-none h-32 leading-relaxed"
                  placeholder="寫下你的神之推理... 為什麼這個物件會出現在這？"
                  value={deductionText}
                  onChange={(e) => {
                    setDeductionText(e.target.value);
                    if (Math.random() > 0.7) sfx.playType();
                  }}
                  disabled={loading}
                />

                {errorMsg && (
                  <div className="mt-2 text-xs text-rose-400 font-bold bg-rose-500/10 p-2.5 rounded-lg border border-rose-500/20 flex items-center">
                    <span className="mr-1.5">⚠️</span> {errorMsg}
                  </div>
                )}

                <div className="mt-4 flex space-x-3">
                  <button
                    onClick={handleSubmitDeduction}
                    disabled={loading}
                    className="flex-1 bg-amber-500 hover:bg-amber-600 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold py-3.5 px-6 rounded-xl shadow-xl hover:shadow-amber-500/10 transition-all text-sm uppercase tracking-wider flex items-center justify-center space-x-2"
                  >
                    {loading ? (
                      <div className="flex items-center space-x-2">
                        <svg className="animate-spin h-5 w-5 text-slate-950" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span className="font-mono text-xs">{loadingStage}</span>
                      </div>
                    ) : (
                      <>
                        <span>🎩</span>
                        <span>呈送推理案件給大督察</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* AI Result Area */}
          {result && (
            <div className="bg-slate-900 border-2 border-amber-500/30 rounded-2xl p-6 shadow-2xl relative overflow-hidden transition-all animate-fade-in">
              <div className="absolute right-6 top-6 flex flex-col items-center">
                {/* Vintage Score Ring */}
                <div className="w-16 h-16 md:w-20 md:h-20 rounded-full border-4 border-amber-500 flex flex-col items-center justify-center bg-slate-950 shadow-lg relative">
                  <span className="text-xxs uppercase tracking-widest text-slate-500 font-mono">SCORE</span>
                  <span className="text-xl md:text-2xl font-black text-amber-400 font-mono">{result.score}</span>
                </div>
              </div>

              {/* Inspector Persona Profile */}
              <div className="flex items-center space-x-3 mb-4">
                <div className="text-3xl">💂‍♂️</div>
                <div>
                  <h4 className="font-mono text-xs text-amber-500 font-bold uppercase tracking-widest">督察長評定意見</h4>
                  <div className="flex items-center space-x-2 mt-0.5">
                    <span className="text-sm font-bold text-slate-300">督察長 Barnaby 爵士</span>
                    <span className="px-2 py-0.5 bg-rose-500/10 text-rose-400 text-[10px] font-mono rounded font-semibold border border-rose-500/20">
                      機密評分
                    </span>
                  </div>
                </div>
              </div>

              {/* Detective Badge Rank */}
              <div className="mb-4 inline-block bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-1.5">
                <span className="text-xs text-slate-400 font-mono">授予頭銜: </span>
                <span className="text-sm font-black text-amber-400 tracking-wider">「 {result.rank} 」</span>
              </div>

              {/* The Critique Text */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-slate-200 text-sm leading-relaxed mb-4 relative">
                <p className="font-serif italic font-medium">
                  「 {result.critique} 」
                </p>
                
                {/* Audio voice over prompt */}
                {audioUrl && (
                  <div className="mt-4 pt-3 border-t border-slate-900 flex items-center justify-between">
                    <span className="text-xxs text-slate-500 flex items-center">
                      <span className="mr-1 animate-pulse">●</span> 大督察配音檔已載入 (Puck 語音)
                    </span>
                    <button
                      onClick={handlePlayAudio}
                      className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center space-x-1.5 ${
                        isPlayingAudio
                          ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-lg'
                          : 'bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-md'
                      }`}
                    >
                      <span>{isPlayingAudio ? '⏸️ 暫停聆聽' : '🔊 聆聽大督察開口講評'}</span>
                    </button>
                    <audio ref={audioRef} src={audioUrl} onEnded={handleAudioEnded} className="hidden" />
                  </div>
                )}
              </div>

              {/* Score breakdown graphic meter */}
              <div className="w-full bg-slate-950 rounded-full h-2.5 overflow-hidden border border-slate-800">
                <div
                  className="bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-400 h-full rounded-full transition-all duration-1000"
                  style={{ width: `${result.score}%` }}
                ></div>
              </div>
            </div>
          )}

        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/80 px-6 py-4 text-center text-xs text-slate-600 font-mono relative z-10 flex flex-col md:flex-row items-center justify-between">
        <p>© 2500 BC - 2026 AD Royal Bureau of Paradox Investigations. All rights and anomalies reserved.</p>
        <p className="mt-1 md:mt-0 text-slate-500">
          Powered by <span className="text-amber-500">Gemini Live Text & TTS Synthesizer</span>
        </p>
      </footer>
    </div>
  );
}