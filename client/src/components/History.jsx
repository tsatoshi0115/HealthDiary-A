import React, { useState, useEffect } from 'react';
import { Calendar, Cloud, Thermometer, Tag as TagIcon, Check, X } from 'lucide-react';

function History({ user, apiUrl }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      const res = await fetch(`${apiUrl}/logs/${user.id}`);
      const data = await res.json();
      setLogs(data);
    } catch (err) {
      console.error('Failed to fetch logs');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (isoStr) => {
    const d = new Date(isoStr);
    return d.toLocaleDateString('ja-JP', { month: 'long', day: 'numeric', weekday: 'short', hour: '2-digit', minute: '2-digit' });
  };

  if (loading) return <div style={{ textAlign: 'center', padding: '2rem' }}>読み込み中...</div>;

  return (
    <div className="animate-fade-in">
      {logs.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem 2rem', color: 'var(--text-muted)' }}>
          <Calendar size={48} style={{ marginBottom: '1rem', opacity: 0.5 }} />
          <p>まだ記録がありません。</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {logs.map((log, idx) => (
            <div key={idx} className="glass-card" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem', alignItems: 'flex-start' }}>
                <div>
                  <h4 style={{ fontSize: '1rem', fontWeight: 600 }}>{formatDate(log.timestamp)}</h4>
                  {log.weather && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.25rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <Thermometer size={14} /> {log.weather.temp}°C
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <Cloud size={14} /> {log.weather.humidity}%
                      </span>
                      {log.weather.pressure && (
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          気圧: {log.weather.pressure}
                          {log.weather.trend === 'rising' && '↑'}
                          {log.weather.trend === 'falling' && '↓'}
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <div style={{ display: 'flex', gap: '0.25rem' }}>
                  {Object.entries(log.questions).map(([key, val]) => (
                    <div 
                      key={key} 
                      title={key}
                      style={{ 
                        width: '12px', 
                        height: '12px', 
                        borderRadius: '50%', 
                        background: val === true ? 'var(--accent)' : val === false ? 'var(--danger)' : '#cbd5e1'
                      }}
                    />
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1rem' }}>
                {log.tags && log.tags.map(tag => (
                  <span key={tag} style={{ 
                    fontSize: '0.75rem', 
                    padding: '0.2rem 0.6rem', 
                    background: 'rgba(99, 102, 241, 0.1)', 
                    color: 'var(--primary)',
                    borderRadius: '12px',
                    fontWeight: 500
                  }}>
                    #{tag}
                  </span>
                ))}
              </div>

              <div style={{ background: 'rgba(0,0,0,0.03)', borderRadius: '8px', padding: '0.75rem', marginBottom: log.memo || log.deepDive ? '1rem' : '0' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '0.5rem' }}>
                  {[
                    { key: 'overall_well', label: '体調' },
                    { key: 'specific_pain', label: '痛み' },
                    { key: 'slept_well', label: '睡眠' },
                    { key: 'appetite', label: '食欲' },
                    { key: 'took_meds', label: '服用' },
                  ].map(q => (
                    <div key={q.key} style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      {log.questions[q.key] ? <Check size={14} color="var(--accent)" /> : <X size={14} color="var(--danger)" />}
                      <span style={{ color: 'var(--text-muted)' }}>{q.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {log.deepDive && (
                <div style={{ padding: '1rem', borderLeft: '3px solid var(--primary)', background: 'rgba(99, 102, 241, 0.05)', marginBottom: '1rem', borderRadius: '0 var(--radius) var(--radius) 0' }}>
                  <p style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--primary)', marginBottom: '0.5rem' }}>AI詳細チェック</p>
                  <div style={{ display: 'grid', gap: '0.4rem' }}>
                    {log.deepDive.questions.map((q, qIdx) => (
                      <div key={qIdx} style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        {log.deepDive.answers[`q_${qIdx}`] ? <Check size={14} color="var(--primary)" /> : <X size={14} color="var(--text-muted)" />}
                        <span>{q}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {log.memo && (
                <div style={{ padding: '0.5rem 0' }}>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>メモ:</p>
                  <p style={{ fontSize: '0.9rem', whiteSpace: 'pre-wrap' }}>{log.memo}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default History;
