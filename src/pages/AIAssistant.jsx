import { useState, useEffect, useRef } from "react";

import {
  Brain,
  Send,
  Mic,
  MicOff,
  ShieldCheck,
  Globe,
  Trash2,
  UserRound,
  AlertTriangle,
  BookOpen,
  Sparkles,
  MessageCircle
} from "lucide-react";

import "./AIAssistant.css";

const translations = {
  "en-IN": {
    welcome:
      "Hello! I am LifeLink Intelligence, your emergency response assistant. How can I help you?",

    placeholder: "Ask LifeLink AI...",

    response:
      "Your question has been received. Verified answers will be available after RAG backend integration.",

    suggestions: [
      "How does LifeLink emergency response work?",
      "How can I report an accident?",
      "How do I create a medical profile?",
      "How does Safe Ride work?"
    ],

    suggestedTitle: "Suggested Questions",

    listening: "Listening to your voice...",

    voiceError:
      "Unable to capture voice. Please check microphone permission.",

    unsupported:
      "Voice input is not supported in this browser.",

    warning:
      "This assistant is a prototype and is not a replacement for professional medical assistance or emergency services."
  },

  "te-IN": {
    welcome:
      "నమస్కారం! నేను లైఫ్‌లింక్ ఇంటెలిజెన్స్, మీ అత్యవసర సహాయకుడిని. నేను మీకు ఎలా సహాయం చేయగలను?",

    placeholder: "మీ ప్రశ్నను అడగండి...",

    response:
      "మీ ప్రశ్నను స్వీకరించాము. RAG సేవను అనుసంధానించిన తర్వాత ధృవీకరించిన సమాధానాలు మరియు ఆధారాలు అందుబాటులోకి వస్తాయి.",

    suggestions: [
      "లైఫ్‌లింక్ అత్యవసర సేవలు ఎలా పనిచేస్తాయి?",
      "ప్రమాదాన్ని ఎలా నివేదించాలి?",
      "మెడికల్ ప్రొఫైల్ ఎలా సృష్టించాలి?",
      "సేఫ్ రైడ్ ఎలా పనిచేస్తుంది?"
    ],

    suggestedTitle: "సూచించిన ప్రశ్నలు",

    listening: "మీ మాటలను వింటున్నాను...",

    voiceError:
      "మీ మాటలను గుర్తించలేకపోయాము. మైక్రోఫోన్ అనుమతిని తనిఖీ చేయండి.",

    unsupported:
      "ఈ బ్రౌజర్‌లో వాయిస్ ఇన్‌పుట్ అందుబాటులో లేదు.",

    warning:
      "ఇది ఒక నమూనా సహాయక వ్యవస్థ. ఇది వైద్య నిపుణుల సలహా లేదా అత్యవసర సేవలకు ప్రత్యామ్నాయం కాదు."
  },

  "hi-IN": {
    welcome:
      "नमस्ते! मैं लाइफलिंक इंटेलिजेंस हूँ, आपका आपातकालीन सहायक। मैं आपकी कैसे मदद कर सकता हूँ?",

    placeholder: "अपना प्रश्न पूछें...",

    response:
      "आपका प्रश्न प्राप्त हो गया है। RAG सेवा से जुड़ने के बाद सत्यापित उत्तर और स्रोत उपलब्ध होंगे।",

    suggestions: [
      "लाइफलिंक आपातकालीन सेवा कैसे काम करती है?",
      "दुर्घटना की रिपोर्ट कैसे करें?",
      "मेडिकल प्रोफाइल कैसे बनाएं?",
      "सेफ राइड कैसे काम करता है?"
    ],

    suggestedTitle: "सुझाए गए प्रश्न",

    listening: "आपकी आवाज़ सुन रहा हूँ...",

    voiceError:
      "आवाज़ पहचानने में समस्या हुई। माइक्रोफोन की अनुमति जांचें।",

    unsupported:
      "इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है।",

    warning:
      "यह एक प्रोटोटाइप सहायक है और पेशेवर चिकित्सा सहायता या आपातकालीन सेवाओं का विकल्प नहीं है।"
  }
};

function getWelcome(language) {
  return {
    role: "assistant",
    text: translations[language].welcome,
    sources: []
  };
}

function AIAssistant() {
  const [language, setLanguage] = useState("en-IN");

  const [messages, setMessages] = useState([
    getWelcome("en-IN")
  ]);

  const [question, setQuestion] = useState("");
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState("");

  const bottomRef = useRef(null);
  const recognitionRef = useRef(null);

  const t = translations[language];

  /* AUTO SCROLL */

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest"
    });
  }, [messages]);

  /* CLEANUP */

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
    };
  }, []);

  /* CHANGE LANGUAGE */

  function changeLanguage(newLanguage) {
    recognitionRef.current?.abort();

    setLanguage(newLanguage);
    setListening(false);
    setVoiceError("");

    setMessages(previous => {
      if (previous.length === 1) {
        return [getWelcome(newLanguage)];
      }

      return previous;
    });
  }

  /* SEND MESSAGE */

  function handleSend(text = question) {
    const value = text.trim();

    if (!value) {
      return;
    }

    const userMessage = {
      role: "user",
      text: value,
      sources: []
    };

    // Replace the demo response below with the
    // actual multilingual RAG backend response.

    const assistantMessage = {
      role: "assistant",
      text: t.response,
      sources: []
    };

    setMessages(previous => [
      ...previous,
      userMessage,
      assistantMessage
    ]);

    setQuestion("");
  }

  /* VOICE RECOGNITION */

  function startVoiceInput() {
    setVoiceError("");

    if (listening) {
      recognitionRef.current?.stop();
      return;
    }

    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setVoiceError(t.unsupported);
      return;
    }

    const recognition = new SpeechRecognition();

    recognitionRef.current = recognition;

    recognition.lang = language;
    recognition.interimResults = false;
    recognition.continuous = false;

    recognition.onstart = () => {
      setListening(true);
    };

    recognition.onresult = (event) => {
      const transcript =
        event.results[0][0].transcript;

      setQuestion(transcript);
    };

    recognition.onerror = () => {
      setListening(false);
      setVoiceError(t.voiceError);
    };

    recognition.onend = () => {
      setListening(false);
    };

    try {
      recognition.start();
    } catch {
      setListening(false);
      setVoiceError(t.voiceError);
    }
  }

  /* CLEAR CHAT */

  function clearChat() {
    recognitionRef.current?.abort();

    setMessages([getWelcome(language)]);
    setQuestion("");
    setListening(false);
    setVoiceError("");
  }

  return (
    <div className="ll-ai-page">

      {/* HEADER */}

      <section className="ll-ai-header">

        <div className="ll-ai-brand-icon">
          <Brain size={33} />
        </div>

        <div className="ll-ai-heading">

          <h1>LifeLink Intelligence</h1>

          <p>
            RAG-Powered Emergency Response Assistant
          </p>

        </div>

        <div className="ll-ai-controls">

          <div className="ll-ai-language">

            <Globe size={18} />

            <select
              aria-label="Select language"
              value={language}
              onChange={(e) =>
                changeLanguage(e.target.value)
              }
            >
              <option value="en-IN">
                English
              </option>

              <option value="te-IN">
                తెలుగు
              </option>

              <option value="hi-IN">
                हिंदी
              </option>

            </select>

          </div>

          <button
            className="ll-ai-clear"
            onClick={clearChat}
            title="Clear chat"
            aria-label="Clear chat"
          >
            <Trash2 size={19} />
          </button>

        </div>

      </section>

      {/* SAFETY NOTICE */}

      <div className="ll-ai-warning">

        <AlertTriangle size={19} />

        <p>{t.warning}</p>

      </div>

      {/* CHAT CONTAINER */}

      <section className="ll-ai-chat">

        <div className="ll-ai-chat-status">

          <span className="ll-ai-status-dot"></span>

          Knowledge service integration pending

        </div>

        {/* MESSAGES */}

        <div className="ll-ai-messages">

          {messages.map((message, index) => (

            <div
              className={`ll-ai-message ${message.role}`}
              key={index}
            >

              <div className="ll-ai-avatar">

                {message.role === "assistant"
                  ? <Brain size={21} />
                  : <UserRound size={21} />
                }

              </div>

              <div className="ll-ai-bubble">

                <strong>
                  {message.role === "assistant"
                    ? "LifeLink AI"
                    : "You"
                  }
                </strong>

                <p>{message.text}</p>

                {/* SOURCE REFERENCES */}

                {message.sources?.length > 0 && (

                  <div className="ll-ai-sources">

                    <div className="ll-ai-source-title">

                      <BookOpen size={17} />

                      Retrieved Sources

                    </div>

                    {message.sources.map((source, i) => (

                      <div
                        className="ll-ai-source-card"
                        key={i}
                      >

                        <span>{source.title}</span>

                        <small>
                          {source.page
                            ? `Page ${source.page}`
                            : ""
                          }
                        </small>

                      </div>

                    ))}

                  </div>

                )}

              </div>

            </div>

          ))}

          {/* SUGGESTIONS */}

          {messages.length === 1 && (

            <div className="ll-ai-suggestions">

              <div className="ll-ai-suggestion-heading">

                <Sparkles size={18} />

                {t.suggestedTitle}

              </div>

              <div className="ll-ai-suggestion-grid">

                {t.suggestions.map((item) => (

                  <button
                    key={item}
                    onClick={() => handleSend(item)}
                  >

                    <MessageCircle size={17} />

                    {item}

                  </button>

                ))}

              </div>

            </div>

          )}

          <div ref={bottomRef}></div>

        </div>

        {/* INPUT AREA */}

        <form
          className="ll-ai-input-area"
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
        >

          <input
            type="text"
            aria-label="Ask LifeLink AI"
            placeholder={t.placeholder}
            value={question}
            onChange={(e) =>
              setQuestion(e.target.value)
            }
          />

          {/* MICROPHONE */}

          <button
            type="button"
            className={`ll-ai-mic ${
              listening ? "listening" : ""
            }`}
            onClick={startVoiceInput}
            aria-label={
              listening
                ? "Stop voice input"
                : "Start voice input"
            }
          >

            {listening
              ? <MicOff size={22} />
              : <Mic size={22} />
            }

          </button>

          {/* SEND */}

          <button
            type="submit"
            className="ll-ai-send"
            disabled={!question.trim()}
            aria-label="Send message"
          >

            <Send size={21} />

          </button>

        </form>

        {listening && (

          <p className="ll-ai-voice-status">
            {t.listening}
          </p>

        )}

        {voiceError && (

          <p
            className="ll-ai-voice-error"
            role="alert"
          >
            {voiceError}
          </p>

        )}

        {/* FOOTER */}

        <div className="ll-ai-footer">

          <ShieldCheck size={16} />

          Source-grounded responses will be available
          after RAG integration.

        </div>

      </section>

    </div>
  );
}

export default AIAssistant;