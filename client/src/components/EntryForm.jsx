import React, { useState, useEffect } from 'react';
import { Cloud, Sun, MapPin, Tag as TagIcon, Plus, Send, Check } from 'lucide-react';

const PRESET_TAGS = ['頭', '首/肩', '腰', '膝', 'お腹', '手足', 'だるさ', '術後部位'];

function EntryForm({ user, apiUrl, onComplete }) {
  const [weather, setWeather] = useState(null);
  const [geoStatus, setGeoStatus] = useState('idle'); // idle, loading, success, error
  const [questions, setQuestions] = useState({
    overall_well: null,
    specific_pain: null,
    slept_well: null,
    appetite: null,
    took_meds: null
  });
  const [selectedTags, setSelectedTags] = useState([]);
  const [customTag, setCustomTag] = useState('');
  const [memo, setMemo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [aiData, setAiData] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [deepDiveAnswers, setDeepDiveAnswers] = useState({});

  useEffect(() => {
    fetchWeather();
  }, []);

  useEffect(() => {
    if (questions.overall_well === false && !aiData && !aiLoading) {
      handleDeepDive();
    }
  }, [questions.overall_well]);

  const handleDeepDive = async () => {
    setAiLoading(true);
    try {
      const res = await fetch(`${apiUrl}/ai/deep-dive`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, questions, tags: selectedTags })
      });
      const data = await res.json();
      // 固定質問5個 + AI質問3個 = 計8個に制限
      setAiData({
        ...data,
        questions: data.questions.slice(0, 3)
      });
    } catch (err) {
      console.error('AI Deep Dive failed');
    } finally {
      setAiLoading(false);
    }
  };

  const fetchWeather = () => {
    setGeoStatus('loading');
    if (!navigator.geolocation) {
      setGeoStatus('error');
      return;
    }

    navigator.geolocation.getCurrentPosition(async (pos) => {
      const { latitude, longitude } = pos.coords;
      try {
        const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,weather_code,pressure_msl&hourly=pressure_msl`);
        const data = await res.json();
        
        // 気圧傾向の計算 (現在 vs 6時間前)
        let trend = 'stable';
        if (data.hourly && data.hourly.pressure_msl) {
          const currentP = data.current.pressure_msl;
          const pastP = data.hourly.pressure_msl[data.hourly.pressure_msl.length - 7]; // 6h ago
          const diff = currentP - pastP;
          if (diff > 0.5) trend = 'rising';
          else if (diff < -0.5) trend = 'falling';
        }

        setWeather({
          ...data.current,
          trend
        });
        setGeoStatus('success');
      } catch (err) {
        setGeoStatus('error');
      }
    }, () => setGeoStatus('error'));
  };

  const toggleQuestion = (key, val) => {
    setQuestions(prev => ({ ...prev, [key]: val }));
  };

  const toggleTag = (tag) => {
    setSelectedTags(prev => 
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const handleAddCustomTag = (e) => {
    e.preventDefault();
    if (customTag && !selectedTags.includes(customTag)) {
      setSelectedTags([...selectedTags, customTag]);
      setCustomTag('');
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    const entry = {
      questions,
      tags: [...selectedTags, ...(aiData ? Object.keys(deepDiveAnswers).filter(k => k.startsWith('tag_') && deepDiveAnswers[k]) : [])],
      memo,
      deepDive: aiData ? {
        questions: aiData.questions,
        answers: deepDiveAnswers
      } : null,
      weather: weather ? {
        temp: weather.temperature_2m,
        humidity: weather.relative_humidity_2m,
        code: weather.weather_code,
        pressure: weather.pressure_msl,
        trend: weather.trend
      } : null,
      date: new Date().toISOString()
    };

    try {
      await fetch(`${apiUrl}/logs`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, entry })
      });
      onComplete();
    } catch (err) {
      alert('記録に失敗しました');
    } finally {
      setSubmitting(false);
    }
  };

  const isFormComplete = Object.values(questions).every(v => v !== null);

  return (
    <div className="glass-card animate-fade-in">
      <section style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
          <MapPin size={18} />
          <span style={{ fontSize: '0.875rem' }}>現在地の天気</span>
        </div>
        
        {geoStatus === 'loading' && <p style={{ fontSize: '0.875rem' }}>取得中...</p>}
        {geoStatus === 'success' && weather && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', background: 'rgba(255,255,255,0.4)', padding: '1rem', borderRadius: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sun size={24} color="var(--warning)" />
              <span style={{ fontSize: '1.5rem', fontWeight: 600 }}>{weather.temperature_2m}°C</span>
            </div>
            <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
              湿度: {weather.relative_humidity_2m}%
            </div>
            <div style={{ fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
              気圧: {weather.pressure_msl}hPa
              {weather.trend === 'rising' && <span style={{ color: 'var(--accent)', fontWeight: 800 }}>↑</span>}
              {weather.trend === 'falling' && <span style={{ color: 'var(--danger)', fontWeight: 800 }}>↓</span>}
              {weather.trend === 'stable' && <span style={{ color: 'var(--text-muted)' }}>→</span>}
            </div>
          </div>
        )}
        {geoStatus === 'error' && (
          <p style={{ fontSize: '0.875rem', color: 'var(--danger)' }}>天気の取得に失敗しました。直接入力も可能です。</p>
        )}
      </section>

      <section style={{ marginBottom: '2rem' }}>
        <h3 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>体調チェック</h3>
        <div className="question-group">
          {[
            { key: 'overall_well', label: '全体的に体調は良いですか？' },
            { key: 'specific_pain', label: '局所的な痛み（患部）がありますか？' },
            { key: 'slept_well', label: '昨夜はよく眠れましたか？' },
            { key: 'appetite', label: '食欲はありますか？' },
            { key: 'took_meds', label: '処方された薬を飲みましたか？' },
          ].map(q => (
            <div key={q.key} className="question-item">
              <span style={{ fontSize: '1rem' }}>{q.label}</span>
              <div className="yes-no-toggle">
                <button 
                  className={`toggle-btn ${questions[q.key] === true ? 'active yes' : ''}`}
                  onClick={() => toggleQuestion(q.key, true)}
                >
                  はい
                </button>
                <button 
                  className={`toggle-btn ${questions[q.key] === false ? 'active no' : ''}`}
                  onClick={() => toggleQuestion(q.key, false)}
                >
                  いいえ
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          <TagIcon size={18} />
          <h3 style={{ fontSize: '1.1rem' }}>症状・部位タグ</h3>
        </div>
        <div className="tags-container">
          {PRESET_TAGS.map(tag => (
            <span 
              key={tag} 
              className={`tag ${selectedTags.includes(tag) ? 'selected' : ''}`}
              onClick={() => toggleTag(tag)}
            >
              {tag}
            </span>
          ))}
          {selectedTags.filter(t => !PRESET_TAGS.includes(t)).map(tag => (
            <span 
              key={tag} 
              className="tag selected"
              onClick={() => toggleTag(tag)}
            >
              {tag}
            </span>
          ))}
        </div>
        <form onSubmit={handleAddCustomTag} style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
          <input 
            type="text" 
            className="input-field" 
            placeholder="カスタムタグを追加..." 
            value={customTag}
            onChange={(e) => setCustomTag(e.target.value)}
            style={{ fontSize: '0.875rem' }}
          />
          <button type="submit" className="btn btn-secondary btn-icon" title="追加">
            <Plus size={18} />
          </button>
        </form>
      </section>

      {aiLoading && (
        <div className="glass-card" style={{ marginBottom: '2rem', textAlign: 'center', borderColor: 'var(--primary)' }}>
          <p style={{ color: 'var(--primary)', fontWeight: 500 }}>AIが状況を詳しく確認しています...</p>
        </div>
      )}

      {aiData && (
        <section className="animate-fade-in" style={{ marginBottom: '2rem', padding: '1.5rem', border: '2px solid var(--primary)', borderRadius: 'var(--radius)', background: 'rgba(99, 102, 241, 0.05)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', color: 'var(--primary)' }}>
            <div style={{ background: 'var(--primary)', color: 'white', padding: '4px 8px', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 800 }}>AI</div>
            <h3 style={{ fontSize: '1.1rem' }}>詳細確認</h3>
          </div>
          
          <div className="question-group">
            {aiData.questions?.map((q, idx) => (
              <div key={idx} className="question-item" style={{ background: 'white' }}>
                <span style={{ fontSize: '0.9rem' }}>{q}</span>
                <div className="yes-no-toggle">
                  <button 
                    className={`toggle-btn ${deepDiveAnswers[`q_${idx}`] === true ? 'active yes' : ''}`}
                    onClick={() => setDeepDiveAnswers(prev => ({ ...prev, [`q_${idx}`]: true }))}
                  >
                    はい
                  </button>
                  <button 
                    className={`toggle-btn ${deepDiveAnswers[`q_${idx}`] === false ? 'active no' : ''}`}
                    onClick={() => setDeepDiveAnswers(prev => ({ ...prev, [`q_${idx}`]: false }))}
                  >
                    いいえ
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="tags-container">
            {aiData.tags?.map(tag => (
              <span 
                key={tag} 
                className={`tag ${deepDiveAnswers[`tag_${tag}`] ? 'selected' : ''}`}
                onClick={() => setDeepDiveAnswers(prev => ({ ...prev, [`tag_${tag}`]: !prev[`tag_${tag}`] }))}
                style={{ background: deepDiveAnswers[`tag_${tag}`] ? 'var(--primary)' : 'white', borderColor: 'var(--primary)' }}
              >
                {tag}
              </span>
            ))}
          </div>
        </section>
      )}

      <section style={{ marginBottom: '2rem' }}>
        <h3 style={{ marginBottom: '1rem', fontSize: '1.1rem' }}>メモ</h3>
        <textarea 
          className="input-field" 
          rows="3" 
          placeholder="気付きや出来事があれば記入してください..." 
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          style={{ resize: 'none' }}
        ></textarea>
      </section>

      <button 
        className="btn btn-primary" 
        style={{ width: '100%', padding: '1rem' }}
        disabled={!isFormComplete || submitting}
        onClick={handleSubmit}
      >
        {submitting ? '送信中...' : <Send size={20} />}
        記録を保存する
      </button>
    </div>
  );
}

export default EntryForm;
