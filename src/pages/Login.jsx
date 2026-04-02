import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Phone, Lock, ArrowRight, Activity, Loader2, AlertCircle } from 'lucide-react';

export default function Login() {
  const [step, setStep] = useState(1);
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [apiOtpMessage, setApiOtpMessage] = useState(''); 
  const navigate = useNavigate();

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    
    if (phone.length !== 10 || !/^[0-9]+$/.test(phone)) {
      setError('Please enter a valid 10-digit phone number');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('http://127.0.0.1:5000/auth/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '+1' + phone }) 
      });
      const data = await response.json();
      
      if (data.success) {
        setStep(2);
        if (data.mock_otp) {
          setApiOtpMessage(`Mock OTP for testing: ${data.mock_otp}`);
        }
      } else {
        setError(data.error || 'Failed to send OTP');
      }
    } catch (err) {
      setError('Cannot connect to API server. Is Flask running on port 5000?');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    
    const otpString = otp.join('');
    if (otpString.length !== 6) {
      setError('Please enter a valid 6-digit OTP');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('http://127.0.0.1:5000/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: '+1' + phone, otp: otpString })
      });
      const data = await response.json();
      
      if (data.success) {
        localStorage.setItem('moodifyUserId', data.user.id);
        localStorage.setItem('moodifyUserPhone', data.user.phone);
        localStorage.setItem('moodifyUserName', data.user.name);
        navigate('/chat');
      } else {
        setError(data.error || 'Invalid OTP');
      }
    } catch (err) {
      setError('Cannot connect to API server. Is Flask running on port 5000?');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index, value) => {
    if (value.length > 1) value = value.slice(value.length - 1);
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    
    // Auto focus next input
    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`);
      if (nextInput) nextInput.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      const prevInput = document.getElementById(`otp-${index - 1}`);
      if (prevInput) prevInput.focus();
    }
  };

  return (
    <div className="mesh-bg relative z-10 flex flex-1 items-center justify-center p-4 min-h-screen">
      {/* Background Particles/Nodes abstraction */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none opacity-20 hidden md:block">
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute bg-white rounded-full"
            style={{
              width: Math.random() * 4 + 1 + 'px',
              height: Math.random() * 4 + 1 + 'px',
              top: Math.random() * 100 + '%',
              left: Math.random() * 100 + '%',
            }}
            animate={{
              y: [0, Math.random() * -100 - 50],
              opacity: [0, 1, 0],
            }}
            transition={{
              duration: Math.random() * 5 + 5,
              repeat: Infinity,
              ease: "linear",
            }}
          />
        ))}
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="glass-panel w-full max-w-md rounded-[2rem] p-8 md:p-10 relative z-10"
      >
        <div className="flex flex-col items-center mb-10">
          <motion.div 
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 200, delay: 0.2 }}
            className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-primary to-accent flex items-center justify-center mb-5 shadow-[0_0_30px_rgba(124,58,237,0.4)]"
          >
            <Activity className="w-8 h-8 text-white" />
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-3xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400"
          >
            Moodify
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-neutral mt-2 text-center text-sm"
          >
            AI-Powered Chat with Real-time Sentiment Analysis
          </motion.p>
        </div>

        {error && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mb-6 p-3 rounded-xl bg-negative/20 border border-negative/30 flex items-center gap-2 text-negative text-sm w-full"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <p>{error}</p>
          </motion.div>
        )}

        <AnimatePresence mode="wait">
          {step === 1 ? (
            <motion.form 
              key="phone-step"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.3 }}
              onSubmit={handleSendOtp}
              className="space-y-6"
            >
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300 ml-1">Phone Number</label>
                <div className="relative flex items-center">
                  <Phone className="absolute left-4 w-5 h-5 text-neutral" />
                  <span className="absolute left-11 text-slate-300 font-medium">+1</span>
                  <input 
                    type="tel" 
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="glass-input w-full pl-20"
                    placeholder="Enter your phone number"
                    disabled={loading}
                    autoFocus
                  />
                </div>
              </div>
              <motion.button 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit" 
                disabled={loading}
                className="glass-button w-full flex items-center justify-center gap-2 group mt-8 disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                  <>
                    <span>Send OTP</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </motion.button>
            </motion.form>
          ) : (
            <motion.form 
              key="otp-step"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.3 }}
              onSubmit={handleVerifyOtp}
              className="space-y-6"
            >
              {apiOtpMessage && (
                <div className="mb-4 p-2 bg-accent/20 border border-accent/30 rounded-lg text-accent text-xs text-center font-mono">
                  {apiOtpMessage}
                </div>
              )}
              <div className="space-y-3">
                <div className="flex justify-between items-center mb-2">
                  <label className="text-sm font-medium text-slate-300 ml-1">Enter OTP</label>
                  <button type="button" onClick={() => {setStep(1); setOtp(['','','','','',''])}} className="text-xs text-accent hover:text-white transition-colors" disabled={loading}>
                    Change Number
                  </button>
                </div>
                <div className="flex gap-2 justify-between">
                  {otp.map((digit, index) => (
                    <input
                      key={index}
                      id={`otp-${index}`}
                      type="text"
                      inputMode="numeric"
                      className="glass-input w-[3.25rem] h-[3.75rem] text-center text-2xl font-bold p-0 focus:scale-105 transition-transform bg-dark-200/60 disabled:opacity-50"
                      value={digit}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleKeyDown(index, e)}
                      autoComplete="off"
                      disabled={loading}
                    />
                  ))}
                </div>
              </div>
              <motion.button 
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit" 
                disabled={loading}
                className="glass-button w-full flex items-center justify-center gap-2 group mt-8 disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>Verify & Login</span>
                  </>
                )}
              </motion.button>
              <p className="text-center text-xs text-neutral mt-4">
                Didn't receive code? <button type="button" onClick={handleSendOtp} disabled={loading} className="text-accent hover:underline">Resend</button>
              </p>
            </motion.form>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
