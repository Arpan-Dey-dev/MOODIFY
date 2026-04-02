import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import EmojiPicker, { Theme } from 'emoji-picker-react';
import { io } from 'socket.io-client';
import { 
  Search, Phone, Video, Info, Send, Mic, Smile, X,
  ShieldAlert, Languages, CheckCheck, PhoneOff, Play, Square, Loader2 
} from 'lucide-react';

export default function Dashboard() {
  const navigate = useNavigate();
  const [chatContacts, setChatContacts] = useState([]);
  const [activeContact, setActiveContact] = useState(null);
  const [activeMessages, setActiveMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  
  // Advanced features state
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [callState, setCallState] = useState(null); 
  
  // Web Speech & Audio state
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const [speechRecognition, setSpeechRecognition] = useState(null);
  const [playingAudioId, setPlayingAudioId] = useState(null);
  const [liveTranscription, setLiveTranscription] = useState('');
  
  const recordingTimeRef = useRef(0);
  const liveTranscriptionRef = useRef('');
  const currentAudioUrlRef = useRef(null);
  const audioRefs = useRef({});
  const messagesEndRef = useRef(null);
  
  const myUserId = localStorage.getItem('moodifyUserId');
  const myUserName = localStorage.getItem('moodifyUserName');
  
  // Single persistent socket connection
  const socketRef = useRef(null);

  const activeContactRef = useRef(activeContact);
  useEffect(() => {
    activeContactRef.current = activeContact;
  }, [activeContact]);

  useEffect(() => {
    if (!myUserId) {
      navigate('/');
      return;
    }

    // Initialize Multiplayer Socket
    const socket = io('http://127.0.0.1:5000');
    socketRef.current = socket;
    
    socket.on('connect', () => {
      socket.emit('register', { user_id: myUserId });
    });

    socket.on('user_status_changed', (data) => {
      setChatContacts(prev => prev.map(c => c.id == data.id ? { ...c, online: data.online, time: data.last_seen || c.time } : c));
    });

    const handleReceiveMessage = (msg) => {
      const currentActive = activeContactRef.current;
      if (currentActive && currentActive.id == msg.sender_id) {
        setActiveMessages(prev => {
          if (prev.find(m => m.id === msg.id)) return prev;
          return [...prev, msg];
        });
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
      } else {
        setChatContacts(prev => prev.map(c => c.id == msg.sender_id ? { ...c, unread: (c.unread || 0) + 1 } : c));
      }
    };

    const handleMessageSent = (msg) => {
      setActiveMessages(prev => {
         if (prev.find(m => m.id === msg.id)) return prev;
         return [...prev, msg];
      });
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    };

    const handleUserTypingStatus = (data) => {
      const currentActive = activeContactRef.current;
      if (currentActive && currentActive.id == data.sender_id) {
          setIsTyping(data.typing);
          setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
      }
    };

    socket.on('receive_message', handleReceiveMessage);
    socket.on('message_sent', handleMessageSent);
    socket.on('user_typing_status', handleUserTypingStatus);

    return () => {
      socket.disconnect();
    };
  }, [myUserId, navigate]);

  useEffect(() => {
    fetch(`http://127.0.0.1:5000/api/contacts?user_id=${myUserId}`)
      .then(res => res.json())
      .then(data => {
        setChatContacts(data);
        if (data.length > 0) handleContactClick(data[0]);
        setIsLoadingContacts(false);
      })
      .catch(err => {
          console.error("Failed to fetch contacts", err);
          setIsLoadingContacts(false);
      });
  }, [myUserId, navigate]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeMessages, isTyping]);

  useEffect(() => {
    let interval;
    if (isRecording) {
      interval = setInterval(() => {
        setRecordingTime(prev => {
          recordingTimeRef.current = prev + 1;
          return prev + 1;
        });
      }, 1000);
    } else {
      setRecordingTime(0);
      recordingTimeRef.current = 0;
    }
    return () => clearInterval(interval);
  }, [isRecording]);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.onresult = (event) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) { transcript += event.results[i][0].transcript; }
        setLiveTranscription(transcript);
        liveTranscriptionRef.current = transcript;
      };
      recognition.onerror = () => setIsRecording(false);
      setSpeechRecognition(recognition);
    }
  }, []);

  const handleContactClick = async (contact) => {
    setActiveContact(contact);
    setChatContacts(prev => prev.map(c => c.id === contact.id ? { ...c, unread: 0 } : c));
    setIsLoadingMessages(true);
    
    try {
      const res = await fetch(`http://127.0.0.1:5000/api/messages?user_id=${myUserId}&contact_id=${contact.id}`);
      const data = await res.json();
      setActiveMessages(data);
    } catch(err) {
      console.error(err);
    }
    setIsLoadingMessages(false);
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const dispatchSocketMessage = (textRaw, audioData = null) => {
    if ((!textRaw.trim() && !audioData) || !activeContact) return;
    
    socketRef.current.emit('send_message', {
       sender_id: myUserId,
       receiver_id: activeContact.id,
       text: textRaw || "🎙️ Voice Message",
       audioData: audioData
    });
  };

  const handleSend = (e) => {
    if (e) e.preventDefault();
    if (!inputText.trim()) return;
    dispatchSocketMessage(inputText);
    setInputText('');
    setShowEmojiPicker(false);
    
    // Clear typing status on blast
    socketRef.current.emit('typing', { sender_id: myUserId, receiver_id: activeContact.id, typing: false });
  };

  const handleInputChange = (e) => {
    setInputText(e.target.value);
    if (!activeContact) return;
    socketRef.current.emit('typing', { sender_id: myUserId, receiver_id: activeContact.id, typing: e.target.value.length > 0 });
  };

  const handleEmojiClick = (emojiData) => {
    setInputText(prev => prev + emojiData.emoji);
  };

  const blobToBase64 = (blob) => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.readAsDataURL(blob);
    });
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
      recorder.onstop = async () => {
        const audioBlob = new Blob(chunks, { type: 'audio/webm' });
        currentAudioUrlRef.current = URL.createObjectURL(audioBlob);
        
        // Convert to Base64 and beam across websocket to backend DB
        const base64Audio = await blobToBase64(audioBlob);
        const text = liveTranscriptionRef.current || 'Voice Message';
        dispatchSocketMessage(text, base64Audio);
        
        stream.getTracks().forEach(track => track.stop());
      };
      
      setMediaRecorder(recorder);
      recorder.start();
      setIsRecording(true);
      setRecordingTime(0);
      setLiveTranscription('');
      liveTranscriptionRef.current = '';

      if (speechRecognition) {
        try { speechRecognition.start(); } catch(e){}
      }
    } catch (err) {
      console.error("Mic access denied:", err);
      setIsRecording(true);
    }
  };

  const stopRecording = () => {
    setIsRecording(false);
    
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
       mediaRecorder.stop();
    }
    if (speechRecognition) {
      try { speechRecognition.stop(); } catch(e){}
    }
  };
  
  const togglePlay = (msg) => {
     if (playingAudioId === msg.id) {
       audioRefs.current[msg.id]?.pause();
       setPlayingAudioId(null);
     } else {
       if (playingAudioId && audioRefs.current[playingAudioId]) {
         audioRefs.current[playingAudioId].pause();
       }
       if (!audioRefs.current[msg.id]) {
         const audio = new Audio(msg.audioUrl);
         audio.onended = () => setPlayingAudioId(null);
         audioRefs.current[msg.id] = audio;
       }
       audioRefs.current[msg.id].play();
       setPlayingAudioId(msg.id);
     }
  };

  const startCall = (type) => {
    setCallState({ type, status: 'ringing' });
    setTimeout(() => { if(callState && callState.status !== 'connected') setCallState({ type, status: 'connected' }); }, 3000);
  };
  const endCall = () => setCallState(null);

  const getSentimentColor = (s) => {
    if (s === 'positive') return 'bg-positive/20 text-positive border-positive/30';
    if (s === 'negative') return 'bg-negative/20 text-negative border-negative/30';
    return 'bg-neutral/20 text-slate-300 border-neutral/30';
  };

  const [isLoadingContacts, setIsLoadingContacts] = useState(true);

  if (isLoadingContacts && !activeContact) {
     return (
       <div className="flex h-screen items-center justify-center bg-dark-200 text-white w-full flex-col gap-4">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />
          <p className="text-sm text-neutral animate-pulse">Connecting to Live Servers...</p>
       </div>
     )
  }

  if (!activeContact && chatContacts.length === 0) {
      return (
        <div className="flex h-screen items-center justify-center bg-dark-200 text-white w-full flex-col gap-4 p-6 text-center">
          <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-full bg-primary/10 blur-[120px] pointer-events-none" />
           <div className="w-20 h-20 rounded-full bg-dark-100 flex items-center justify-center border border-white/5 shadow-2xl relative z-10"><Info className="w-10 h-10 text-primary" /></div>
           <h2 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400 relative z-10">You're the first one here!</h2>
           <p className="text-neutral max-w-sm relative z-10">Open a second incognito browser window and log in with a different phone number to start chatting in real-time!</p>
           <div className="absolute top-4 left-4 text-xs font-mono text-white/30 tracking-widest">SOCKET_CLIENT_ID: {myUserId}</div>
        </div>
      )
  }

  return (
    <div className="mesh-bg flex h-screen overflow-hidden text-white relative z-10 w-full p-2 md:p-4 gap-4">
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-full bg-primary/10 blur-[120px] pointer-events-none" />

      {/* CALL OVERLAY MODAL */}
      <AnimatePresence>
        {callState && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center bg-dark-200/90 backdrop-blur-xl">
            <div className="flex flex-col items-center relative">
              {callState.status === 'ringing' && (
                <>
                  <motion.div animate={{ scale: [1, 1.5, 1], opacity: [0.3, 0, 0.3] }} transition={{ repeat: Infinity, duration: 2 }} className="absolute w-40 h-40 bg-primary/30 rounded-full" />
                  <motion.div animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0, 0.5] }} transition={{ repeat: Infinity, duration: 2, delay: 0.5 }} className="absolute w-32 h-32 bg-primary/40 rounded-full" />
                </>
              )}
              
              <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-dark-100 to-slate-700 border-2 border-primary flex items-center justify-center text-4xl font-bold z-10 shadow-[0_0_30px_rgba(124,58,237,0.5)]">
                {activeContact.avatar}
              </div>
              
              <h2 className="text-3xl font-bold mt-6">{activeContact.name}</h2>
              <p className="text-neutral mt-2 text-lg">
                {callState.status === 'ringing' ? `${callState.type === 'video' ? 'Video' : 'Voice'} calling...` : '00:01'}
              </p>
              
              <div className="flex gap-6 mt-12 z-10">
                {callState.status === 'ringing' ? (
                  <button onClick={endCall} className="w-16 h-16 rounded-full bg-negative flex items-center justify-center shadow-lg hover:scale-110 transition-transform"><PhoneOff className="w-8 h-8" /></button>
                ) : (
                  <>
                    {callState.type === 'video' && <button className="w-14 h-14 rounded-full bg-dark-100/80 border border-white/20 flex items-center justify-center hover:bg-white/10"><Video className="w-6 h-6" /></button>}
                    <button className="w-14 h-14 rounded-full bg-dark-100/80 border border-white/20 flex items-center justify-center hover:bg-white/10"><Mic className="w-6 h-6" /></button>
                    <button onClick={endCall} className="w-14 h-14 rounded-full bg-negative flex items-center justify-center shadow-[0_0_20px_rgba(220,38,38,0.5)] hover:scale-110 transition-transform"><PhoneOff className="w-6 h-6" /></button>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* LEFT SIDEBAR */}
      <motion.div initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} className="glass-card w-full md:w-80 lg:w-96 flex-col hidden md:flex border-white/5 backdrop-blur-2xl bg-dark-100/40 z-10">
        <div className="p-4 border-b border-white/5 flex flex-col gap-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">Chats</h2>
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center border border-primary/30">
              <span className="text-sm font-bold text-primary">{myUserName ? myUserName[0] : 'Me'}</span>
            </div>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral" />
            <input type="text" placeholder="Search users here..." className="w-full bg-dark-200/50 border border-white/10 rounded-xl py-2 pl-9 pr-4 text-sm outline-none focus:border-primary/50 text-white placeholder-neutral" />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 scrollbar-hide">
          {chatContacts.map((contact) => {
            return (
              <motion.div whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }} key={contact.id} onClick={() => handleContactClick(contact)} className={`p-3 mb-1 rounded-xl cursor-pointer transition-all flex items-center gap-3 relative overflow-hidden group ${activeContact.id === contact.id ? 'bg-primary/10 border border-primary/20 shadow-[0_0_15px_-3px_rgba(124,58,237,0.1)]' : 'hover:bg-white/5 border border-transparent'}`}>
                {activeContact.id === contact.id && <motion.div layoutId="active-indicator" className="absolute left-0 top-0 bottom-0 w-1 bg-primary shadow-[0_0_10px_rgba(124,58,237,0.8)]" />}
                <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-dark-200 to-slate-700 font-bold flex items-center justify-center text-lg relative flex-shrink-0 border border-white/5">
                  {contact.avatar}
                  {contact.online && <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-positive rounded-full border-[2.5px] border-dark-100 shadow-[0_0_5px_rgba(22,163,74,0.5)]"></div>}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-baseline mb-1">
                    <h4 className="font-semibold text-[15px] truncate pr-2 group-hover:text-glow-primary transition-all">{contact.name}</h4>
                    <span className="text-[10px] text-neutral flex-shrink-0">{contact.time}</span>
                  </div>
                  <div className="flex justify-between items-center pr-1">
                    <p className="text-xs text-slate-400 truncate pr-2">Tap to chat with {contact.name.split(' ')[0]}</p>
                    {contact.unread > 0 && <span className="bg-primary text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full shadow-[0_0_10px_rgba(124,58,237,0.5)]">{contact.unread}</span>}
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>
      </motion.div>

      {/* RIGHT CHAT PANEL */}
      <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }} className="glass-card flex-1 flex flex-col relative z-20 border-white/5 backdrop-blur-2xl bg-dark-100/60 overflow-hidden">
        
        {/* Chat Header */}
        <div className="p-3 sm:p-4 border-b border-white/5 flex justify-between items-center bg-dark-200/80 backdrop-blur-xl sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button className="md:hidden p-1 mr-1 rounded-full hover:bg-white/10" onClick={() => navigate('/analytics')}>
              <Search className="w-5 h-5 hidden" />
            </button>
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-dark-200 to-slate-700 flex items-center justify-center font-bold border border-white/10 relative">
              {activeContact.avatar}
              {activeContact.online && <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-positive rounded-full border-2 border-dark-100"></div>}
            </div>
            <div className="flex flex-col">
              <h3 className="font-semibold text-lg leading-tight group text- glow-primary">{activeContact.name}</h3>
              {isTyping ? (
                <p className="text-xs text-primary animate-pulse font-medium mt-0.5">typing...</p>
              ) : (
                <p className={`text-[11px] mt-0.5 ${activeContact.online ? 'text-positive/80' : 'text-slate-400'}`}>
                  {activeContact.online ? 'Online' : `last seen at ${activeContact.time}`}
                </p>
              )}
            </div>
          </div>
          <div className="flex gap-1 sm:gap-4 items-center">
            <button onClick={() => startCall('video')} className="p-2 sm:p-2 rounded-full hover:bg-white/10 transition-colors text-slate-300"><Video className="w-5 h-5" /></button>
            <button onClick={() => startCall('voice')} className="p-2 sm:p-2 rounded-full hover:bg-white/10 transition-colors text-slate-300"><Phone className="w-5 h-5" /></button>
            <div className="w-px h-6 bg-white/10 mx-1"></div>
            <button onClick={() => navigate('/analytics')} className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent/10 text-accent hover:bg-accent/20 transition-colors text-xs font-semibold border border-accent/20">
              Mood Analytics
            </button>
            <button className="p-2 rounded-full hover:bg-white/10 transition-colors text-slate-300"><Search className="w-5 h-5" /></button>
          </div>
        </div>
        
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 relative scrollbar-hide" onClick={() => setShowEmojiPicker(false)}>
          
          <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: "radial-gradient(#ffffff 1px, transparent 1px)", backgroundSize: "20px 20px" }}></div>

          {isLoadingMessages ? (
             <div className="flex justify-center items-center h-full opacity-50 space-y-3 relative z-10 w-full">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
             </div>
          ) : activeMessages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full opacity-50 space-y-3 relative z-10">
              <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center"><CheckCheck className="w-8 h-8" /></div>
              <p className="bg-dark-100/50 px-4 py-1.5 rounded-full text-xs">Say hello to {activeContact.name}!</p>
            </div>
          ) : null}
          
          {activeMessages.length > 0 && !isLoadingMessages && (
             <div className="w-full flex justify-center sticky top-2 z-20 opacity-80 pointer-events-none mb-2">
                <span className="bg-dark-100/80 backdrop-blur-md px-3 py-1 rounded-lg text-[11px] font-medium text-slate-300 border border-white/5 shadow-sm">Today</span>
             </div>
          )}

          <AnimatePresence initial={false}>
            {activeMessages.map((msg, idx) => {
              const prevMsg = activeMessages[idx - 1];
              const isFirstInGroup = !prevMsg || prevMsg.sender !== msg.sender;
              
              return (
              <motion.div key={msg.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className={`flex flex-col max-w-[85%] sm:max-w-[75%] ${msg.isMine ? 'self-end items-end' : 'self-start items-start'} relative group z-10 ${!isFirstInGroup ? 'mt-[-6px]' : 'mt-1'}`}>
                {isFirstInGroup && !msg.isMine && <span className="text-[11px] text-primary/90 font-semibold mb-1 ml-2">{msg.sender}</span>}
                
                <div className={`relative p-2.5 px-3.5 rounded-2xl shadow-sm ${msg.isMine ? 'bg-gradient-to-br from-primary/90 to-primary text-white rounded-tr-none' : 'bg-dark-100 border border-white/5 text-slate-100 rounded-tl-none'} ${msg.isToxic ? 'border-l-4 border-l-negative shadow-[0_0_15px_rgba(220,38,38,0.2)]' : ''}`}>
                  
                  {isFirstInGroup && msg.isMine && (
                     <div className="absolute top-0 -right-2 w-3 h-3 bg-primary" style={{ clipPath: 'polygon(0 0, 0% 100%, 100% 0)' }}></div>
                  )}
                  {isFirstInGroup && !msg.isMine && (
                     <div className="absolute top-0 -left-2 w-3 h-3 bg-dark-100" style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%)' }}></div>
                  )}

                  <p className="text-[15px] leading-relaxed relative z-10">{msg.text}</p>
                  
                  {msg.translated && <div className="mt-1 pt-1.5 border-t border-white/20 text-xs italic opacity-90 flex items-start gap-1"><Languages className="w-3.5 h-3.5 mt-0.5 opacity-70" /> {msg.translated}</div>}
                  {msg.isToxic && <div className="absolute -top-2 -right-2 bg-dark-200 p-1 rounded-full border border-negative/50 shadow-lg z-20"><ShieldAlert className="w-3.5 h-3.5 text-negative" /></div>}
                  {msg.emotion && <div className={`absolute -bottom-2 ${msg.isMine ? '-left-2' : '-right-2'} bg-dark-200 text-sm p-0.5 rounded-full border border-white/10 shadow-sm z-20 flex items-center justify-center w-6 h-6`}>{msg.emotion}</div>}
                  
                  <div className={`flex items-center justify-end gap-1 mt-1 float-right ml-4 pt-1`}>
                    {msg.sentiment && (
                      <span className={`px-1.5 py-0.5 rounded-sm text-[8px] font-bold uppercase tracking-wider flex items-center gap-1 ${getSentimentColor(msg.sentiment)}`}>
                        {msg.sentiment}
                      </span>
                    )}
                    <span className="text-[9px] text-white/60 ml-1">{msg.time}</span>
                    {msg.isMine && (
                      <CheckCheck className={`w-3.5 h-3.5 ${msg.sentiment && msg.sentiment !== 'neutral' ? 'text-accent' : 'text-accent/80'}`} />
                    )}
                  </div>
                  <div className="clear-both hidden"></div>
                </div>
              </motion.div>
            );
            })}
          </AnimatePresence>
          
          <AnimatePresence>
            {isTyping && (
              <motion.div initial={{ opacity: 0, scale: 0.9, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 10 }} className="self-start bg-dark-100/80 backdrop-blur-md border border-white/5 rounded-2xl rounded-tl-none p-4 shadow-lg relative group z-10 w-16 h-10 flex items-center justify-center gap-1.5 mt-2">
                <div className="absolute top-0 -left-2 w-3 h-3 bg-dark-100/90" style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%)' }}></div>
                <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '150ms', animationDuration: '1s' }}></div>
                <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '300ms', animationDuration: '1s' }}></div>
              </motion.div>
            )}
          </AnimatePresence>
          
          <div ref={messagesEndRef} />
        </div>

        {/* EMOJI PICKER POPOVER */}
        <AnimatePresence>
          {showEmojiPicker && (
            <motion.div initial={{ opacity: 0, scale: 0.9, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 20 }} className="absolute bottom-[80px] left-4 z-40 shadow-2xl rounded-xl overflow-hidden border border-white/10">
              <EmojiPicker theme={Theme.DARK} onEmojiClick={handleEmojiClick} searchDisabled />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Input Area */}
        <div className="p-2 sm:p-3 bg-dark-200/90 backdrop-blur-xl shrink-0 z-30 relative flex items-end gap-2">
          
          <button type="button" onClick={() => setShowEmojiPicker(!showEmojiPicker)} className={`p-2 sm:p-3 rounded-full transition-colors flex-shrink-0 hover:bg-white/5 ${showEmojiPicker ? 'text-primary' : 'text-neutral'}`}><Smile className="w-6 h-6" /></button>
          
          <button type="button" className={`p-2 sm:p-3 rounded-full transition-colors flex-shrink-0 hover:bg-white/5 text-neutral disabled:opacity-50`} disabled={isRecording}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-paperclip"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>
          </button>
          
          {isRecording ? (
            <div className="flex-1 flex items-center justify-between gap-4 p-2.5 px-6 rounded-3xl bg-dark-100 border border-negative/30 animate-pulse">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full bg-negative animate-bounce"></div>
                <span className="text-negative font-mono text-sm tracking-widest">{formatTime(recordingTime)}</span>
                {liveTranscription && <span className="text-xs text-white/50 ml-4 max-w-[150px] truncate">{liveTranscription}...</span>}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSend} className="flex-1 flex items-end bg-dark-100 rounded-3xl border border-white/5 focus-within:border-primary/50 transition-all shadow-[0_0_15px_rgba(0,0,0,0.5)] z-20">
              <textarea value={inputText} onChange={handleInputChange} onKeyDown={(e) => { if(e.key === 'Enter' && !e.shiftKey) handleSend(e); }} placeholder="Type a message..." className="bg-transparent border-none outline-none flex-1 text-sm text-white resize-none max-h-32 min-h-[22px] py-3.5 px-4 scrollbar-hide w-full" rows="1" />
            </form>
          )}

          <div className="flex-shrink-0 mb-0.5">
            {!inputText.trim() ? (
              <button type="button" onMouseDown={!isRecording ? startRecording : stopRecording} onClick={isRecording ? stopRecording : undefined} className={`p-3.5 rounded-full text-white shadow-lg transition-all ${isRecording ? 'bg-negative hover:bg-negative/80' : 'bg-primary hover:bg-primary/90'}`}>
                {isRecording ? <Square className="w-5 h-5" /> : <Mic className="w-5 h-5 ml-0.5" />}
              </button>
            ) : (
              <motion.button initial={{ scale: 0 }} animate={{ scale: 1 }} onClick={handleSend} type="button" className="p-3.5 rounded-full bg-primary flex items-center justify-center text-white shadow-lg hover:bg-primary/90 transition-colors">
                <Send className="w-5 h-5 ml-1" />
              </motion.button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
