import React, { useState, useEffect, useRef } from "react";
import "./website.css";

function SpotifyPlayer({ isOpen, setIsOpen }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [currentTrack, setCurrentTrack] = useState(null);
  const [currentYoutubeId, setCurrentYoutubeId] = useState(null);
  const [fetchingFull, setFetchingFull] = useState(false);
  
  const ytPlayerRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
      if (!window.YT) {
          const script = document.createElement("script");
          script.src = "https://www.youtube.com/iframe_api";
          script.async = true;
          document.body.appendChild(script);
      }
  }, []);

  useEffect(() => {
    if (query.trim().length === 0) {
      setResults([]);
      return;
    }
    const delayFn = setTimeout(() => {
      setSearching(true);
      fetch(`http://127.0.0.1:5000/search/music?q=${encodeURIComponent(query)}`)
        .then(r => r.json())
        .then(d => { setResults(d.tracks || []); })
        .catch(console.error)
        .finally(() => setSearching(false));
    }, 500);
    return () => clearTimeout(delayFn);
  }, [query]);

  useEffect(() => {
      if (currentYoutubeId) {
          const initPlayer = () => {
              if (ytPlayerRef.current && typeof ytPlayerRef.current.loadVideoById === "function") {
                  try { ytPlayerRef.current.loadVideoById(currentYoutubeId); } catch(e){}
              } else {
                  ytPlayerRef.current = new window.YT.Player('yt-hidden-player', {
                      height: '1',
                      width: '1',
                      videoId: currentYoutubeId,
                      playerVars: { autoplay: 1, controls: 0, playsinline: 1, origin: window.location.origin },
                      events: {
                          onReady: (event) => {
                              try { event.target.playVideo(); } catch(e){}
                          },
                          onStateChange: (event) => {
                              if (event.data === window.YT.PlayerState.PLAYING) {
                                  setIsPlaying(true);
                              } else {
                                  setIsPlaying(false);
                              }
                          },
                          onError: (e) => {
                             console.error("YT Error", e);
                          }
                      }
                  });
              }
          };

          if (window.YT && window.YT.Player) {
              initPlayer();
          } else {
              window.onYouTubeIframeAPIReady = initPlayer;
          }
      }
  }, [currentYoutubeId]);

  const selectTrack = (track) => {
     setCurrentTrack(track);
     setQuery("");
     setResults([]);
     setCurrentYoutubeId(null);
     setIsPlaying(false);
     setFetchingFull(true);

     fetch(`http://127.0.0.1:5000/search/youtube?q=${encodeURIComponent(track.name + ' full song audio')}`)
       .then(res => res.json())
       .then(data => {
           if(data.videoId) {
               setCurrentYoutubeId(data.videoId);
           }
       })
       .catch(console.error)
       .finally(() => setFetchingFull(false));
  };

  const togglePlay = () => {
      if (!ytPlayerRef.current || typeof ytPlayerRef.current.playVideo !== "function") return;
      if (isPlaying) {
          try { ytPlayerRef.current.pauseVideo(); } catch(e){}
      } else {
          try { ytPlayerRef.current.playVideo(); } catch(e){}
      }
  };

  return (
    <>
       <style>
          {`
            @keyframes spinCD {
               from { transform: rotate(0deg); }
               to { transform: rotate(360deg); }
            }
          `}
       </style>
       {/* Floating Toggle Button - MOVED TO LEFT 20 TO AVOID THEME TOGGLE */}
       <button 
         onClick={() => setIsOpen(!isOpen)}
         style={{
            position: "fixed", bottom: 20, left: 20, width: 60, height: 60, borderRadius: 30,
            background: "#1db954", color: "#fff", border: "none", fontSize: 24, cursor: "pointer",
            boxShadow: "0 10px 20px rgba(0,0,0,0.5)", zIndex: 9999, transition: "0.3s",
            transform: isOpen ? "rotate(45deg)" : "rotate(0deg)"
         }}
       >
          {isOpen ? "✕" : "🎵"}
       </button>

       {/* Player Panel - MOVED TO LEFT 20 */}
       {isOpen && (
          <div style={{
             position: "fixed", bottom: 90, left: 20, width: 320, background: "rgba(10,10,10,0.9)",
             border: "1px solid #1db954", borderRadius: 16, zIndex: 9998, padding: 15,
             boxShadow: "0 10px 30px rgba(0,0,0,0.8)", backdropFilter: "blur(10px)"
          }}>
             <h3 style={{ color: "#1db954", margin: "0 0 15px 0", fontSize: 16, display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 20 }}>🎵</span> Music Player
             </h3>

             {/* Search */}
             <div style={{ position: "relative", marginBottom: 15 }}>
                <input 
                  type="text" 
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Search for a song..."
                  style={{
                     width: "100%", padding: "10px 15px", background: "rgba(255,255,255,0.1)",
                     border: "1px solid rgba(255,255,255,0.2)", borderRadius: 8, color: "#fff",
                     outline: "none", boxSizing: "border-box"
                  }}
                />
                
                {/* Dropdown */}
                {query.length > 0 && (
                   <div style={{
                      position: "absolute", top: "100%", left: 0, right: 0, marginTop: 5,
                      background: "#121212", border: "1px solid #333", borderRadius: 8,
                      maxHeight: 200, overflowY: "auto", zIndex: 10
                   }}>
                      {searching ? (
                         <div style={{ padding: 10, color: "#888", textAlign: "center", fontSize: 12 }}>Searching...</div>
                      ) : results.length > 0 ? (
                         results.map(r => (
                            <div 
                              key={r.id} 
                              onClick={() => selectTrack(r)}
                              style={{ display: "flex", alignItems: "center", gap: 10, padding: 10, borderBottom: "1px solid #222", cursor: "pointer" }}
                            >
                               {r.image && <img src={r.image} alt="" style={{width: 30, height: 30, borderRadius: 4}} />}
                               <div style={{ color: "#fff", fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{r.name}</div>
                            </div>
                         ))
                      ) : (
                         <div style={{ padding: 10, color: "#888", textAlign: "center", fontSize: 12 }}>No songs found</div>
                      )}
                   </div>
                )}
             </div>

             {/* Player Section */}
             {currentTrack ? (
                <div style={{ background: "rgba(255,255,255,0.05)", borderRadius: 12, padding: 15, display: "flex", gap: 15, alignItems: "center" }}>
                   <div style={{ position: "relative", width: 60, height: 60 }}>
                      <img 
                         src={currentTrack.image} 
                         style={{ 
                            width: 60, height: 60, borderRadius: "50%", objectFit: "cover", 
                            animation: isPlaying ? "spinCD 3s linear infinite" : "none",
                            border: "2px solid #1db954", boxSizing: "border-box"
                         }} 
                      />
                      <div style={{
                          position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)",
                          width: 12, height: 12, borderRadius: "50%", background: "#1a1a1a", border: "1px solid #333"
                      }} />
                   </div>
                   <div style={{ flex: 1, overflow: "hidden" }}>
                      <div style={{ color: "#fff", fontWeight: "bold", fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{currentTrack.name.split(" - ")[0]}</div>
                      <div style={{ color: "#aaa", fontSize: 12, marginBottom: 10 }}>{currentTrack.name.split(" - ")[1]}</div>
                      
                      <div style={{ display: "flex", alignItems: "center" }}>
                          <button onClick={togglePlay} disabled={!currentYoutubeId} style={{ background: currentYoutubeId ? "#1db954" : "#555", border: "none", color: "#fff", width: 32, height: 32, borderRadius: 16, cursor: currentYoutubeId ? "pointer" : "default", display: "flex", alignItems: "center", justifyContent: "center" }}>
                             {fetchingFull ? "..." : isPlaying ? "⏸" : "▶"}
                          </button>
                          {fetchingFull && <span style={{fontSize: 10, color: "#888", marginLeft: 10}}>Finding full song...</span>}
                      </div>

                      {/* The Container for Official YouTube IFrame API */}
                      <div style={{ position: "absolute", left: "-9999px", opacity: 0, width: "10px", height: "10px", pointerEvents: "none" }}>
                         <div id="yt-hidden-player"></div>
                      </div>
                   </div>
                </div>
             ) : (
                <div style={{ height: 120, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(255,255,255,0.05)", borderRadius: 12, color: "#777", fontSize: 13, textAlign: "center", padding: 20 }}>
                   Search for a song above to start vibing while scrolling!
                </div>
             )}
          </div>
       )}
    </>
  );
}

export default SpotifyPlayer;
