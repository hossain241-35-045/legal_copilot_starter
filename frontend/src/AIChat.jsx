import { useEffect, useRef, useState } from 'react';
import './AIChat.css';

const API = 'http://127.0.0.1:8000';

export default function AIChat({ authToken, language = 'en' }) {
  const isBn = language === 'bn';
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [voiceBusy, setVoiceBusy] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, busy]);

  async function sendMessage(event) {
    event.preventDefault();
    const cleaned = question.trim();
    if (cleaned.length < 5 || busy) return;
    if (!authToken) {
      setError(isBn ? 'চ্যাটবট ব্যবহার করতে আগে লগইন করুন।' : 'Please sign in to use the legal chatbot.');
      return;
    }

    const previous = messages.slice(-8).map(({ role, content }) => ({ role, content }));
    setMessages((items) => [...items, { role: 'user', content: cleaned }]);
    setQuestion('');
    setBusy(true);
    setError('');

    try {
      const response = await fetch(API + '/api/chat/ask', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + authToken,
        },
        body: JSON.stringify({ question: cleaned, history: previous }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || (isBn ? 'উত্তর তৈরি করা যায়নি।' : 'The assistant could not answer.'));
      setMessages((items) => [...items, {
        role: 'assistant',
        content: data.answer || data.message || '',
        sources: data.sources || [],
        disclaimer: data.disclaimer || '',
        status: data.status,
        provider: data.provider,
        limitations: data.limitations || [],
      }]);
    } catch (err) {
      setError(err.message || (isBn ? 'চ্যাটবটের সঙ্গে সংযোগ করা যায়নি।' : 'Could not connect to the chatbot.'));
    } finally {
      setBusy(false);
    }
  }

  async function playAnswer(text) {
    if (!text || voiceBusy) return;
    setVoiceBusy(true);
    setError('');
    try {
      const bangla = /[\u0980-\u09FF]/.test(text);
      const response = await fetch(API + '/api/voice/synthesize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + authToken,
        },
        body: JSON.stringify({ text: text.slice(0, 1800), language: bangla ? 'bn-BD' : 'en-US', voice_name: 'Kore' }),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.detail || 'Voice generation is not configured.');
      }
      const audioBlob = await response.blob();
      const url = URL.createObjectURL(audioBlob);
      const audio = new Audio(url);
      audio.onended = () => URL.revokeObjectURL(url);
      await audio.play();
    } catch (err) {
      setError(err.message || 'Could not play the answer.');
    } finally {
      setVoiceBusy(false);
    }
  }

  function startPrompt(value) {
    setQuestion(value);
  }

  return (
    <section className="ai-chat-shell" aria-label={isBn ? 'এআই আইনি চ্যাটবট' : 'AI legal chatbot'}>
      <div className="ai-chat-intro">
        <div>
          <div className="ai-chat-eyebrow">{isBn ? 'বাংলাদেশের আইন · সূত্রভিত্তিক চ্যাট' : 'BANGLADESH LAW · SOURCE-GROUNDED CHAT'}</div>
          <h2>{isBn ? 'আপনার আইনি সমস্যা লিখুন' : 'Describe your legal problem'}</h2>
          <p>{isBn
            ? 'বাংলা, ইংরেজি বা বাংলিশে (ইংরেজি অক্ষরে বাংলা) সমস্যা লিখুন। সহায়ক প্রশ্ন, প্রাসঙ্গিক আইন ও তথ্যসূত্রসহ উত্তর পাওয়ার চেষ্টা করবে।'
            : 'Describe your situation in English, Bangla, or Banglish (Roman Bangla). The assistant can ask follow-up questions and explain retrieved legal sources.'}</p>
        </div>
        <span className="ai-chat-status"><span /> {isBn ? 'AI সহায়ক' : 'AI assistant'}</span>
      </div>

      <div className="ai-chat-prompts">
        <button type="button" onClick={() => startPrompt(isBn
          ? 'আমার বাড়িওয়ালা কোনো লিখিত নোটিশ ছাড়াই আমাকে বাসা ছাড়তে বলেছে। আমি কী করতে পারি?'
          : 'My landlord told me to leave without a written notice. What should I check?')}>
          {isBn ? 'বাড়িভাড়া সমস্যা' : 'Rental problem'}
        </button>
        <button type="button" onClick={() => startPrompt(isBn
          ? 'আমার জমির দলিল ও খতিয়ানের তথ্যের মধ্যে অমিল আছে। কী কী নথি যাচাই করা দরকার?'
          : 'My land deed and record-of-rights details do not match. What documents should I verify?')}>
          {isBn ? 'জমি ও সম্পত্তি' : 'Land and property'}
        </button>
      </div>

      <div className="ai-chat-transcript" aria-live="polite">
        {messages.length === 0 && (
          <div className="ai-chat-empty">
            <span className="ai-chat-empty-icon">⚖</span>
            <strong>{isBn ? 'কী বিষয়ে সাহায্য দরকার?' : 'What do you need help with?'}</strong>
            <p>{isBn ? 'ঘটনার তারিখ, স্থান ও কী ঘটেছে—এসব তথ্য দিলে ভালোভাবে খুঁজতে সুবিধা হবে।' : 'Include dates, location and what happened to help the assistant retrieve relevant material.'}</p>
          </div>
        )}
        {messages.map((message, index) => (
          <article className={'ai-chat-message ' + (message.role === 'user' ? 'user' : 'assistant')} key={index}>
            <div className="ai-chat-message-label">{message.role === 'user' ? (isBn ? 'আপনি' : 'You') : 'Legal Copilot'}</div>
            <div className="ai-chat-message-content">{message.content}</div>
            {message.role === 'assistant' && message.sources?.length > 0 && (
              <div className="ai-chat-source-list">
                <strong>{isBn ? 'ব্যবহৃত আইন ও তথ্যসূত্র' : 'Retrieved laws and sources'}</strong>
                {message.sources.map((source) => (
                  <article className="ai-chat-source" key={source.citation}>
                    <div><b>[{source.citation}] {source.title}</b><span>{source.section} {source.section_title}</span></div>
                    {source.source_url && <a href={source.source_url} target="_blank" rel="noreferrer">{isBn ? 'মূল তথ্যসূত্র খুলুন' : 'Open official source'} ↗</a>}
                    <small>{source.source_publisher} · {source.accessed_on} · {source.source_status}</small>
                  </article>
                ))}
              </div>
            )}
            {message.role === 'assistant' && (
              <div className="ai-chat-answer-actions">
                <button type="button" onClick={() => playAnswer(message.content)} disabled={voiceBusy}>
                  {voiceBusy ? (isBn ? 'ভয়েস তৈরি হচ্ছে…' : 'Generating voice…') : (isBn ? '🔊 শুনুন' : '🔊 Listen')}
                </button>
                {message.provider && <span>{message.provider}{message.status === 'ai_grounded' ? ' · grounded answer' : ''}</span>}
              </div>
            )}
            {message.disclaimer && <p className="ai-chat-disclaimer">{message.disclaimer}</p>}
            {message.limitations?.length > 0 && <details className="ai-chat-limitations"><summary>{isBn ? 'সীমাবদ্ধতা দেখুন' : 'View limitations'}</summary><ul>{message.limitations.map((item, i) => <li key={i}>{item}</li>)}</ul></details>}
          </article>
        ))}
        {busy && <div className="ai-chat-thinking"><span /> {isBn ? 'আইনের তথ্য খোঁজা হচ্ছে এবং উত্তর তৈরি হচ্ছে…' : 'Searching the legal sources and preparing an answer…'}</div>}
        <div ref={bottomRef} />
      </div>

      {error && <div role="alert" className="ai-chat-error">{error}</div>}
      <form className="ai-chat-composer" onSubmit={sendMessage}>
        <textarea
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder={isBn ? 'বাংলা, ইংরেজি বা বাংলিশে আপনার আইনি সমস্যা লিখুন…' : 'Write in English, Bangla, or Banglish (Roman Bangla)…'}
          rows={3}
          maxLength={2000}
          required
        />
        <div className="ai-chat-composer-footer">
          <span>{question.length}/2000 · {isBn ? 'গোপনীয় বা সংবেদনশীল তথ্য লিখবেন না' : 'Do not include confidential or sensitive information'}</span>
          <button type="submit" disabled={busy || question.trim().length < 5}>
            {busy ? (isBn ? 'পাঠানো হচ্ছে…' : 'Sending…') : (isBn ? 'প্রশ্ন পাঠান' : 'Send question')} →
          </button>
        </div>
      </form>
      <p className="ai-chat-legal-note">
        {isBn
          ? 'গুরুত্বপূর্ণ: এটি আইনি তথ্য সহায়ক, আইনজীবী নয়। উত্তর কেবল ইনডেক্স করা তথ্যসূত্রের ওপর নির্ভর করবে। আইনভান্ডার অসম্পূর্ণ হলে সিস্টেম জানাবে।'
          : 'Important: This is a legal information assistant, not a lawyer. Answers depend on the indexed source corpus. The assistant should say when the corpus is incomplete.'}
      </p>
    </section>
  );
}
