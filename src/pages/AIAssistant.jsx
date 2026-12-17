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

import {
  askMedicalQuestion,
  getAIHealth
} from "../services/aiApi";

import "./AIAssistant.css";


const translations = {

  "en-IN": {

    welcome:
      "Hello! I am LifeLink Intelligence, your emergency response assistant. Ask me about first aid and emergency safety.",

    placeholder: "Ask LifeLink AI...",

    suggestions: [
      "What should I do after witnessing a road accident?",
      "What are the basic principles of first aid?",
      "What are the signs of shock?",
      "How can I safely assist an injured person?"
    ],

    suggestedTitle: "Suggested Questions",

    listening: "Listening to your voice...",

    loading: "Retrieving medical knowledge and generating an answer...",

    voiceError:
      "Unable to capture voice. Please check microphone permission.",

    unsupported:
      "Voice input is not supported in this browser.",

    warning:
      "This is a prototype, not a replacement for professional medical assistance. In a real emergency, call 112."
  },


  "te-IN": {

    welcome:
      "నమస్కారం! నేను లైఫ్‌లింక్ ఇంటెలిజెన్స్. ప్రథమ చికిత్స గురించి మీ ప్రశ్నలను అడగండి.",

    placeholder: "మీ ప్రశ్నను అడగండి...",

    suggestions: [
      "రోడ్డు ప్రమాదం జరిగినప్పుడు ఏమి చేయాలి?",
      "ప్రథమ చికిత్స అంటే ఏమిటి?",
      "షాక్ లక్షణాలు ఏమిటి?",
      "గాయపడిన వ్యక్తికి ఎలా సహాయం చేయాలి?"
    ],

    suggestedTitle: "సూచించిన ప్రశ్నలు",

    listening: "మీ మాటలను వింటున్నాను...",

    loading: "సమాధానం సిద్ధం చేస్తున్నాను...",

    voiceError:
      "మీ మాటలను గుర్తించలేకపోయాము. మైక్రోఫోన్ అనుమతిని తనిఖీ చేయండి.",

    unsupported:
      "ఈ బ్రౌజర్‌లో వాయిస్ ఇన్‌పుట్ అందుబాటులో లేదు.",

    warning:
      "ఇది ఒక నమూనా సహాయక వ్యవస్థ మాత్రమే. నిజమైన అత్యవసర పరిస్థితిలో 112కు కాల్ చేయండి."
  },


  "hi-IN": {

    welcome:
      "नमस्ते! मैं लाइफलिंक इंटेलिजेंस हूँ। प्राथमिक चिकित्सा के बारे में अपने प्रश्न पूछें।",

    placeholder: "अपना प्रश्न पूछें...",

    suggestions: [
      "सड़क दुर्घटना होने पर क्या करना चाहिए?",
      "प्राथमिक चिकित्सा क्या है?",
      "शॉक के लक्षण क्या हैं?",
      "घायल व्यक्ति की सुरक्षित सहायता कैसे करें?"
    ],

    suggestedTitle: "सुझाए गए प्रश्न",

    listening: "आपकी आवाज़ सुन रहा हूँ...",

    loading: "चिकित्सा जानकारी खोज रहा हूँ...",

    voiceError:
      "आवाज़ पहचानने में समस्या हुई। माइक्रोफोन की अनुमति जांचें।",

    unsupported:
      "इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है।",

    warning:
      "यह एक प्रोटोटाइप है। वास्तविक आपातकालीन स्थिति में 112 पर कॉल करें।"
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

  const [loading, setLoading] = useState(false);

  const [serviceStatus, setServiceStatus] = useState(
    "Checking knowledge service..."
  );

  const bottomRef = useRef(null);

  const recognitionRef = useRef(null);

  const requestRef = useRef(false);

  const chatVersionRef = useRef(0);

  const t = translations[language];


  // CHECK AI SERVICE STATUS

  useEffect(() => {

    let active = true;

    async function checkService() {

      try {

        const health = await getAIHealth();

        if (!active) return;

        if (!health.rag_ready) {

          setServiceStatus(
            "Knowledge base indexing required"
          );

        } else if (!health.gemini_configured) {

          setServiceStatus(
            "Gemini configuration required"
          );

        } else {

          setServiceStatus(
            "RAG knowledge service ready"
          );

        }

      } catch {

        if (active) {

          setServiceStatus(
            "AI service unavailable"
          );

        }

      }

    }

    checkService();

    const interval = setInterval(
      checkService,
      15000
    );

    return () => {

      active = false;

      clearInterval(interval);

    };

  }, []);


  // AUTO SCROLL

  useEffect(() => {

    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest"
    });

  }, [messages, loading]);


  // CLEANUP

  useEffect(() => {

    return () => {

      recognitionRef.current?.abort();

      chatVersionRef.current += 1;

    };

  }, []);


  // CHANGE LANGUAGE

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


  // SEND MESSAGE TO RAG BACKEND

  async function handleSend(text = question) {

    const value = text.trim();

    if (!value || requestRef.current) {
      return;
    }

    if (value.length < 3 || value.length > 1000) {

      setVoiceError(
        "Please enter a question between 3 and 1000 characters."
      );

      return;

    }

    requestRef.current = true;

    const currentVersion = chatVersionRef.current;

    setLoading(true);

    setVoiceError("");

    setQuestion("");

    setMessages(previous => [

      ...previous,

      {
        role: "user",
        text: value,
        sources: []
      }

    ]);


    try {

      const languageNames = {
        "en-IN": "English",
        "te-IN": "Telugu",
        "hi-IN": "Hindi"
      };

      const instruction =
        `\nAnswer in ${languageNames[language]}.`;

      const apiQuestion =
        value.slice(0, 1000 - instruction.length) +
        instruction;

      const response = await askMedicalQuestion(
        apiQuestion
      );

      if (currentVersion !== chatVersionRef.current) {
        return;
      }

      if (
        typeof response.answer !== "string" ||
        !response.answer.trim()
      ) {

        throw new Error(
          "No answer received from the AI service."
        );

      }

      const sources = Array.isArray(response.citations)

        ? response.citations
            .filter(source => source?.source)
            .map(source => ({
              title: source.source,
              page: source.page
            }))

        : [];


      setMessages(previous => [

        ...previous,

        {
          role: "assistant",

          text: response.answer,

          sources,

          humanReviewRequired:
            response.human_review_required === true
        }

      ]);

    } catch (error) {

      if (currentVersion !== chatVersionRef.current) {
        return;
      }

      setMessages(previous => [

        ...previous,

        {
          role: "assistant",

          text:
            "Unable to retrieve an AI answer. " +
            error.message +
            " For an immediate emergency, call 112.",

          sources: []
        }

      ]);

    } finally {

      requestRef.current = false;

      if (currentVersion === chatVersionRef.current) {

        setLoading(false);

      }

    }

  }


  // VOICE RECOGNITION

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


    recognition.onresult = event => {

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


  // CLEAR CHAT

  function clearChat() {

    if (loading) return;

    chatVersionRef.current += 1;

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
              disabled={loading}
              onChange={e =>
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
            disabled={loading}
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

          <span
            className="ll-ai-status-dot"
            style={{
              background:
                serviceStatus ===
                "RAG knowledge service ready"
                  ? "#22c55e"
                  : "#f59e0b"
            }}
          />

          {serviceStatus}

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
                    : "You"}

                </strong>


                <p style={{ whiteSpace: "pre-wrap" }}>

                  {message.text}

                </p>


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

                        <span>
                          {source.title}
                        </span>

                        <small>

                          {source.page != null
                            ? `Page ${source.page}`
                            : ""}

                        </small>

                      </div>

                    ))}

                  </div>

                )}


                {message.humanReviewRequired && (

                  <small
                    style={{
                      display: "block",
                      marginTop: "12px",
                      color: "#d97706"
                    }}
                  >

                    AI-generated information.
                    Qualified human review required.

                  </small>

                )}

              </div>

            </div>

          ))}


          {/* LOADING MESSAGE */}

          {loading && (

            <div className="ll-ai-message assistant">

              <div className="ll-ai-avatar">

                <Brain size={21} />

              </div>

              <div className="ll-ai-bubble">

                <strong>LifeLink AI</strong>

                <p>{t.loading}</p>

              </div>

            </div>

          )}


          {/* SUGGESTED QUESTIONS */}

          {messages.length === 1 && !loading && (

            <div className="ll-ai-suggestions">

              <div className="ll-ai-suggestion-heading">

                <Sparkles size={18} />

                {t.suggestedTitle}

              </div>


              <div className="ll-ai-suggestion-grid">

                {t.suggestions.map(item => (

                  <button
                    key={item}
                    onClick={() => handleSend(item)}
                    disabled={loading}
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
          onSubmit={e => {

            e.preventDefault();

            handleSend();

          }}
        >

          <input
            type="text"
            aria-label="Ask LifeLink AI"
            placeholder={t.placeholder}
            value={question}
            maxLength={1000}
            disabled={loading}
            onChange={e =>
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
            disabled={loading}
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


          {/* SEND BUTTON */}

          <button
            type="submit"
            className="ll-ai-send"
            disabled={
              !question.trim() || loading
            }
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

          AI-generated information based on retrieved
          medical documents. Human review required.

        </div>

      </section>

    </div>

  );

}

export default AIAssistant;