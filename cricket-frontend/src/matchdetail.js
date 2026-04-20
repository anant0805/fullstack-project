import React, { useState, useEffect } from "react";
import "./website.css";
import {
  LineChart, Line, BarChart, Bar,
  XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, Legend
} from "recharts";

// ── helpers ────────────────────────────────────────────────────────────────────

// milliseconds ko readable date string mein convert karta hai (IST timezone)
function formatDate(ms) {
  if (!ms) return "—";
  return new Date(Number(ms)).toLocaleString("en-IN", {
    weekday: "short", day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata",
  });
}

// match shuru hone mein kitna time bacha hai, wo live countdown dikhata hai
function Countdown({ startMs }) {
  // diff = match start time - abhi ka time (milliseconds mein)
  const [diff, setDiff] = useState(Number(startMs) - Date.now());

  // har 1 second mein diff update karta hai
  useEffect(() => {
    const t = setInterval(() => setDiff(Number(startMs) - Date.now()), 1000);
    return () => clearInterval(t); // component unmount hone par timer saaf karo
  }, [startMs]);

  // agar time khatam ho gaya to kuch mat dikhao
  if (diff <= 0) return null;

  // ghante, minute, second alag karo
  const pad = n => String(n).padStart(2, "0");
  const h = Math.floor(diff / 3_600_000);
  const m = Math.floor((diff % 3_600_000) / 60_000);
  const s = Math.floor((diff % 60_000) / 1_000);

  return (
    <div className="md-countdown">
      <div className="md-cd-label">MATCH STARTS IN</div>
      <div className="md-cd-clock">
        <span>{pad(h)}</span><span className="md-cd-sep">:</span>
        <span>{pad(m)}</span><span className="md-cd-sep">:</span>
        <span>{pad(s)}</span>
      </div>
      <div className="md-cd-sub">HH &nbsp; MM &nbsp; SS</div>
    </div>
  );
}

// graph ka title style — sab jagah use hota hai
const GRAPH_TITLE_STYLE = {
  fontSize: 13, color: "#b026ff", marginBottom: 16,
  textTransform: "uppercase", letterSpacing: 1, fontWeight: 800
};

// ── BallItem (Shared for Commentary) ───────────────────────────────────────────

// ek ball ka commentary item render karta hai (text + over number + event tag)
function BallItem({ item }) {
  const c = item.commentary || item;

  // commentary text lo, \n ko <br/> se replace karo
  let text = (c.commtxt || c.commentaryText || c.text || "").replace(/\\n/g, "<br/>");

  // agar bold/italic formatting hai to usse HTML mein convert karo
  if (c.commentaryformats && c.commentaryformats.length > 0) {
    const dict = {};
    c.commentaryformats.forEach(f => {
      if (f.value && Array.isArray(f.value)) {
        f.value.forEach(v => {
          if (v.id) {
            let val = v.value;
            if (f.type === "bold") val = `<strong>${val}</strong>`;
            if (f.type === "italic") val = `<em>${val}</em>`;
            dict[v.id] = val;
          }
        });
      }
    });
    // placeholders (B1$, B2$ waale) ko real text se replace karo
    text = text.replace(/B\d+\$/g, match => dict[match] || "");
  } else {
    // koi format nahi to placeholders hatao
    text = text.replace(/B\d+\$/g, "");
  }
  text = text.trim();

  // agar text aur oversep dono nahi hai to kuch mat dikhao
  if (!text && !c.oversep) return null;

  const over = c.overnum ?? c.overNumber ?? c.over ?? "";
  const evtType = (c.eventtype || "").toUpperCase();

  // event type ke hisaab se badge banao — W (wicket), 4, 6
  let tag = null;
  if (evtType.includes("WICKET")) tag = <span className="comm-tag w">W</span>;
  else if (evtType.includes("FOUR")) tag = <span className="comm-tag four">4</span>;
  else if (evtType.includes("SIX")) tag = <span className="comm-tag six">6</span>;

  const leftText = (over !== undefined && over !== null && over !== "" && over !== 0) ? over : "";

  // over khatam hone par summary box dikhata hai
  let oversepBox = null;
  const osep = c.oversep;
  if (osep) {
    oversepBox = (
      <div className="md-oversep-box" style={{ background: "rgba(255,255,255,0.05)", borderRadius: 8, padding: 12, marginTop: 12, marginBottom: 12, borderLeft: "4px solid #b026ff", fontSize: 13, color: "#ccc" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, flexWrap: "wrap", gap: 10 }}>
          <div><strong>End of over {Math.ceil(osep.overnum || 0)}</strong> (Runs: {osep.runs || 0})</div>
          <div><strong style={{ color: "#fff" }}>{osep.battingteamname || "Score"}: {osep.score}/{osep.wickets}</strong></div>
        </div>
        {osep.oversummary && (
          <div style={{ marginBottom: 8, color: "#aaa" }}>
            Plays: <span style={{ letterSpacing: 2, fontWeight: 600, color: "#fff" }}>{osep.oversummary}</span>
          </div>
        )}
        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", borderTop: "1px solid rgba(255,255,255,0.1)", paddingTop: 8, gap: 10 }}>
          <div style={{ flex: 1, minWidth: 150 }}>
            <div>{osep.batstrikername || ""}: <strong style={{ color: "#fff" }}>{osep.batstrikerdetails || ""}</strong></div>
            {osep.batnonstrikername && <div>{osep.batnonstrikername}: <strong style={{ color: "#fff" }}>{osep.batnonstrikerdetails || ""}</strong></div>}
          </div>
          <div style={{ flex: 1, minWidth: 150, textAlign: "right" }}>
            <div>{osep.bowlname || ""}: <strong style={{ color: "#fff" }}>{osep.bowldetails || ""}</strong></div>
          </div>
        </div>
      </div>
    );
  }

  // latest items pehle aate hain API mein, isliye oversep neeche dikhta hai (purani deliveries ke upar)
  return (
    <React.Fragment>
      {text && (
        <div className="comm-item" style={{ display: "flex", gap: 12, padding: "12px 0", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
          <div className="comm-left" style={{ fontWeight: 800, fontSize: 13, minWidth: 40, color: "#bbb" }}>{leftText}</div>
          <div className="comm-text" style={{ flex: 1, fontSize: 14, lineHeight: 1.5, color: "#eaeaea" }}>
            {tag}
            <span dangerouslySetInnerHTML={{ __html: text }} />
          </div>
        </div>
      )}
      {oversepBox}
    </React.Fragment>
  );
}

// ── InfoTab ────────────────────────────────────────────────────────────────────

// match ki basic info dikhata hai — venue, format, officials, broadcast
function InfoTab({ data }) {
  const { venueinfo, broadcastinfo = [], umpire1, umpire2, umpire3, referee,
    daynight, matchformat, seriesname, matchdesc } = data;
  return (
    <div className="md-tab-content">
      {venueinfo && (
        <div className="md-info-card">
          <div className="md-info-card-title">📍 Venue</div>
          <div className="md-info-row"><span>Ground</span><span className="md-info-val">{venueinfo.ground}</span></div>
          <div className="md-info-row"><span>City</span><span className="md-info-val">{venueinfo.city}, {venueinfo.country}</span></div>
          {venueinfo.capacity && <div className="md-info-row"><span>Capacity</span><span className="md-info-val">{Number(venueinfo.capacity).toLocaleString()}</span></div>}
        </div>
      )}
      <div className="md-info-card">
        <div className="md-info-card-title">🏏 Match Info</div>
        <div className="md-info-row"><span>Series</span><span className="md-info-val">{seriesname}</span></div>
        <div className="md-info-row"><span>Match</span><span className="md-info-val">{matchdesc}</span></div>
        <div className="md-info-row"><span>Format</span><span className="md-info-val">{matchformat}</span></div>
        <div className="md-info-row"><span>Day/Night</span><span className="md-info-val">{daynight ? "Yes" : "No"}</span></div>
      </div>
      <div className="md-info-card">
        <div className="md-info-card-title">👨‍⚖️ Officials</div>
        {umpire1?.name && <div className="md-info-row"><span>Umpire 1</span><span className="md-info-val">{umpire1.name}</span></div>}
        {umpire2?.name && <div className="md-info-row"><span>Umpire 2</span><span className="md-info-val">{umpire2.name}</span></div>}
        {umpire3?.name && <div className="md-info-row"><span>TV Umpire</span><span className="md-info-val">{umpire3.name}</span></div>}
        {referee?.name && <div className="md-info-row"><span>Referee</span><span className="md-info-val">{referee.name}</span></div>}
      </div>
      {broadcastinfo.length > 0 && (
        <div className="md-info-card">
          <div className="md-info-card-title">📺 Broadcast</div>
          {broadcastinfo.map((b, i) => (
            <div key={i} className="md-info-row">
              <span>{b.country}</span><span className="md-info-val">{b.tv || b.live || b.stream || "—"}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── LiveTab ────────────────────────────────────────────────────────────────────

// live score, toss, countdown aur scorecard dikhata hai
function LiveTab({ data, matchFromList, liveData, setLiveData, matchId, onPlayerClick }) {
  const commData = liveData?.commData || [];
  const { tossstatus, state, status, startdate, team1, team2 } = data;
  const [loadingMoreLive, setLoadingMoreLive] = useState(false);
  const [liveCommDone, setLiveCommDone] = useState(false);

  // purani commentary load karne ka function (last item ka timestamp use karta hai)
  const loadMoreLive = async () => {
    if (!setLiveData || !matchId || commData.length === 0) return;
    const lastItem = commData[commData.length - 1];
    const c = lastItem.commentary || lastItem;
    const inngsId = c.inningsid ?? c.inningsId ?? c.inngsId ?? 0;
    const ts = c.timestamp || c.commTimestamp || 0;

    if (!inngsId || !ts) return;

    setLoadingMoreLive(true);
    try {
      const r = await fetch(`http://127.0.0.1:5000/match/${matchId}/commentary/innings/${inngsId}?lastUpdated=${ts}`);
      const d = await r.json();
      const raw = d.comwrapper || d.commentary || [];
      if (raw.length) {
        let addedAny = false;
        setLiveData(prev => {
          if (!prev) return prev;
          const existing = prev.commData || [];

          // timestamp ke basis pe duplicates filter karo
          const map = new Map();
          existing.forEach(it => {
            const t = (it.commentary || it).timestamp;
            if (t) map.set(t, it);
          });

          let newAdded = 0;
          raw.forEach(it => {
            const t = (it.commentary || it).timestamp;
            if (t && !map.has(t)) {
              map.set(t, it);
              newAdded++;
            }
          });

          if (newAdded === 0) {
            addedAny = false;
            return prev;
          }

          addedAny = true;
          // timestamp ke hisaab se descending order mein sort karo (naya pehle)
          const merged = Array.from(map.values()).sort((a, b) => {
            const tsa = (a.commentary || a).timestamp || 0;
            const tsb = (b.commentary || b).timestamp || 0;
            return tsb - tsa;
          });
          return { ...prev, commData: merged };
        });

        // agar koi naya item nahi aaya to samjho commentary khatam ho gayi
        if (!addedAny) setLiveCommDone(true);
      } else {
        setLiveCommDone(true);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingMoreLive(false);
    }
  };

  // match live hai ya nahi check karo
  const isLive = (state || "").toLowerCase().includes("live") || (state || "").toLowerCase().includes("inning");

  // score list se ya miniscore se team ka score nikalo
  const baseScore1 = matchFromList?.matchScore?.team1Score?.inngs1;
  const baseScore2 = matchFromList?.matchScore?.team2Score?.inngs1;
  const inningsArr = liveData?.miniscore?.inningsscores?.inningsscore;
  let score1 = baseScore1, score2 = baseScore2;
  if (inningsArr) {
    score1 = inningsArr.find(i => i.batteamshortname === team1?.teamsname) || null;
    score2 = inningsArr.find(i => i.batteamshortname === team2?.teamsname) || null;
  }
  return (
    <div className="md-tab-content">
      {/* upcoming match hai to countdown dikhao */}
      {startdate && !isLive && <Countdown startMs={startdate} />}
      <div className="md-live-timecard">
        <div className="md-live-time-label">START TIME (IST)</div>
        <div className="md-live-time-value">{formatDate(startdate)}</div>
      </div>
      {tossstatus && <div className="md-toss-bar">🏅 <strong>Toss:</strong> {tossstatus}</div>}
      <div className="md-live-scores">
        <div className="md-live-team-score">
          <div className="md-live-team-name">{team1?.teamname}</div>
          <div className="md-live-team-abbr">{team1?.teamsname}</div>
          <div className="md-live-score-big">{score1 ? `${score1.runs}/${score1.wickets}` : "—"}</div>
          {score1?.overs && <div className="md-live-overs">({score1.overs} ov)</div>}
        </div>
        <div className="md-vs-badge">VS</div>
        <div className="md-live-team-score right">
          <div className="md-live-team-name">{team2?.teamname}</div>
          <div className="md-live-team-abbr">{team2?.teamsname}</div>
          <div className="md-live-score-big">{score2 ? `${score2.runs}/${score2.wickets}` : "—"}</div>
          {score2?.overs && <div className="md-live-overs">({score2.overs} ov)</div>}
        </div>
      </div>
      <div className="md-live-status">{status}</div>
      <div className="md-commentary-section" style={{ marginTop: 24, paddingTop: 24, borderTop: "1px solid rgba(255,255,255,0.08)" }}>
        <h3 style={{ fontSize: 16, fontWeight: 800, color: "#fff", marginBottom: 16 }}>Scorecard</h3>
        {/* scorecard component yahan embed hai */}
        <ScorecardTab matchId={matchId} onPlayerClick={onPlayerClick} />
      </div>
    </div>
  );
}

// ── ScorecardTab ───────────────────────────────────────────────────────────────

// batting aur bowling scorecard dikhata hai, har 60 second mein auto refresh hota hai
function ScorecardTab({ matchId, onPlayerClick }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const fetchCard = () => {
      // t= cache bust karne ke liye random timestamp
      fetch(`http://127.0.0.1:5000/match/${matchId}/scorecard?t=${Date.now()}`)
        .then(r => r.json())
        .then(d => {
          if (isMounted) setData(d);
        })
        .catch(console.error).finally(() => {
          if (isMounted) setLoading(false);
        });
    };
    fetchCard();
    // har 60 second mein scorecard dobara fetch karo
    const t = setInterval(fetchCard, 60000);
    return () => {
      isMounted = false;
      clearInterval(t);
    };
  }, [matchId]);

  if (loading) return (
    <div className="md-tab-content">
      <div className="lm-loading"><div className="spinner" /><span>Loading scorecard...</span></div>
    </div>
  );

  const innings = data?.scoreCard || data?.scorecard || [];
  if (!innings.length) return (
    <div className="md-tab-content"><div className="md-empty">Scorecard not available yet.</div></div>
  );

  // dismissal ke type ke hisaab se alag color aur label deta hai
  function dismissalColor(outDesc) {
    if (!outDesc) return { bg: "rgba(176,38,255,0.12)", color: "#b026ff", label: "not out" };
    const d = outDesc.toLowerCase();
    if (d.startsWith("lbw")) return { bg: "rgba(255,165,0,0.12)", color: "#ffa500", label: outDesc };
    if (d.startsWith("b ") || d === "b") return { bg: "rgba(231,76,60,0.12)", color: "#e74c3c", label: outDesc }; // bowled
    if (d.includes("run out")) return { bg: "rgba(155,89,182,0.12)", color: "#9b59b6", label: outDesc };
    if (d.includes("st ")) return { bg: "rgba(52,152,219,0.12)", color: "#3498db", label: outDesc };
    if (d.includes("c ") || d.startsWith("c&b") || d.startsWith("c &b")) return { bg: "rgba(255,200,0,0.10)", color: "#ffc800", label: outDesc };
    if (d.includes("hit wicket")) return { bg: "rgba(255,80,80,0.12)", color: "#ff5050", label: outDesc };
    return { bg: "rgba(255,255,255,0.06)", color: "#aaa", label: outDesc };
  }

  return (
    <div className="md-tab-content">
      {innings.map((inn, i) => {
        // batsmen array ya object dono shapes handle karta hai
        const batsmenRaw = inn.batsman || inn.batTeamDetails?.batsmenData || [];
        const batsmen = Array.isArray(batsmenRaw) ? batsmenRaw : Object.values(batsmenRaw);
        const getOut = b => b.outdec || b.outdesc || b.outDesc || b.batDismissal || b.dismissal || b.howOut || b.wicketCode || b.wicketDesc || "";

        // innings complete hai ya nahi (10 wickets ya max overs)
        const totalOvers = parseFloat(inn.scoreDetails?.overs || inn.overs || 0);
        const totalWkts = Number(inn.scoreDetails?.wickets || inn.wickets || 0);
        const maxOvers = 20; // T20 default
        const innComplete = totalWkts >= 10 || totalOvers >= maxOvers;

        // sirf woh batsmen jo actually khele hain (runs ya balls hai ya out hue hain)
        const batted = batsmen.filter(b => getOut(b) || Number(b.runs) > 0 || Number(b.balls) > 0);
        // jo abhi tak batting pe nahi aaye
        const ytb = batsmen.filter(b => !getOut(b) && !Number(b.runs) && !Number(b.balls));

        // bowlers bhi array ya object dono shapes
        const bowlersRaw = inn.bowler || inn.bowlTeamDetails?.bowlersData || [];
        const bowlers = Array.isArray(bowlersRaw) ? bowlersRaw : Object.values(bowlersRaw);
        return (
          <div key={i} className="md-scorecard-block">
            {/* innings ka header — team naam aur total score */}
            <div className="md-scorecard-header">
              {inn.batTeamDetails?.batTeamName || inn.title || `Innings ${i + 1}`}
              <span className="md-scorecard-total">
                {inn.scoreDetails?.runs || inn.totalruns || inn.score}/
                {inn.scoreDetails?.wickets || inn.wickets}
                {" "}({inn.scoreDetails?.overs || (inn.ballnbr ? (Math.floor(inn.ballnbr / 6) + (inn.ballnbr % 6 ? "." + inn.ballnbr % 6 : "")) : inn.overs)} ov)
              </span>
            </div>

            {/* batting table */}
            <div style={{ overflowX: "auto" }}>
              <table className="md-score-table">
                <thead>
                  <tr>
                    <th style={{ width: "38%" }}>Batter</th>
                    <th style={{ width: "28%" }}>Dismissal</th>
                    <th>R</th><th>B</th><th>4s</th><th>6s</th><th>SR</th>
                  </tr>
                </thead>
                <tbody>
                  {batted.map((b, j) => {
                    const outText = getOut(b);
                    const dis = dismissalColor(outText);
                    // outdesc nahi hai matlab abhi batting kar raha hai
                    const isNotOut = !outText;
                    return (
                      <tr key={j} className={isNotOut ? "md-batting-now" : ""}>
                        {/* player naam, click karne par player profile khulti hai */}
                        <td>
                          <div className="md-player-name" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <span onClick={() => onPlayerClick && onPlayerClick(b.id)} style={{ cursor: "pointer" }} onMouseEnter={e => e.target.style.textDecoration = "underline"} onMouseLeave={e => e.target.style.textDecoration = "none"}>
                              {b.name || b.batName || b.fullName || "—"}
                            </span>
                            {/* innings complete nahi aur not out hai to "batting" badge dikhao */}
                            {isNotOut && !innComplete && (
                              <span style={{
                                fontSize: 9, fontWeight: 900, padding: "2px 5px",
                                borderRadius: 3, background: "rgba(176,38,255,0.15)",
                                color: "#b026ff", border: "1px solid rgba(176,38,255,0.3)",
                                letterSpacing: 0.5
                              }}>
                                batting
                              </span>
                            )}
                          </div>
                        </td>

                        {/* dismissal — colored pill ke roop mein */}
                        <td>
                          <span style={{
                            display: "inline-block",
                            background: dis.bg,
                            color: dis.color,
                            fontSize: 11,
                            fontWeight: 600,
                            padding: "3px 8px",
                            borderRadius: 6,
                            lineHeight: 1.4,
                            wordBreak: "break-word",
                            maxWidth: 180,
                          }}>
                            {dis.label}
                          </span>
                        </td>

                        <td><strong>{b.runs || 0}</strong></td>
                        <td>{b.balls || 0}</td>
                        <td>{b.fours || 0}</td>
                        <td>{b.sixes || 0}</td>
                        {/* strike rate — high hai to purple, low hai to red */}
                        <td style={{ color: Number(b.strikeRate) > 150 ? "#b026ff" : Number(b.strikeRate) < 60 ? "#ff6b6b" : "#ccc" }}>
                          {parseFloat(b.strkrate || b.strikeRate || b.strkRate || b.strike_rate || 0).toFixed(1)}
                        </td>
                      </tr>
                    );
                  })}

                  {/* yet to bat players ek line mein dikhao */}
                  {ytb.length > 0 && (
                    <tr>
                      <td colSpan="7" style={{ padding: "14px", color: "#aaa", fontSize: 12 }}>
                        <strong style={{ color: "#fff" }}>Yet to bat: </strong>
                        {ytb.map(b => b.name || b.batName).join(", ")}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* extras aur total score row */}
            {(() => {
              // extras number bhi ho sakta hai ya object bhi (byes, wides etc.)
              const extrasRaw = inn.extras ?? inn.extrasData;
              let extrasTotal = null;
              let extraDetail = null;
              if (typeof extrasRaw === "number") {
                extrasTotal = extrasRaw;
              } else if (extrasRaw && typeof extrasRaw === "object") {
                extrasTotal = extrasRaw.total ?? extrasRaw.Total ??
                  ((extrasRaw.byes || 0) + (extrasRaw.legbyes || extrasRaw.legByes || 0) +
                    (extrasRaw.wides || 0) + (extrasRaw.noballs || extrasRaw.noBalls || 0) +
                    (extrasRaw.penalty || 0));
                extraDetail = `b ${extrasRaw.byes || 0}, lb ${extrasRaw.legbyes ?? extrasRaw.legByes ?? 0}, ` +
                  `w ${extrasRaw.wides || 0}, nb ${extrasRaw.noballs ?? extrasRaw.noBalls ?? 0}, ` +
                  `p ${extrasRaw.penalty || 0}`;
              }
              return (
                <div style={{ display: "flex", gap: 16, margin: "10px 0 4px", fontSize: 12, color: "#888", flexWrap: "wrap" }}>
                  {extrasTotal !== null && (
                    <span>
                      Extras: <strong style={{ color: "#ccc" }}>{extrasTotal}</strong>
                      {extraDetail && <span style={{ color: "#666", marginLeft: 4 }}>({extraDetail})</span>}
                    </span>
                  )}
                  <span>Total: <strong style={{ color: "#b026ff" }}>
                    {inn.scoreDetails?.runs || inn.totalruns || inn.score}/
                    {inn.scoreDetails?.wickets || inn.wickets}
                  </strong></span>
                </div>
              );
            })()}

            {/* bowling table */}
            <table className="md-score-table" style={{ marginTop: 18 }}>
              <thead>
                <tr><th>Bowler</th><th>O</th><th>M</th><th>R</th><th>W</th><th>NB</th><th>WD</th><th>Eco</th></tr>
              </thead>
              <tbody>
                {bowlers.map((b, j) => (
                  <tr key={j}>
                    <td>
                      <div className="md-player-name">
                        {/* bowler naam click karne par player profile */}
                        <span onClick={() => onPlayerClick && onPlayerClick(b.id)} style={{ cursor: "pointer" }} onMouseEnter={e => e.target.style.textDecoration = "underline"} onMouseLeave={e => e.target.style.textDecoration = "none"}>
                          {b.name || b.bowlName || "—"}
                        </span>
                      </div>
                    </td>
                    <td>{b.overs}</td>
                    <td>{b.maidens}</td>
                    <td>{b.runs}</td>
                    {/* 3+ wickets ho to red highlight */}
                    <td><strong style={{ color: Number(b.wickets) >= 3 ? "#e74c3c" : "#fff" }}>{b.wickets}</strong></td>
                    <td style={{ color: "#888" }}>{b.no_balls ?? b.noBalls ?? 0}</td>
                    <td style={{ color: "#888" }}>{b.wides ?? 0}</td>
                    {/* economy < 6 purple, > 10 red */}
                    <td style={{ color: Number(b.economy) < 6 ? "#b026ff" : Number(b.economy) > 10 ? "#ff6b6b" : "#ccc" }}>
                      {b.economy}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}

// ── SquadsTab ──────────────────────────────────────────────────────────────────

// dono teams ki playing XI aur bench dikhata hai
function SquadsTab({ matchId, matchState }) {
  const [squads, setSquads] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [rawDebug, setRawDebug] = useState(null);

  useEffect(() => {
    setLoading(true);

    // pehle clean endpoint try karo
    fetch(`http://127.0.0.1:5000/match/${matchId}/squads/clean`)
      .then(r => r.json())
      .then(d => {
        if (d.success && d.squads?.length) {
          // agar sab players bench mein hain (squadType unknown tha) to pehle 11 ko playing XI maan lo
          const fixed = d.squads.map(team => {
            if (!team.playing11?.length && team.bench?.length) {
              const all = [...team.bench];
              return {
                ...team,
                playing11: all.slice(0, 11),
                bench: all.slice(11),
              };
            }
            return team;
          });
          setSquads(fixed);
        } else {
          // clean endpoint ne kaam nahi kiya — raw squads endpoint se try karo
          return fetch(`http://127.0.0.1:5000/match/${matchId}/squads`)
            .then(r => r.json())
            .then(raw => {
              setRawDebug(raw);
              const parsed = parseRawSquads(raw);
              if (parsed.length) setSquads(parsed);
              else setError(true);
            });
        }
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [matchId]);

  // raw squads API ke multiple possible shapes ko handle karta hai
  function parseRawSquads(raw) {
    const teams = {};

    // Shape 1: { squad: [...] }
    const entries = raw?.squad || raw?.squads || [];
    for (const entry of entries) {
      if (entry.team && Array.isArray(entry.player)) {
        const ti = entry.team;
        const id = String(ti.id || ti.teamId || Math.random());
        if (!teams[id]) teams[id] = { teamName: ti.name || ti.teamName || "Team", teamSName: ti.shortName || ti.sName || "", playing11: [], impactSubs: [], bench: [] };
        const sqType = (entry.squadType || "").toLowerCase();
        for (const p of entry.player) {
          const parsed = { id: String(p.id || ""), name: p.name || p.fullName || "—", role: p.role || p.playingRole || "", isCaptain: !!(p.captain || p.isCaptain), isKeeper: !!(p.keeper || p.isKeeper), isImpact: !!(p.isImpact) };
          // squadType ke hisaab se player ko sahi section mein daalo
          if (sqType.includes("playing") || sqType.includes("xi")) teams[id].playing11.push(parsed);
          else if (sqType.includes("impact")) teams[id].impactSubs.push(parsed);
          else teams[id].bench.push(parsed);
        }
      }
      // Shape 2: { teamId, players: [...] }
      if (entry.players && Array.isArray(entry.players)) {
        const id = String(entry.teamId || entry.id || Math.random());
        if (!teams[id]) teams[id] = { teamName: entry.teamName || entry.name || "Team", teamSName: entry.teamSName || entry.shortName || "", playing11: [], impactSubs: [], bench: [] };
        for (const p of entry.players) {
          teams[id].bench.push({ id: String(p.id || ""), name: p.name || "—", role: p.role || "", isCaptain: !!(p.captain), isKeeper: !!(p.keeper), isImpact: false });
        }
      }
    }

    // agar sab bench mein hain to auto promote karo
    return Object.values(teams).slice(0, 2).map(team => {
      if (!team.playing11.length && team.bench.length) {
        const all = [...team.bench];
        return { ...team, playing11: all.slice(0, 11), bench: all.slice(11) };
      }
      return team;
    });
  }

  if (loading) return <div className="spinner" style={{ margin: "40px auto" }} />;
  if (error || !squads) return (
    <div className="sq-empty">
      Squad information not available yet.
      {rawDebug && <pre style={{ fontSize: 10, color: "#444", marginTop: 12, textAlign: "left", overflow: "auto", maxHeight: 200 }}>{JSON.stringify(rawDebug, null, 2).slice(0, 1000)}</pre>}
    </div>
  );

  const [t1, t2] = squads;
  // upcoming match mein "playing XI" ki jagah "full squad" dikhao
  const isUpcoming = (matchState || "").toLowerCase().includes("preview") || (matchState || "").toLowerCase().includes("upcoming");

  // ek player ka card banata hai
  const buildCard = p => (
    <div className="sq-player-row" key={p.id || p.name}>
      <div className="sq-player-avatar">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" />
        </svg>
      </div>
      <div className="sq-player-info">
        <div className="sq-player-name">{p.name}</div>
        {p.role && <div className="sq-player-role">{p.role}</div>}
      </div>
      {p.isCaptain && <span className="sq-badge cap">C</span>}
      {p.isKeeper && <span className="sq-badge wk">WK</span>}
      {p.isImpact && <span className="sq-badge sub">SUB</span>}
    </div>
  );

  // ek section (playing XI / bench / impact sub) banata hai
  const buildSection = (label, cls, players) => !players?.length ? null : (
    <div className="sq-section">
      <div className={`sq-section-label ${cls || ""}`}>{label}</div>
      <div className="sq-section-list">{players.map(buildCard)}</div>
    </div>
  );

  // ek team ka column banata hai
  const buildCol = team => !team ? null : (
    <div className="sq-team-col">
      <div className="sq-team-header">{team.teamName}</div>
      {isUpcoming
        ? buildSection("FULL SQUAD", "", [...(team.playing11 || []), ...(team.bench || [])])
        : <>
          {buildSection("PLAYING XI", "", team.playing11)}
          {buildSection("IMPACT SUBS", "sq-label-impact", team.impactSubs)}
          {buildSection("BENCH", "sq-label-bench", team.bench)}
        </>
      }
    </div>
  );

  return (
    <div className="md-tab-content">
      <div className="sq-container">{buildCol(t1)}<div className="sq-divider" />{buildCol(t2)}</div>
    </div>
  );
}

// ── PointsTableTab ─────────────────────────────────────────────────────────────

// series ki points table fetch karke dikhata hai
function PointsTableTab({ seriesId }) {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [debugInfo, setDebugInfo] = useState("");

  useEffect(() => {
    // seriesId nahi hai to kuch mat karo
    if (!seriesId || seriesId === "0" || seriesId === "") {
      setDebugInfo(`No seriesId available (got: "${seriesId}")`);
      setLoading(false);
      setError(true);
      return;
    }

    fetch(`http://127.0.0.1:5000/series/${seriesId}/points-table`)
      .then(r => r.json())
      .then(d => {
        console.log("📊 Points table raw:", JSON.stringify(d).slice(0, 500));
        // API multiple key names use kar sakta hai — sab try karo
        const table =
          d?.pointsTable ||
          d?.pointTable ||
          d?.points_table ||
          d?.leagueTable ||
          d?.table ||
          [];

        if (Array.isArray(table) && table.length) {
          setGroups(table);
        } else if (d?.message) {
          setDebugInfo(d.message);
          setError(true);
        } else {
          setDebugInfo(`Unknown response shape: ${Object.keys(d || {}).join(", ")}`);
          setError(true);
        }
      })
      .catch(e => { setDebugInfo(String(e)); setError(true); })
      .finally(() => setLoading(false));
  }, [seriesId]);

  if (loading) return <div className="spinner" style={{ margin: "40px auto" }} />;

  if (error || !groups.length) return (
    <div className="md-tab-content">
      <div className="md-empty">
        Points Table not available for this series.
        {debugInfo && <div style={{ fontSize: 11, color: "#444", marginTop: 8 }}>{debugInfo}</div>}
        {seriesId && <div style={{ fontSize: 11, color: "#555", marginTop: 4 }}>Series ID: {seriesId}</div>}
      </div>
    </div>
  );

  return (
    <div className="md-tab-content">
      {groups.map((group, gi) => {
        const rows = group.pointsTableInfo || group.teamInfo || group.teams || [];
        if (!rows.length) return null;
        return (
          <div key={gi} className="md-points-table-container" style={gi > 0 ? { marginTop: 20 } : {}}>
            {group.groupName && (
              <div style={{ fontSize: 13, fontWeight: 800, color: "#b026ff", marginBottom: 14, letterSpacing: 1, textTransform: "uppercase" }}>
                {group.groupName}
              </div>
            )}
            <table className="md-points-table">
              <thead>
                <tr><th>#</th><th>Team</th><th>P</th><th>W</th><th>L</th><th>NR</th><th>Pts</th><th>NRR</th></tr>
              </thead>
              <tbody>
                {rows.map((row, idx) => {
                  // API ke alag alag field names handle karo
                  const played = row.matchesPlayed ?? row.played ?? row.matches ?? 0;
                  const won = row.matchesWon ?? row.won ?? row.wins ?? 0;
                  const nr = row.matchesNR ?? row.nr ?? row.noResult ?? 0;
                  const lost = row.matchesLost ?? row.lost ?? row.losses ?? (played - won - nr);
                  const pts = row.points ?? row.pts ?? 0;
                  const nrr = row.nrr ?? row.netRunRate ?? "—";
                  const name = row.teamName ?? row.name ?? "—";
                  const nrrNum = typeof nrr === "number" ? nrr : parseFloat(nrr);
                  return (
                    // top 4 teams ko alag background
                    <tr key={row.teamId || idx} className={idx < 4 ? "md-pt-top4" : ""}>
                      <td><span className="md-pt-rank">{idx + 1}</span></td>
                      <td style={{ fontWeight: 700 }}>{name}</td>
                      <td>{played}</td>
                      <td>{won}</td>
                      <td>{lost}</td>
                      <td>{nr}</td>
                      <td><strong style={{ color: "#b026ff" }}>{pts}</strong></td>
                      {/* positive NRR purple, negative red */}
                      <td style={{ color: nrrNum > 0 ? "#b026ff" : nrrNum < 0 ? "#ff6b6b" : "#888" }}>
                        {!isNaN(nrrNum) ? (nrrNum > 0 ? "+" : "") + nrrNum.toFixed(3) : nrr}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}

// ── GraphsTab ──────────────────────────────────────────────────────────────────

// run progression, wickets, batting aur bowling graphs dikhata hai
function GraphsTab({ matchId }) {
  const [loading, setLoading] = useState(true);
  const [innings, setInnings] = useState([]);
  const [oversData, setOversData] = useState({});
  const [view, setView] = useState("team"); // "team", "batting", "bowling"
  const [activeInn, setActiveInn] = useState(0);

  useEffect(() => {
    // scorecard aur overs data ek saath fetch karo
    Promise.all([
      fetch(`http://127.0.0.1:5000/match/${matchId}/scorecard`).then(r => r.json()),
      fetch(`http://127.0.0.1:5000/match/${matchId}/overs`).then(r => r.json()),
    ]).then(([sc, ov]) => {
      const rawInnings = sc?.scoreCard || sc?.scorecard || [];
      setInnings(rawInnings);

      const built = {};
      // over summary list se cumulative runs calculate karo
      const osl = ov?.overSummaryList || [];
      if (osl.length) {
        let cum = 0;
        built[0] = osl.map(o => {
          cum += Number(o.runs || 0);
          return { over: Number(o.overNum || o.overnum || 0), runs: Number(o.runs || 0), wickets: Number(o.wickets || 0), total: cum };
        });
      }
      const osep = ov?.overseplist?.oversep || [];
      if (osep.length && !osl.length) {
        built[0] = osep.map(o => ({ over: Number(o.overnum || 0), runs: Number(o.runs || 0), wickets: Number(o.wickets || 0), total: Number(o.score || 0) }));
      }
      // innings-wise over data
      const innOvers = ov?.innings || ov?.Innings || [];
      if (innOvers.length) {
        innOvers.forEach((inn, idx) => {
          let cum = 0;
          built[idx] = (inn.overSummary || inn.overs || []).map(o => {
            cum += Number(o.runs || 0);
            return { over: Number(o.overNum || o.over || 0), runs: Number(o.runs || 0), wickets: Number(o.wickets || 0), total: cum };
          });
        });
      }
      // agar koi over data nahi mila to scorecard se estimated data banao
      if (!Object.keys(built).length && rawInnings.length) {
        rawInnings.forEach((inn, idx) => {
          const totalRuns = Number(inn.scoreDetails?.runs || inn.score || 0);
          const totalWkts = Number(inn.scoreDetails?.wickets || inn.wickets || 0);
          const totalOvers = parseFloat(inn.scoreDetails?.overs || inn.overs || 20);
          const count = Math.ceil(totalOvers);
          if (count > 0) {
            let cumRuns = 0, cumWkts = 0;
            // power curve se approximate distribution
            built[idx] = Array.from({ length: count }, (_, i) => {
              const frac = (i + 1) / count;
              const target = Math.round(totalRuns * (frac ** 0.85));
              const delta = Math.max(0, target - cumRuns);
              cumRuns = target;
              cumWkts = i === count - 1 ? totalWkts : Math.round(totalWkts * (frac ** 1.3));
              return { over: i + 1, runs: delta, wickets: cumWkts, total: cumRuns };
            });
          }
        });
      }
      setOversData(built);
    }).catch(console.error).finally(() => setLoading(false));
  }, [matchId]);

  if (loading) return <div className="lm-loading" style={{ marginTop: 40 }}><div className="spinner" /><span>Loading graph data...</span></div>;
  if (!innings.length && !Object.keys(oversData).length)
    return <div className="md-tab-content"><div className="md-empty">Graph data not available yet.</div></div>;

  const innLabels = innings.map((inn, i) => inn.batTeamDetails?.batTeamName || `Innings ${i + 1}`);

  // team ka run progression aur wickets by over graph
  const TeamGraph = () => {
    const d = oversData[activeInn] || [];
    if (!d.length) return <div className="md-empty">Over data not available for this innings.</div>;
    return (
      <div>
        <h3 style={GRAPH_TITLE_STYLE}>📈 Run Progression — {innLabels[activeInn] || `Inn ${activeInn + 1}`}</h3>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={d} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="over" stroke="#666" fontSize={11} />
            <YAxis stroke="#666" fontSize={11} />
            <Tooltip contentStyle={{ background: "#111", border: "1px solid #333", borderRadius: 8 }} formatter={(v, n) => [v, n === "total" ? "Cumulative Runs" : "Runs/Over"]} />
            <Legend wrapperStyle={{ color: "#888", fontSize: 12 }} />
            <Line type="monotone" dataKey="total" name="Cumulative Runs" stroke="#b026ff" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
            <Line type="monotone" dataKey="runs" name="Runs/Over" stroke="#3498db" strokeWidth={1.5} dot={false} strokeDasharray="4 2" />
          </LineChart>
        </ResponsiveContainer>
        <h3 style={{ ...GRAPH_TITLE_STYLE, marginTop: 32 }}>🎯 Wickets by Over — {innLabels[activeInn] || `Inn ${activeInn + 1}`}</h3>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={d} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="over" stroke="#666" fontSize={11} />
            <YAxis stroke="#666" fontSize={11} allowDecimals={false} />
            <Tooltip contentStyle={{ background: "#111", border: "1px solid #333", borderRadius: 8 }} />
            <Bar dataKey="wickets" name="Wickets" fill="#e74c3c" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  };

  // individual batsman ka runs, balls aur strike rate graph
  const BattingGraph = () => {
    const inn = innings[activeInn];
    if (!inn) return <div className="md-empty">No batting data.</div>;
    // sirf woh batsmen jo khele hain, runs ke hisaab se sort karo
    const batsmen = Object.values(inn.batsman || inn.batTeamDetails?.batsmenData || {})
      .filter(b => Number(b.balls || 0) > 0)
      .sort((a, b) => Number(b.runs || 0) - Number(a.runs || 0))
      .slice(0, 11)
      .map(b => ({
        name: (b.name || b.batName || "").split(" ").pop(), // sirf last name
        runs: Number(b.runs || 0), balls: Number(b.balls || 0),
        sr: Number(b.strikeRate || 0), fours: Number(b.fours || 0), sixes: Number(b.sixes || 0),
      }));
    if (!batsmen.length) return <div className="md-empty">Batting data not available.</div>;
    const teamName = inn.batTeamDetails?.batTeamName || `Innings ${activeInn + 1}`;
    return (
      <div>
        <h3 style={GRAPH_TITLE_STYLE}>🏏 Runs & Balls — {teamName}</h3>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={batsmen} margin={{ top: 5, right: 10, left: -10, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="name" stroke="#666" fontSize={10} angle={-25} textAnchor="end" interval={0} />
            <YAxis stroke="#666" fontSize={11} />
            <Tooltip contentStyle={{ background: "#111", border: "1px solid #333", borderRadius: 8 }} />
            <Legend wrapperStyle={{ color: "#888", fontSize: 12 }} />
            <Bar dataKey="runs" name="Runs" fill="#b026ff" radius={[3, 3, 0, 0]} />
            <Bar dataKey="balls" name="Balls" fill="#3498db" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
        <h3 style={{ ...GRAPH_TITLE_STYLE, marginTop: 32 }}>⚡ Strike Rate — {teamName}</h3>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={batsmen} margin={{ top: 5, right: 10, left: -10, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="name" stroke="#666" fontSize={10} angle={-25} textAnchor="end" interval={0} />
            <YAxis stroke="#666" fontSize={11} />
            <Tooltip contentStyle={{ background: "#111", border: "1px solid #333", borderRadius: 8 }} />
            <Bar dataKey="sr" name="Strike Rate" fill="#f39c12" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
        <h3 style={{ ...GRAPH_TITLE_STYLE, marginTop: 32 }}>💥 Boundaries — {teamName}</h3>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={batsmen} margin={{ top: 5, right: 10, left: -10, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="name" stroke="#666" fontSize={10} angle={-25} textAnchor="end" interval={0} />
            <YAxis stroke="#666" fontSize={11} allowDecimals={false} />
            <Tooltip contentStyle={{ background: "#111", border: "1px solid #333", borderRadius: 8 }} />
            <Legend wrapperStyle={{ color: "#888", fontSize: 12 }} />
            <Bar dataKey="fours" name="4s" fill="#3498db" radius={[3, 3, 0, 0]} />
            <Bar dataKey="sixes" name="6s" fill="#9b59b6" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  };

  // bowler ka wickets, economy aur runs graph
  const BowlingGraph = () => {
    const inn = innings[activeInn];
    if (!inn) return <div className="md-empty">No bowling data.</div>;
    // sirf woh bowlers jo khele, wickets ke hisaab se sort karo
    const bowlers = Object.values(inn.bowler || inn.bowlTeamDetails?.bowlersData || {})
      .filter(b => Number(b.overs || 0) > 0)
      .sort((a, b) => Number(b.wickets || 0) - Number(a.wickets || 0))
      .slice(0, 11)
      .map(b => ({
        name: (b.name || b.bowlName || "").split(" ").pop(),
        wickets: Number(b.wickets || 0), runs: Number(b.runs || 0),
        overs: Number(b.overs || 0), eco: Number(b.economy || 0), maidens: Number(b.maidens || 0),
      }));
    if (!bowlers.length) return <div className="md-empty">Bowling data not available.</div>;
    const teamName = inn.batTeamDetails?.batTeamName || `Innings ${activeInn + 1}`;
    return (
      <div>
        <h3 style={GRAPH_TITLE_STYLE}>🎳 Wickets Taken — vs {teamName}</h3>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={bowlers} margin={{ top: 5, right: 10, left: -10, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="name" stroke="#666" fontSize={10} angle={-25} textAnchor="end" interval={0} />
            <YAxis stroke="#666" fontSize={11} allowDecimals={false} />
            <Tooltip contentStyle={{ background: "#111", border: "1px solid #333", borderRadius: 8 }} />
            <Bar dataKey="wickets" name="Wickets" fill="#e74c3c" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
        <h3 style={{ ...GRAPH_TITLE_STYLE, marginTop: 32 }}>💰 Economy Rate — vs {teamName}</h3>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={bowlers} margin={{ top: 5, right: 10, left: -10, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="name" stroke="#666" fontSize={10} angle={-25} textAnchor="end" interval={0} />
            <YAxis stroke="#666" fontSize={11} />
            <Tooltip contentStyle={{ background: "#111", border: "1px solid #333", borderRadius: 8 }} />
            <Line type="monotone" dataKey="eco" name="Economy" stroke="#e67e22" strokeWidth={2} dot={{ r: 4, fill: "#e67e22" }} activeDot={{ r: 6 }} />
          </LineChart>
        </ResponsiveContainer>
        <h3 style={{ ...GRAPH_TITLE_STYLE, marginTop: 32 }}>📊 Runs & Maidens — vs {teamName}</h3>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={bowlers} margin={{ top: 5, right: 10, left: -10, bottom: 20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
            <XAxis dataKey="name" stroke="#666" fontSize={10} angle={-25} textAnchor="end" interval={0} />
            <YAxis stroke="#666" fontSize={11} />
            <Tooltip contentStyle={{ background: "#111", border: "1px solid #333", borderRadius: 8 }} />
            <Legend wrapperStyle={{ color: "#888", fontSize: 12 }} />
            <Bar dataKey="runs" name="Runs" fill="#3498db" radius={[3, 3, 0, 0]} />
            <Bar dataKey="maidens" name="Maidens" fill="#b026ff" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  };

  return (
    <div className="md-tab-content">
      {/* multiple innings hain to innings selector dikhao */}
      {innLabels.length > 1 && (
        <div style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap" }}>
          {innLabels.map((label, i) => (
            <button key={i} onClick={() => setActiveInn(i)} style={{
              padding: "7px 18px", borderRadius: 20, border: "1px solid", fontSize: 13, fontWeight: 700,
              cursor: "pointer", fontFamily: "Poppins,sans-serif", transition: "all 0.18s",
              background: activeInn === i ? "#b026ff" : "rgba(255,255,255,0.05)",
              borderColor: activeInn === i ? "#b026ff" : "rgba(255,255,255,0.15)",
              color: activeInn === i ? "#000" : "#aaa",
            }}>{label}</button>
          ))}
        </div>
      )}
      {/* graph type selector — team/batting/bowling */}
      <div style={{ display: "flex", gap: 8, marginBottom: 24, background: "rgba(255,255,255,0.04)", padding: 4, borderRadius: 12, width: "fit-content" }}>
        {[["team", "📈 Team"], ["batting", "🏏 Batting"], ["bowling", "🎳 Bowling"]].map(([key, label]) => (
          <button key={key} onClick={() => setView(key)} style={{
            padding: "8px 18px", border: "none", borderRadius: 10, fontSize: 13, fontWeight: 700,
            cursor: "pointer", fontFamily: "Poppins,sans-serif", transition: "all 0.18s",
            background: view === key ? "rgba(176,38,255,0.15)" : "transparent",
            color: view === key ? "#b026ff" : "#666",
          }}>{label}</button>
        ))}
      </div>
      <div style={{ background: "rgba(255,255,255,0.02)", padding: 20, borderRadius: 14, border: "1px solid rgba(255,255,255,0.06)" }}>
        {view === "team" && <TeamGraph />}
        {view === "batting" && <BattingGraph />}
        {view === "bowling" && <BowlingGraph />}
      </div>
    </div>
  );
}


// ── FullCommentaryTab ──────────────────────────────────────────────────────────

// puri commentary paginated way mein load karta hai — innings select kar sakte hain
function FullCommentaryTab({ matchId, innings }) {
  const [activeInn, setActiveInn] = useState(0);
  const [pages, setPages] = useState({}); // inngsId -> items array
  const [cursors, setCursors] = useState({}); // inngsId -> last timestamp (next page ke liye)
  const [loadingInit, setLoadingInit] = useState({});
  const [loadingMore, setLoadingMore] = useState({});
  const [done, setDone] = useState({}); // inngsId -> kya aur data hai

  // innings ID nikalne ke liye — API alag alag key names use karta hai
  const inngsIdOf = inn =>
    inn.inngsid ?? inn.inngsId ?? inn.inningsId ?? inn.inningsid ?? null;

  // sirf woh innings jinki ID hai
  const innList = innings.filter(inn => inngsIdOf(inn));

  const titleOf = (inn, i) =>
    inn.title || inn.batTeamDetails?.batTeamName || `Innings ${i + 1}`;

  // raw API response se commentary items nikalo
  function extractItems(d) {
    return d.comwrapper || d.commentary || [];
  }

  // next page ke liye cursor — sabse chhota timestamp (yani sabse purana item)
  function extractCursor(d) {
    const raw = d.comwrapper || d.commentary || [];
    const ts = raw
      .map(it => {
        const c = it.commentary || it;
        return Number(c.timestamp || c.commTimestamp || 0);
      })
      .filter(Boolean);
    return ts.length ? String(Math.min(...ts)) : "";
  }

  // ek page commentary fetch karo — lastUpdated se purani commentary milti hai
  const fetchPage = async (inngsId, lastUpdated = "") => {
    const qs = lastUpdated ? `?lastUpdated=${lastUpdated}` : "";
    const r = await fetch(`http://127.0.0.1:5000/match/${matchId}/commentary/innings/${inngsId}${qs}`);
    return r.json();
  };

  // tab change hone par ya pehli baar — us innings ki commentary load karo
  useEffect(() => {
    if (!innList.length) return;
    const inn = innList[activeInn];
    const inngsId = inngsIdOf(inn);
    // agar already load ho chuki hai to dobara mat karo
    if (!inngsId || pages[inngsId]) return;

    setLoadingInit(p => ({ ...p, [inngsId]: true }));
    fetchPage(inngsId)
      .then(d => {
        const items = extractItems(d);
        const cursor = extractCursor(d);
        setPages(p => ({ ...p, [inngsId]: items }));
        setCursors(p => ({ ...p, [inngsId]: cursor }));
        if (!cursor) setDone(p => ({ ...p, [inngsId]: true }));
      })
      .catch(console.error)
      .finally(() => setLoadingInit(p => ({ ...p, [inngsId]: false })));
  }, [activeInn, innList.length]);

  // "Load older commentary" button — cursor ke aage se data fetch karo
  const loadMore = (inngsId) => {
    const cursor = cursors[inngsId];
    if (!cursor || loadingMore[inngsId]) return;
    setLoadingMore(p => ({ ...p, [inngsId]: true }));
    fetchPage(inngsId, cursor)
      .then(d => {
        const items = extractItems(d);
        const newCur = extractCursor(d);

        const existing = pages[inngsId] || [];
        // duplicate items filter karo timestamp se
        const existingTimestamps = new Set(existing.map(it => (it.commentary || it).timestamp).filter(Boolean));
        const newItems = items.filter(it => {
          const ts = (it.commentary || it).timestamp;
          return !ts || !existingTimestamps.has(ts);
        });

        setPages(p => ({ ...p, [inngsId]: [...(p[inngsId] || []), ...newItems] }));
        setCursors(p => ({ ...p, [inngsId]: newCur }));

        // agar cursor nahi aaya ya koi naya item nahi mila to commentary khatam
        if (!newCur || items.length === 0 || newItems.length === 0) {
          setDone(p => ({ ...p, [inngsId]: true }));
        }
      })
      .catch(console.error)
      .finally(() => setLoadingMore(p => ({ ...p, [inngsId]: false })));
  };

  if (!innList.length) return (
    <div className="md-tab-content">
      <div className="md-empty">
        Innings data not available.
        <div style={{ fontSize: 11, color: "#444", marginTop: 8 }}>
          inngsid keys found: {innings.map(i => JSON.stringify(Object.keys(i))).join(" | ")}
        </div>
      </div>
    </div>
  );

  const activeInnObj = innList[activeInn];
  const inngsId = inngsIdOf(activeInnObj);
  const items = inngsId ? (pages[inngsId] || []) : [];
  const isInitLoading = inngsId ? loadingInit[inngsId] : false;
  const isLoadingMore = inngsId ? loadingMore[inngsId] : false;
  const isDone = inngsId ? done[inngsId] : true;

  return (
    <div className="md-tab-content">
      {/* innings selector buttons */}
      {innList.length > 1 && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {innList.map((inn, i) => (
            <button key={i} onClick={() => setActiveInn(i)} style={{
              padding: "7px 20px", borderRadius: 20, border: "1px solid",
              fontSize: 13, fontWeight: 700, cursor: "pointer",
              fontFamily: "Poppins,sans-serif", transition: "all 0.18s",
              background: activeInn === i ? "#b026ff" : "rgba(255,255,255,0.05)",
              borderColor: activeInn === i ? "#b026ff" : "rgba(255,255,255,0.15)",
              color: activeInn === i ? "#000" : "#aaa",
            }}>
              {titleOf(inn, i)}
            </button>
          ))}
        </div>
      )}

      {/* commentary list ya loading state */}
      {isInitLoading ? (
        <div className="lm-loading" style={{ marginTop: 32 }}>
          <div className="spinner" /><span>Loading commentary...</span>
        </div>
      ) : items.length === 0 ? (
        <div className="md-empty">No commentary available for this innings.</div>
      ) : (
        <>
          <div className="comm-list">
            {items.map((item, idx) => <BallItem key={idx} item={item} />)}
          </div>

          {/* neeche "load more" ya "end of commentary" */}
          <div style={{ textAlign: "center", marginTop: 16, paddingBottom: 8 }}>
            {isDone ? (
              <div style={{
                fontSize: 12, color: "#444", padding: "12px 0",
                borderTop: "1px solid rgba(255,255,255,0.06)",
              }}>
                — End of commentary —
              </div>
            ) : (
              <button
                onClick={() => loadMore(inngsId)}
                disabled={isLoadingMore}
                style={{
                  padding: "10px 28px", borderRadius: 20,
                  border: "1px solid rgba(176,38,255,0.3)",
                  background: "rgba(176,38,255,0.08)", color: "#b026ff",
                  fontSize: 13, fontWeight: 700, cursor: isLoadingMore ? "wait" : "pointer",
                  fontFamily: "Poppins,sans-serif", transition: "all 0.2s",
                  opacity: isLoadingMore ? 0.6 : 1,
                }}
              >
                {isLoadingMore ? "Loading..." : "Load older commentary ↓"}
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
//  MAIN MatchDetail component — poore match ka page manage karta hai
// ══════════════════════════════════════════════════════════════════════════════

const TABS = ["Info", "Live", "Squads", "Points Table", "Graphs", "Overs", "Highlights", "Full Commentary", "News"];

function MatchDetail({ match, onBack, onPlayerClick }) {
  // upcoming match hai to default tab "Squads" warna "Live"
  const isUpcoming = ["preview", "upcoming"].some(s => match?.matchInfo?.state?.toLowerCase().includes(s));
  const [tab, setTab] = useState(isUpcoming ? "Squads" : "Live");
  const [detail, setDetail] = useState(null);
  const [liveData, setLiveData] = useState(null);
  const [scorecardInnings, setScorecardInnings] = useState([]);
  const [loading, setLoading] = useState(true);

  const matchId = match?.matchInfo?.matchId;
  const mi = match?.matchInfo || {};

  useEffect(() => {
    if (!matchId) return;

    // match detail fetch karo
    fetch(`http://127.0.0.1:5000/match/${matchId}`)
      .then(r => r.json()).then(d => setDetail(d))
      .catch(console.error).finally(() => setLoading(false));

    // scorecard fetch karo taaki commentary pagination ke liye inngsId mil sake
    fetch(`http://127.0.0.1:5000/match/${matchId}/scorecard?t=${Date.now()}`)
      .then(r => r.json())
      .then(d => setScorecardInnings(d?.scoreCard || d?.scorecard || []))
      .catch(console.error);

    // commentary fetch karo aur live data update karo
    const fetchComm = () =>
      fetch(`http://127.0.0.1:5000/match/${matchId}/commentary`)
        .then(r => r.json())
        .then(d => setLiveData(prev => {
          const newItems = d.comwrapper || [];
          if (!prev || !prev.commData) return { commData: newItems, miniscore: d.miniscore || null };

          // nayi aur purani commentary merge karo — duplicates avoid karo
          const map = new Map();
          prev.commData.forEach(it => {
            const ts = (it.commentary || it).timestamp;
            if (ts) map.set(ts, it);
          });
          newItems.forEach(it => {
            const ts = (it.commentary || it).timestamp;
            if (ts) map.set(ts, it);
          });
          const merged = Array.from(map.values()).sort((a, b) => {
            const tsa = (a.commentary || a).timestamp || 0;
            const tsb = (b.commentary || b).timestamp || 0;
            return tsb - tsa;
          });

          return { commData: merged, miniscore: d.miniscore || null };
        }))
        .catch(console.error);

    fetchComm();
    // har 70 second mein commentary auto refresh karo
    const t = setInterval(fetchComm, 70000);
    return () => clearInterval(t);
  }, [matchId]);

  const data = detail || {};
  const team1 = data.team1 || { teamname: mi.team1?.teamName, teamsname: mi.team1?.teamSName };
  const team2 = data.team2 || { teamname: mi.team2?.teamName, teamsname: mi.team2?.teamSName };
  const seriesname = data.seriesname || mi.seriesName || "—";

  // seriesId har jagah se dhundhke nikalo — multiple possible locations
  const seriesId = (() => {
    const candidates = [
      data?.seriesId,
      data?.seriesid,
      data?.matchInfo?.seriesId,
      data?.matchInfo?.seriesid,
      data?.matchHeader?.seriesId,
      data?.matchHeader?.seriesid,
      mi?.seriesId,
      mi?.seriesid,
      match?.matchInfo?.seriesId,
      match?.matchInfo?.seriesid,
    ];
    for (const c of candidates) {
      const s = String(c ?? "").trim();
      // valid ID milte hi return karo
      if (s && s !== "0" && s !== "undefined" && s !== "null") return s;
    }
    return "";
  })();

  const state = liveData?.miniscore?.custstatus || data.state || mi.state || "";

  // score live miniscore se lene ki koshish, nahi to match list se
  const msArray = liveData?.miniscore?.inningsscores?.inningsscore;
  let s1 = match?.matchScore?.team1Score?.inngs1;
  let s2 = match?.matchScore?.team2Score?.inngs1;
  if (msArray) {
    s1 = msArray.find(i => i.batteamshortname === team1.teamsname) || null;
    s2 = msArray.find(i => i.batteamshortname === team2.teamsname) || null;
  }

  // state chip ka color — live purple, delay yellow, baaki grey
  const stateColor = state.toLowerCase().includes("live") || state.toLowerCase().includes("inning")
    ? "#b026ff"
    : state.toLowerCase().includes("delay") || state.toLowerCase().includes("toss")
      ? "#ffc800"
      : "#888";

  return (
    <div className="md-wrapper">
      <div className="animated-bg" />
      <div className="watermark-layer">🏏</div>
      <div className="md-container">
        <button className="md-back-btn" onClick={onBack}>← Back to Matches</button>

        {/* hero section — team names, series info, venue */}
        <div className="md-hero">
          <div className="md-state-chip" style={{ background: `${stateColor}22`, color: stateColor, borderColor: stateColor }}>{state || "—"}</div>
          <h1 className="md-hero-title">{team1.teamname} <span className="md-hero-vs">vs</span> {team2.teamname}</h1>
          <div className="md-hero-sub">{mi.matchDesc} · {mi.matchFormat || data.matchformat} · {seriesname}</div>
          {data.venueinfo && <div className="md-hero-venue">📍 {data.venueinfo.ground}, {data.venueinfo.city}</div>}
        </div>

        {/* score strip — dono teams ke scores ek line mein */}
        <div className="md-score-strip">
          <div className="md-strip-team">
            <span className="md-strip-abbr">{team1.teamsname}</span>
            <span className="md-strip-name">{team1.teamname}</span>
          </div>
          <div className="md-strip-score">{s1 ? `${s1.runs}/${s1.wickets}` : "—"}</div>
          <div className="md-strip-divider">VS</div>
          <div className="md-strip-score right">{s2 ? `${s2.runs}/${s2.wickets}` : "—"}</div>
          <div className="md-strip-team right">
            <span className="md-strip-name">{team2.teamname}</span>
            <span className="md-strip-abbr">{team2.teamsname}</span>
          </div>
        </div>

        {/* horizontally scrollable tab bar */}
        <div className="md-tabs" style={{ overflowX: "auto", scrollbarWidth: "none" }}>
          {TABS.map(t => (
            <button key={t} className={`md-tab-btn ${tab === t ? "active" : ""}`} onClick={() => setTab(t)}>{t}</button>
          ))}
        </div>

        {loading ? (
          <div className="lm-loading" style={{ marginTop: 40 }}><div className="spinner" /><span>Loading match details...</span></div>
        ) : (
          <>
            {tab === "Live" && <LiveTab data={data} matchFromList={match} liveData={liveData} setLiveData={setLiveData} matchId={matchId} onPlayerClick={onPlayerClick} />}
            {tab === "Info" && <InfoTab data={data} />}
            {tab === "Squads" && <SquadsTab matchId={matchId} matchState={state} />}
            {tab === "Points Table" && <PointsTableTab seriesId={seriesId} />}
            {tab === "Graphs" && <GraphsTab matchId={matchId} />}
            {tab === "Full Commentary" && (
              <FullCommentaryTab matchId={matchId} innings={scorecardInnings} />
            )}
            {/* ye tabs abhi implement nahi hue */}
            {["Overs", "Highlights", "News"].includes(tab) && (
              <div className="md-tab-content"><div className="md-empty">This tab is coming soon.</div></div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default MatchDetail;