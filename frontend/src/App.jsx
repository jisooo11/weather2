import React, { useState, useEffect } from 'react';

const App = () => {
  const [cityInput, setCityInput] = useState(''); // 검색창 입력값
  const [weather, setWeather] = useState(null); // 날씨 정보 저장
  const [recommendation, setRecommendation] = useState(''); // AI 추천 저장
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // 1. ⚠️ 날씨 API 키 (서버 .env에 있더라도 프론트에서 직접 호출하려면 여기에 필요합니다)
  const WEATHER_API_KEY = 'YOUR_OPENWEATHER_API_KEY'; 
  const SERVER_URL = 'http://localhost:5000/'; // server.js 주소

  // 2. 앱 실행 시 GPS로 날씨 가져오기 (실패 시 서울)
  useEffect(() => {
    setLoading(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => fetchWeatherByCoords(pos.coords.latitude, pos.coords.longitude),
        () => fetchWeatherByCity('Seoul') // GPS 거부 시 기본 서울
      );
    } else {
      fetchWeatherByCity('Seoul');
    }
  }, []);

  // 3-A. 좌표로 날씨 가져오기
  const fetchWeatherByCoords = async (lat, lon) => {
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${WEATHER_API_KEY}&units=metric&lang=kr`;
    await handleWeatherData(url);
  };

  // 3-B. 도시 이름으로 날씨 가져오기 (한글 검색 지원)
  const fetchWeatherByCity = async (name) => {
    if (!name) return;
    setLoading(true);
    setError(null);
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(name)}&appid=${WEATHER_API_KEY}&units=metric&lang=kr`;
    await handleWeatherData(url);
  };

  // 4. 날씨 데이터를 처리하고 귀하의 server.js로 전달
  const handleWeatherData = async (url) => {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('도시를 찾을 수 없습니다.');
      const data = await response.json();

      // server.js의 req.body 구조와 정확히 일치하게 데이터 생성
      const weatherPayload = {
        locationName: data.name,
        weatherText: data.weather[0].description,
        temperature: Math.round(data.main.temp),
        windspeed: Math.round(data.wind.speed * 3.6) // m/s를 km/h로 변환
      };

      setWeather(weatherPayload);
      
      // 귀하의 서버(Gemini API 호출부)로 데이터 전송
      await getAIRecommendation(weatherPayload);

    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  // 5. server.js의 POST 엔드포인트 호출
  const getAIRecommendation = async (payload) => {
    try {
      const response = await fetch(SERVER_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      setRecommendation(result.recommendation || '추천을 가져오지 못했습니다.');
    } catch (err) {
      setRecommendation('서버 연결에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.wrapper}>
      <div style={styles.card}>
        <h2 style={styles.title}>🌦️ AI 웨더 코디</h2>
        
        {/* 검색창 */}
        <div style={styles.searchBar}>
          <input 
            style={styles.input}
            type="text" 
            placeholder="도시 이름 (예: 서울, 부산, 파리)"
            value={cityInput}
            onChange={(e) => setCityInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && fetchWeatherByCity(cityInput)}
          />
          <button style={styles.searchBtn} onClick={() => fetchWeatherByCity(cityInput)}>조회</button>
        </div>

        {loading ? (
          <p style={styles.infoText}>정보를 분석하고 있습니다...</p>
        ) : (
          <>
            {error && <p style={styles.error}>{error}</p>}
            {weather && (
              <div style={styles.resultArea}>
                <div style={styles.weatherInfo}>
                  <p style={styles.location}>📍 {weather.locationName}</p>
                  <h1 style={styles.temp}>{weather.temperature}°C</h1>
                  <p style={styles.desc}>{weather.weatherText}</p>
                </div>

                <div style={styles.aiBox}>
                  <h4 style={styles.aiTitle}>👗 AI 옷차림 추천</h4>
                  <p style={styles.aiText}>{recommendation}</p>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

// 스타일 (서버 연동 결과가 잘 보이도록 깔끔하게 구성)
const styles = {
  wrapper: { minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', backgroundColor: '#f8f9fa', padding: '20px', fontFamily: '-apple-system, sans-serif' },
  card: { width: '100%', maxWidth: '420px', backgroundColor: '#fff', borderRadius: '28px', padding: '30px', boxShadow: '0 12px 40px rgba(0,0,0,0.06)', textAlign: 'center' },
  title: { margin: '0 0 25px 0', fontSize: '24px', fontWeight: 'bold', color: '#333' },
  searchBar: { display: 'flex', gap: '8px', marginBottom: '30px' },
  input: { flex: 1, padding: '14px', borderRadius: '14px', border: '1px solid #eee', outline: 'none', fontSize: '15px' },
  searchBtn: { padding: '14px 20px', backgroundColor: '#007AFF', color: '#fff', border: 'none', borderRadius: '14px', cursor: 'pointer', fontWeight: 'bold' },
  infoText: { color: '#888', padding: '20px' },
  error: { color: '#ff4d4d', marginBottom: '20px' },
  location: { fontSize: '18px', color: '#666', marginBottom: '5px' },
  temp: { fontSize: '64px', fontWeight: '800', color: '#007AFF', margin: '5px 0' },
  desc: { fontSize: '17px', color: '#444', marginBottom: '30px' },
  aiBox: { backgroundColor: '#f2f8ff', padding: '20px', borderRadius: '20px', textAlign: 'left', borderLeft: '6px solid #007AFF' },
  aiTitle: { margin: '0 0 10px 0', fontSize: '16px', color: '#0056b3' },
  aiText: { fontSize: '14.5px', lineHeight: '1.7', color: '#333', margin: 0, wordBreak: 'keep-all' }
};

export default App;