import { useState } from 'react';
import './AIChat.css';

const API = 'http://127.0.0.1:8000';

export default function LawyerRecommender({ language = 'en' }) {
  const isBn = language === 'bn';
  const [problem, setProblem] = useState('');
  const [district, setDistrict] = useState('');
  const [mode, setMode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  async function recommend(event) {
    event.preventDefault();
    if (problem.trim().length < 8 || busy) return;
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const response = await fetch(API + '/api/lawyers/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problem: problem.trim(),
          district: district || null,
          mode: mode || null,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Could not match this issue to the directory.');
      setResult(data);
    } catch (err) {
      setError(err.message || 'Could not request lawyer suggestions.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="lawyer-recommender">
      <div className="lawyer-recommender-heading">
        <div>
          <div className="ai-chat-eyebrow">{isBn ? 'সমস্যা অনুযায়ী মিল খোঁজা' : 'ISSUE-BASED LAWYER MATCHING'}</div>
          <h3>{isBn ? 'আপনার সমস্যার ধরন অনুযায়ী আইনজীবী খুঁজুন' : 'Find a lawyer by describing your problem'}</h3>
          <p>{isBn ? 'সমস্যার সংক্ষিপ্ত বিবরণ দিন; সিস্টেম সংশ্লিষ্ট আইনি দক্ষতার প্রোফাইল মিলিয়ে দেখবে।' : 'Describe the issue. The system matches the description with lawyer expertise categories.'}</p>
        </div>
      </div>
      <form className="lawyer-recommender-form" onSubmit={recommend}>
        <label>
          {isBn ? 'আপনার সমস্যা' : 'Describe the issue'}
          <textarea value={problem} onChange={(event) => setProblem(event.target.value)} rows={3} maxLength={2000} minLength={8} required placeholder={isBn ? 'যেমন: জমির মালিকানা নিয়ে বিরোধ হয়েছে…' : 'Example: I have a dispute about land ownership…'} />
        </label>
        <div className="lawyer-recommender-filters">
          <label>{isBn ? 'জেলা (ঐচ্ছিক)' : 'District (optional)'}
            <select value={district} onChange={(event) => setDistrict(event.target.value)}>
              <option value="">{isBn ? 'যেকোনো জেলা' : 'Any district'}</option>
              <option>Dhaka</option><option>Chattogram</option><option>Rajshahi</option><option>Sylhet</option><option>Khulna</option>
            </select>
          </label>
          <label>{isBn ? 'পরামর্শের মাধ্যম' : 'Consultation mode'}
            <select value={mode} onChange={(event) => setMode(event.target.value)}>
              <option value="">{isBn ? 'যেকোনো মাধ্যম' : 'Any mode'}</option>
              <option>Online</option><option>In-person</option>
            </select>
          </label>
          <button type="submit" disabled={busy || problem.trim().length < 8}>{busy ? (isBn ? 'মিল খোঁজা হচ্ছে…' : 'Matching…') : (isBn ? 'আইনজীবী সাজেস্ট করুন' : 'Suggest lawyers')} →</button>
        </div>
      </form>
      {error && <div className="ai-chat-error" role="alert">{error}</div>}
      {result && (
        <div className="lawyer-recommend-results" aria-live="polite">
          {result.category && <p><strong>{isBn ? 'সম্ভাব্য ক্ষেত্র:' : 'Possible legal area:'}</strong> {Array.isArray(result.category) ? result.category.join(', ') : result.category}</p>}
          {result.status === 'needs_more_detail' && <p>{isBn ? 'সমস্যাটি বুঝতে আরও তথ্য প্রয়োজন। জমি, ভাড়া, পরিবার, ফৌজদারি, চাকরি বা ব্যবসার মতো বিষয় উল্লেখ করুন।' : result.message}</p>}
          {result.suggestions?.length > 0 && result.suggestions.map((lawyer) => (
            <article className="lawyer-recommend-card" key={lawyer.id}>
              <div className="lawyer-recommend-card-top">
                <strong>{lawyer.display_name}</strong>
                <span>{lawyer.is_demo ? (isBn ? 'কাল্পনিক ডেমো' : 'Fictional demo') : (isBn ? 'যাচাই অবস্থা পরীক্ষা করুন' : 'Verify credentials')}</span>
              </div>
              <p>{lawyer.headline}</p>
              <small>{lawyer.expertise.join(' · ')} · {lawyer.district}</small>
              <p>{lawyer.match_reason}</p>
            </article>
          ))}
          {result.notice && <div className="ai-chat-legal-note">{result.notice}</div>}
        </div>
      )}
    </section>
  );
}
