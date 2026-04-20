import React, { useState } from "react";
import "./website.css";

function CustomMatch() {
  const [matchState, setMatchState] = useState("setup"); 
  
  const [setup, setSetup] = useState({
    format: "T20", overs: 20, team1: "", team2: "",
  });

  const emptyScorecard = { batting: {}, bowling: {} };

  const [score, setScore] = useState({
    runs: 0, wickets: 0, balls: 0, currentOver: [], battingTeam: 1, target: null,
    striker: "", nonStriker: "", bowler: "",
    scorecard: { batting: {}, bowling: {} }
  });

  const [history, setHistory] = useState([]);
  const [innings1Score, setInnings1Score] = useState(null);
  
  const [wicketDetails, setWicketDetails] = useState({ type: "Bowled", outBatsman: "striker", newBatsman: "", fielder: "" });
  const [nextBowler, setNextBowler] = useState("");
  const [viewScorecard, setViewScorecard] = useState(false);

  const initBatter = (sc, name) => {
      if(!sc.batting[name]) sc.batting[name] = { runs: 0, balls: 0, fours: 0, sixes: 0, howOut: "not out" };
  };
  const initBowler = (sc, name) => {
      if(!sc.bowling[name]) sc.bowling[name] = { balls: 0, runs: 0, wickets: 0, maidens: 0 };
  };

  const handleSetupComplete = () => {
    if (!setup.team1 || !setup.team2) { alert("Please enter team names."); return; }
    setMatchState("toss");
  };

  const selectBattingTeam = (teamId) => {
    setScore({ ...score, battingTeam: teamId });
    setMatchState("crease_setup");
  };

  const handleCreaseSetup = () => {
    if (!score.striker || !score.nonStriker || !score.bowler) { alert("Please enter both batters and the bowler."); return; }
    let newS = { ...score };
    initBatter(newS.scorecard, newS.striker);
    initBatter(newS.scorecard, newS.nonStriker);
    initBowler(newS.scorecard, newS.bowler);
    setScore(newS);
    setMatchState("playing");
  };

  const pushHistory = () => { setHistory([...history, JSON.parse(JSON.stringify(score))]); };

  const undo = () => {
    if (history.length === 0) return;
    setScore(history[history.length - 1]);
    setHistory(history.slice(0, -1));
  };

  const getOversStr = (balls) => `${Math.floor(balls / 6)}.${balls % 6}`;

  const endInnings = () => {
    if (score.battingTeam === 1 || (score.battingTeam === 2 && !innings1Score)) {
      setInnings1Score({ ...score });
      setScore({
        runs: 0, wickets: 0, balls: 0, currentOver: [],
        battingTeam: score.battingTeam === 1 ? 2 : 1,
        target: score.runs + 1, striker: "", nonStriker: "", bowler: "",
        scorecard: { batting: {}, bowling: {} }
      });
      setHistory([]); setMatchState("crease_setup"); setViewScorecard(false);
    } else {
      setMatchState("finished"); setViewScorecard(false);
    }
  };

  const checkInningsEnd = (newScore) => {
    if (newScore.wickets >= 10 || (setup.overs && newScore.balls >= setup.overs * 6)) {
       setTimeout(() => endInnings(), 100);
    }
    if (newScore.target && newScore.runs >= newScore.target) {
       setTimeout(() => setMatchState("finished"), 100);
    }
  };

  const addBall = (evt) => {
    pushHistory();
    let newS = JSON.parse(JSON.stringify(score));
    
    let batterStats = newS.scorecard.batting[newS.striker];
    let bowlerStats = newS.scorecard.bowling[newS.bowler];

    if (evt === "Wd" || evt === "Nb") {
      newS.runs += 1;
      newS.currentOver.push(evt);
      bowlerStats.runs += 1;
      if (evt === "Nb") { batterStats.balls += 1; }
    } else {
       const runs = parseInt(evt, 10);
       newS.runs += runs;
       newS.balls += 1;
       newS.currentOver.push(evt.toString());
       
       batterStats.runs += runs;
       batterStats.balls += 1;
       if (runs === 4) batterStats.fours += 1;
       if (runs === 6) batterStats.sixes += 1;

       bowlerStats.runs += runs;
       bowlerStats.balls += 1;

       if (runs % 2 !== 0) {
         const temp = newS.striker; newS.striker = newS.nonStriker; newS.nonStriker = temp;
       }
    }
    setScore(newS);
    checkOverCompletion(newS);
  };

  const startWicket = () => {
    pushHistory();
    setWicketDetails({ type: "Bowled", outBatsman: "striker", newBatsman: "", fielder: "" });
    setMatchState("wicket_modal");
  };

  const confirmWicket = () => {
    if(!wicketDetails.newBatsman && score.wickets < 9) { alert("Enter new batsman's name."); return; }
    if((wicketDetails.type==="Caught" || wicketDetails.type==="Stumped" || wicketDetails.type==="Run Out") && !wicketDetails.fielder) {
        alert("Please enter the fielder/keeper's name."); return; 
    }

    let newS = JSON.parse(JSON.stringify(score));
    newS.wickets += 1;
    
    const outName = wicketDetails.outBatsman === "striker" ? newS.striker : newS.nonStriker;
    let howOutStr = "";
    
    if (wicketDetails.type === "Bowled") howOutStr = `b ${newS.bowler}`;
    else if (wicketDetails.type === "Caught") howOutStr = `c ${wicketDetails.fielder} b ${newS.bowler}`;
    else if (wicketDetails.type === "Caught & Bowled") howOutStr = `c & b ${newS.bowler}`;
    else if (wicketDetails.type === "LBW") howOutStr = `lbw b ${newS.bowler}`;
    else if (wicketDetails.type === "Stumped") howOutStr = `st ${wicketDetails.fielder} b ${newS.bowler}`;
    else if (wicketDetails.type === "Hit Wicket") howOutStr = `hit wicket b ${newS.bowler}`;
    else if (wicketDetails.type === "Run Out") howOutStr = `run out (${wicketDetails.fielder})`;

    newS.scorecard.batting[outName].howOut = howOutStr;
    
    if (wicketDetails.type !== "Run Out") {
      newS.scorecard.bowling[newS.bowler].wickets += 1;
    }

    // Run out might not have been on a bowler's valid delivery technically, but usually is. 
    // To keep it simple, we treat wickets as consuming a ball unless we specify "Run out off Wide". 
    // For simplicity, we add a ball for standard wickets.
    if(newS.currentOver[newS.currentOver.length-1] !== "Wd" && newS.currentOver[newS.currentOver.length-1] !== "Nb") {
        newS.balls += 1;
        newS.scorecard.batting[wicketDetails.outBatsman==="striker" ? newS.striker : newS.nonStriker].balls += 1;
        newS.scorecard.bowling[newS.bowler].balls += 1;
    }
    
    newS.currentOver.push("W");

    if (newS.wickets < 10) {
      if (wicketDetails.outBatsman === "striker") newS.striker = wicketDetails.newBatsman;
      else newS.nonStriker = wicketDetails.newBatsman;
      initBatter(newS.scorecard, wicketDetails.newBatsman);
    }

    setScore(newS);
    setMatchState("playing");
    checkOverCompletion(newS);
  };

  const checkOverCompletion = (s) => {
    const legalBalls = s.currentOver.filter(x => x !== "Wd" && x !== "Nb").length;
    if (legalBalls === 6) {
      // Check maiden
      const runsOffBat = s.currentOver.filter(x => !isNaN(parseInt(x)));
      const hasRuns = runsOffBat.some(x => parseInt(x) > 0) || s.currentOver.includes("Wd") || s.currentOver.includes("Nb");
      if (!hasRuns) s.scorecard.bowling[s.bowler].maidens += 1;

      setTimeout(() => { setMatchState("new_bowler"); }, 500);
    } else {
      checkInningsEnd(s);
    }
  };

  const confirmNewBowler = () => {
    if(!nextBowler) { alert("Please enter bowler name."); return; }
    let newS = JSON.parse(JSON.stringify(score));
    newS.currentOver = [];
    newS.bowler = nextBowler;
    initBowler(newS.scorecard, nextBowler);

    const temp = newS.striker; newS.striker = newS.nonStriker; newS.nonStriker = temp;
    setScore(newS); setNextBowler(""); setMatchState("playing");
    checkInningsEnd(newS);
  };

  const currentBattingName = score.battingTeam === 1 ? setup.team1 : setup.team2;
  const currentBowlingName = score.battingTeam === 1 ? setup.team2 : setup.team1;

  const renderScorecard = (scObj, teamName, inningsTotal, isCurrent) => {
    if (!scObj) return null;
    return (
      <div style={{ background: "rgba(0,0,0,0.5)", padding: 20, borderRadius: 12, marginBottom: 20 }}>
          <h3 style={{ color: "#b026ff", margin: "0 0 15px 0", borderBottom: "1px solid rgba(255,255,255,0.1)", paddingBottom: 10 }}>{teamName} Innings {isCurrent && "(Ongoing)"}</h3>
          
          <table style={{ width: "100%", color: "#ccc", fontSize: 14, textAlign: "left", borderCollapse: "collapse", marginBottom: 20 }}>
             <thead>
                <tr style={{ color: "#888", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                   <th style={{ padding: "8px 0" }}>Batsman</th>
                   <th></th>
                   <th style={{ textAlign: "right" }}>R</th><th style={{ textAlign: "right" }}>B</th><th style={{ textAlign: "right" }}>4s</th><th style={{ textAlign: "right" }}>6s</th><th style={{ textAlign: "right" }}>SR</th>
                </tr>
             </thead>
             <tbody>
               {Object.keys(scObj.batting).map(b => {
                 const stat = scObj.batting[b];
                 const sr = stat.balls > 0 ? ((stat.runs / stat.balls) * 100).toFixed(1) : "0.0";
                 return (
                   <tr key={b} style={{ borderBottom: "1px solid rgba(255,255,255,0.02)" }}>
                      <td style={{ padding: "8px 0", color: "#fff", fontWeight: "bold" }}>{b} {stat.howOut==="not out"?"*":""}</td>
                      <td style={{ color: "#aaa", fontSize: 12 }}>{stat.howOut}</td>
                      <td style={{ textAlign: "right", color: "#fff" }}>{stat.runs}</td>
                      <td style={{ textAlign: "right" }}>{stat.balls}</td>
                      <td style={{ textAlign: "right" }}>{stat.fours}</td><td style={{ textAlign: "right" }}>{stat.sixes}</td>
                      <td style={{ textAlign: "right" }}>{sr}</td>
                   </tr>
                 )
               })}
             </tbody>
          </table>

          <div style={{ display: "flex", justifyContent: "space-between", color: "#fff", fontWeight: "bold", padding: "10px 0", borderTop: "1px solid rgba(255,255,255,0.1)", borderBottom: "1px solid rgba(255,255,255,0.1)", marginBottom: 20 }}>
              <span>Total</span>
              <span>{inningsTotal.runs}/{inningsTotal.wickets} ({getOversStr(inningsTotal.balls)})</span>
          </div>

          <table style={{ width: "100%", color: "#ccc", fontSize: 14, textAlign: "left", borderCollapse: "collapse" }}>
             <thead>
                <tr style={{ color: "#888", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                   <th style={{ padding: "8px 0" }}>Bowler</th>
                   <th style={{ textAlign: "right" }}>O</th><th style={{ textAlign: "right" }}>M</th><th style={{ textAlign: "right" }}>R</th><th style={{ textAlign: "right" }}>W</th><th style={{ textAlign: "right" }}>ECON</th>
                </tr>
             </thead>
             <tbody>
               {Object.keys(scObj.bowling).map(b => {
                 const stat = scObj.bowling[b];
                 const overs = Number(stat.balls / 6).toFixed(1);
                 const econ = stat.balls > 0 ? ((stat.runs / stat.balls) * 6).toFixed(1) : "0.0";
                 return (
                   <tr key={b} style={{ borderBottom: "1px solid rgba(255,255,255,0.02)" }}>
                      <td style={{ padding: "8px 0", color: "#fff", fontWeight: "bold" }}>{b}</td>
                      <td style={{ textAlign: "right" }}>{getOversStr(stat.balls)}</td>
                      <td style={{ textAlign: "right" }}>{stat.maidens}</td>
                      <td style={{ textAlign: "right", color: "#fff" }}>{stat.runs}</td>
                      <td style={{ textAlign: "right", color: "#e74c3c", fontWeight: "bold" }}>{stat.wickets}</td>
                      <td style={{ textAlign: "right" }}>{econ}</td>
                   </tr>
                 )
               })}
             </tbody>
          </table>
      </div>
    );
  };

  const calculatePOTM = () => {
    let players = {};
    const addPoints = (name, pts) => {
       if(!players[name]) players[name] = 0;
       players[name] += pts;
    };

    const processScorecard = (sc) => {
       if(!sc) return;
       Object.keys(sc.batting).forEach(b => addPoints(b, sc.batting[b].runs));
       Object.keys(sc.bowling).forEach(b => {
           addPoints(b, sc.bowling[b].wickets * 25);
           addPoints(b, sc.bowling[b].maidens * 6);
       });
    };

    processScorecard(innings1Score?.scorecard);
    processScorecard(score?.scorecard);

    let bestPlayer = "None";
    let maxPoints = -1;
    Object.keys(players).forEach(p => {
       if (players[p] > maxPoints && players[p] > 0) {
           maxPoints = players[p];
           bestPlayer = p;
       }
    });

    return { name: bestPlayer, points: maxPoints };
  };

  return (
    <div className="lm-wrapper" style={{ display:"flex", justifyContent:"center", padding: "40px" }}>
      <div className="animated-bg" />
      <div className="lm-container" style={{ maxWidth: viewScorecard ? 1000 : 800, width: "100%", padding: 30, background: "rgba(13,8,20,0.8)", borderRadius: 16, border:"1px solid rgba(255,255,255,0.1)", backdropFilter: "blur(10px)" }}>
        
        {matchState === "setup" && (
          <div>
            <h2 style={{ color: "#b026ff", textTransform: "uppercase", marginBottom: 20 }}>⚙️ Setup Match</h2>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 30 }}>
               <div>
                  <label style={labelStyle}>Team 1 Name</label>
                  <input type="text" value={setup.team1} onChange={e => setSetup({...setup, team1: e.target.value})} style={inputStyle} placeholder="e.g. India" />
               </div>
               <div>
                  <label style={labelStyle}>Team 2 Name</label>
                  <input type="text" value={setup.team2} onChange={e => setSetup({...setup, team2: e.target.value})} style={inputStyle} placeholder="e.g. Australia" />
               </div>
               <div>
                  <label style={labelStyle}>Format</label>
                  <select value={setup.format} onChange={e => setSetup({...setup, format: e.target.value})} style={inputStyle}>
                    <option value="T20">T20</option><option value="ODI">ODI</option><option value="Test">Test</option>
                  </select>
               </div>
               <div>
                  <label style={labelStyle}>Total Overs</label>
                  <input type="number" value={setup.overs} onChange={e => setSetup({...setup, overs: parseInt(e.target.value,10)})} style={inputStyle} />
               </div>
            </div>
            <button onClick={handleSetupComplete} style={primaryBtn}>Proceed to Toss →</button>
          </div>
        )}

        {matchState === "toss" && (
          <div style={{ textAlign: "center", padding: "40px 20px" }}>
             <h2 style={{ color: "#fff", marginBottom: 30 }}>Who is batting first?</h2>
             <div style={{ display: "flex", gap: 20, justifyContent: "center" }}>
               <button onClick={() => selectBattingTeam(1)} style={teamBtn}>{setup.team1}</button>
               <button onClick={() => selectBattingTeam(2)} style={teamBtn}>{setup.team2}</button>
             </div>
          </div>
        )}

        {matchState === "crease_setup" && (
          <div>
            <h2 style={{ color: "#b026ff", marginBottom: 20 }}>Select Opening Players</h2>
            <div style={{ marginBottom: 15 }}>
               <label style={labelStyle}>Striker ({currentBattingName})</label>
               <input type="text" value={score.striker} onChange={e => setScore({...score, striker: e.target.value})} style={inputStyle} />
            </div>
            <div style={{ marginBottom: 15 }}>
               <label style={labelStyle}>Non-Striker ({currentBattingName})</label>
               <input type="text" value={score.nonStriker} onChange={e => setScore({...score, nonStriker: e.target.value})} style={inputStyle} />
            </div>
            <div style={{ marginBottom: 30 }}>
               <label style={labelStyle}>Opening Bowler ({currentBowlingName})</label>
               <input type="text" value={score.bowler} onChange={e => setScore({...score, bowler: e.target.value})} style={inputStyle} />
            </div>
            <button onClick={handleCreaseSetup} style={primaryBtn}>Play Ball!</button>
          </div>
        )}

        {matchState === "new_bowler" && (
          <div style={{ textAlign: "center", padding: "20px 0" }}>
            <h2 style={{ color: "#b026ff", marginBottom: 20 }}>Over Complete</h2>
            <div>
               <label style={labelStyle}>Who is bowling next?</label>
               <input type="text" value={nextBowler} onChange={e => setNextBowler(e.target.value)} style={inputStyle} placeholder="Bowler name..." />
            </div>
            <button onClick={confirmNewBowler} style={{...primaryBtn, marginTop: 20}}>Continue Match</button>
          </div>
        )}

        {matchState === "wicket_modal" && (
          <div>
            <h2 style={{ color: "#e74c3c", marginBottom: 20 }}>Wicket! HOWZAT?!</h2>
            <div style={{ marginBottom: 15 }}>
               <label style={labelStyle}>How was the batsman dismissed?</label>
               <select value={wicketDetails.type} onChange={e => setWicketDetails({...wicketDetails, type: e.target.value, fielder: ""})} style={inputStyle}>
                 <option>Bowled</option><option>Caught</option><option>Caught & Bowled</option>
                 <option>LBW</option><option>Run Out</option><option>Stumped</option><option>Hit Wicket</option>
               </select>
            </div>
            
            {(wicketDetails.type === "Caught" || wicketDetails.type === "Stumped" || wicketDetails.type === "Run Out") && (
               <div style={{ marginBottom: 15 }}>
                  <label style={{...labelStyle, color: "#ffc107"}}>
                      {wicketDetails.type === "Caught" ? "Who caught the ball?" : wicketDetails.type === "Stumped" ? "Wicketkeeper Name" : "Who did the run out?"}
                  </label>
                  <input type="text" value={wicketDetails.fielder} onChange={e => setWicketDetails({...wicketDetails, fielder: e.target.value})} style={inputStyle} placeholder="Fielder's name" />
               </div>
            )}

            <div style={{ marginBottom: 15 }}>
               <label style={labelStyle}>Who got out?</label>
               <select value={wicketDetails.outBatsman} onChange={e => setWicketDetails({...wicketDetails, outBatsman: e.target.value})} style={inputStyle}>
                 <option value="striker">{score.striker} (Striker)</option>
                 <option value="nonStriker">{score.nonStriker} (Non-Striker)</option>
               </select>
            </div>
            {score.wickets < 9 && (
               <div style={{ marginBottom: 30 }}>
                  <label style={{...labelStyle, color: "#2ecc71"}}>Next Batsman Name</label>
                  <input type="text" value={wicketDetails.newBatsman} onChange={e => setWicketDetails({...wicketDetails, newBatsman: e.target.value})} style={inputStyle} />
               </div>
            )}
            <div style={{display: "flex", gap: 10}}>
               <button onClick={() => { setMatchState("playing"); setHistory(history.slice(0, -1)); }} style={secondaryBtn}>Cancel</button>
               <button onClick={confirmWicket} style={{...primaryBtn, background: "#e74c3c", flex: 1}}>Confirm Wicket</button>
            </div>
          </div>
        )}

        {(matchState === "playing" || matchState === "finished") && viewScorecard && (
           <div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
                 <h2 style={{ color: "#fff", margin: 0 }}>📋 Full Scorecard</h2>
                 <button className="md-back-btn" onClick={() => setViewScorecard(false)}>Close Scorecard</button>
              </div>
              {innings1Score && renderScorecard(innings1Score.scorecard, score.battingTeam === 1 ? setup.team2 : setup.team1, innings1Score, false)}
              {renderScorecard(score.scorecard, currentBattingName, score, true)}
           </div>
        )}

        {matchState === "playing" && !viewScorecard && (
          <div>
             <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid rgba(255,255,255,0.1)", paddingBottom: 15, marginBottom: 20 }}>
                 <div>
                     <div style={{ color: "#aaa", fontSize: 12, textTransform: "uppercase", letterSpacing: 2 }}>{setup.format} • Custom Match</div>
                     <div style={{ color: "#fff", fontSize: 20, fontWeight: "bold" }}>{setup.team1} vs {setup.team2}</div>
                 </div>
                 <div style={{ display: "flex", gap: 10 }}>
                    <button onClick={() => setViewScorecard(true)} style={{ background: "rgba(176,38,255,0.2)", border: "1px solid #b026ff", color: "#fff", cursor: "pointer", padding: "8px 15px", borderRadius: 15 }}>📋 Scorecard</button>
                    <button onClick={undo} disabled={history.length===0} style={{ background: history.length > 0 ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.05)", border: "none", color: history.length > 0 ? "#fff" : "#555", cursor: "pointer", padding: "8px 15px", borderRadius: 15 }}>⟲ Undo</button>
                    <button onClick={() => { setMatchState("setup"); setHistory([]); }} style={{ background: "rgba(255,255,255,0.1)", border: "none", color: "#fff", cursor: "pointer", padding: "8px 15px", borderRadius: 15 }}>Abort</button>
                 </div>
             </div>

             <div style={{ textAlign: "center", marginBottom: 20, background: "rgba(0,0,0,0.3)", padding: 25, borderRadius: 16 }}>
                 <div style={{ color: "#b026ff", fontSize: 16, fontWeight: "bold", marginBottom: 5 }}>{currentBattingName} Batting</div>
                 <div style={{ fontSize: 65, fontWeight: 900, color: "#fff", lineHeight: 1 }}>{score.runs}<span style={{fontSize: 24, color:"#ccc"}}> / {score.wickets}</span></div>
                 <div style={{ color: "#aaa", fontSize: 18, marginTop: 10 }}>Overs: <strong style={{color:"#fff"}}>{getOversStr(score.balls)}</strong> / {setup.overs}</div>
                 
                 {score.target && (
                     <div style={{ marginTop: 15, color: "#ffc107", fontSize: 15, fontWeight: "bold" }}>
                        Target: {score.target} • Need {score.target - score.runs} runs in {(setup.overs * 6) - score.balls} balls
                     </div>
                 )}
             </div>

             {/* CREASE / PLAYERS */}
             <div style={{ display: "flex", gap: 20, marginBottom: 20 }}>
                 <div style={{ flex: 1, background: "rgba(255,255,255,0.05)", padding: 15, borderRadius: 12 }}>
                     <div style={{ fontSize: 12, color: "#aaa", textTransform: "uppercase" }}>Batters</div>
                     <div style={{ fontWeight: "bold", color: "#fff", fontSize: 16, marginTop: 5 }}>{score.striker} * <span style={{fontSize:12,color:"#888",fontWeight:"normal"}}>({score.scorecard.batting[score.striker]?.runs || 0})</span></div>
                     <div style={{ color: "#ccc", fontSize: 14 }}>{score.nonStriker} <span style={{fontSize:12,color:"#888",fontWeight:"normal"}}>({score.scorecard.batting[score.nonStriker]?.runs || 0})</span></div>
                 </div>
                 <div style={{ flex: 1, background: "rgba(255,255,255,0.05)", padding: 15, borderRadius: 12, textAlign: "right" }}>
                     <div style={{ fontSize: 12, color: "#aaa", textTransform: "uppercase" }}>Bowler</div>
                     <div style={{ fontWeight: "bold", color: "#fff", fontSize: 16, marginTop: 5 }}>{score.bowler}</div>
                     <div style={{ color: "#ccc", fontSize: 12 }}>
                         {score.scorecard.bowling[score.bowler]?.wickets || 0}-{score.scorecard.bowling[score.bowler]?.runs || 0} ({getOversStr(score.scorecard.bowling[score.bowler]?.balls || 0)})
                     </div>
                 </div>
             </div>

             <div style={{ background: "rgba(255,255,255,0.02)", padding: 20, borderRadius: 12, marginBottom: 20 }}>
                 <div style={{ color: "#aaa", marginBottom: 10, fontSize: 12, textTransform: "uppercase" }}>Current Over ({score.currentOver.length} balls bowled)</div>
                 <div style={{ display: "flex", gap: 10, flexWrap: "wrap", minHeight: 40 }}>
                     {score.currentOver.map((b, i) => (
                        <div key={i} style={{ width: 40, height: 40, borderRadius: 20, background: b==="W" ? "#e74c3c" : b==="6" ? "#b026ff" : b==="4" ? "#2ecc71" : "rgba(255,255,255,0.1)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "bold" }}>{b}</div>
                     ))}
                 </div>
             </div>

             <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
                 <ScoreButton label="0" onClick={() => addBall(0)} />
                 <ScoreButton label="1" onClick={() => addBall(1)} />
                 <ScoreButton label="2" onClick={() => addBall(2)} />
                 <ScoreButton label="3" onClick={() => addBall(3)} />
                 <ScoreButton label="4" onClick={() => addBall(4)} color="#2ecc71" />
                 <ScoreButton label="6" onClick={() => addBall(6)} color="#b026ff" />
                 <ScoreButton label="Wide" onClick={() => addBall("Wd")} />
                 <ScoreButton label="No Ball" onClick={() => addBall("Nb")} />
                 <ScoreButton label="Wicket!" onClick={startWicket} color="#e74c3c" />
             </div>
          </div>
        )}

        {matchState === "finished" && !viewScorecard && (
           <div style={{ textAlign: "center", padding: 40 }}>
              <h2 style={{ fontSize: 36, color: "#2ecc71", marginBottom: 10 }}>Match Finished!</h2>
              <div style={{ fontSize: 24, fontWeight: "bold", color: "#fff", marginBottom: 30 }}>
                  {score.runs >= score.target ? `${currentBattingName} Won!` : score.runs === score.target - 1 ? "Match Tied!" : `${currentBowlingName} Won!`}
              </div>
              <div style={{ background: "rgba(176,38,255,0.2)", border: "1px solid #b026ff", padding: 20, borderRadius: 16, display: "inline-block", marginBottom: 30 }}>
                  <div style={{ color: "#e0aaff", textTransform: "uppercase", fontSize: 13, letterSpacing: 1, marginBottom: 5 }}>🏆 Player of the Match</div>
                  <div style={{ color: "#fff", fontSize: 22, fontWeight: "bold" }}>{calculatePOTM().name}</div>
                  <div style={{ color: "#aaa", fontSize: 14 }}>{calculatePOTM().points} Fantasy Points</div>
              </div>
              <div style={{ display:"flex", gap: 20, justifyContent: "center" }}>
                 <button onClick={() => setViewScorecard(true)} style={secondaryBtn}>📋 View Final Scorecard</button>
                 <button onClick={() => { setMatchState("setup"); setScore({ runs: 0, wickets: 0, balls: 0, currentOver: [], battingTeam: 1, target: null, striker:"", nonStriker:"", bowler:"", scorecard:{batting:{}, bowling:{}} }); setInnings1Score(null); setHistory([]); }} style={primaryBtn}>
                   Setup New Match
                 </button>
              </div>
           </div>
        )}

      </div>
    </div>
  );
}

const inputStyle = {
    width: "100%", padding: "12px", background: "rgba(0,0,0,0.5)", 
    border: "1px solid rgba(255,255,255,0.2)", borderRadius: 8, color: "#fff",
    outline: "none", boxSizing: "border-box"
};
const labelStyle = { display: "block", color: "#ccc", marginBottom: 8, fontSize: 13 };
const primaryBtn = { padding: 15, background: "#b026ff", color: "#fff", border: "none", borderRadius: 8, fontSize: 16, fontWeight: "bold", cursor: "pointer"};
const secondaryBtn = { padding: "15px 30px", background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.2)", color: "#fff", borderRadius: 8, fontSize: 16, cursor: "pointer"};
const teamBtn = { padding: "15px 30px", background: "rgba(176,38,255,0.2)", border: "2px solid #b026ff", borderRadius: 30, color: "#fff", fontSize: 18, fontWeight: "bold", cursor: "pointer" };

function ScoreButton({ label, onClick, color="rgba(255,255,255,0.1)" }) {
    return (
        <button 
          onClick={onClick} 
          style={{ background: color, border: "none", padding: 20, borderRadius: 8, color: "#fff", fontSize: 18, fontWeight: "bold", cursor: "pointer" }}
        >
            {label}
        </button>
    );
}

export default CustomMatch;
