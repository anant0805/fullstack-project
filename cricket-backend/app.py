from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
from werkzeug.security import generate_password_hash, check_password_hash
from pymongo import MongoClient
import requests
import os
import random
import string
import time
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import re

load_dotenv(dotenv_path=os.path.join(os.path.dirname(__file__), '.env'))

app = Flask(__name__)
CORS(app)

client     = MongoClient(os.environ.get("MONGO_URI"))
db         = client["cricket_app"]
users_col  = db["users"]

otp_store = {}
api_cache = {}

CRICBUZZ_HOST = "cricbuzz-cricket.p.rapidapi.com"
CRICBUZZ_BASE = "https://cricbuzz-cricket.p.rapidapi.com"

def cricbuzz_headers():
    return {
        "X-RapidAPI-Key":  os.environ.get("RAPID_API_KEY"),
        "X-RapidAPI-Host": CRICBUZZ_HOST
    }

def fetch_with_cache(url, headers, ttl_seconds):
    now = time.time()
    if url in api_cache:
        item = api_cache[url]
        if now < item["expires"]:
            print(f"📦 [CACHE HIT] {url}")
            return item["data"]
    print(f"🚀 [API FETCH] {url}")
    try:
        response = requests.get(url, headers=headers)
        if response.status_code == 200:
            data = response.json()
            api_cache[url] = {"data": data, "expires": now + ttl_seconds}
            return data
        else:
            # API fail hua toh stale cache hi sahi — kuch nahi se better
            if url in api_cache:
                return api_cache[url]["data"]
            return {"message": "Cricbuzz API error", "status": "failure", "code": response.status_code}
    except Exception as e:
        print(f"🔥 [API ERROR] {e}")
        if url in api_cache:
            return api_cache[url]["data"]
        return {"message": str(e), "status": "failure"}

GMAIL_USER     = os.environ.get("GMAIL_USER")
GMAIL_PASSWORD = os.environ.get("GMAIL_APP_PASSWORD")

CRICKET_WORDS = [
    "FastBowler","SixHitter","WicketKeeper","SpinKing","OpeningBat",
    "SlipFielder","CoverDrive","SquareCut","NoblePacer","LegBreak",
    "SwingBowler","PullShot","HookShot","FlipperBall","StickyWicket"
]

def generate_username():
    return f"{random.choice(CRICKET_WORDS)}_{random.randint(1000,9999)}"

def generate_password(length=10):
    # letters + digits + special chars ka mix — sab character sets ek string mein concatenate karke pool banaya
    return "".join(random.choices(string.ascii_letters + string.digits + "!@#$", k=length))

def generate_otp():
    return str(random.randint(100000, 999999))

def send_email_otp(to_email, otp, subject="Your Cricket App OTP"):
    msg = MIMEMultipart()
    msg["From"]    = GMAIL_USER
    msg["To"]      = to_email
    msg["Subject"] = subject
    msg.attach(MIMEText(f"Hi!\n\nYour OTP is: {otp}\n\nValid for 10 minutes.\n\n– Cricket App", "plain"))
    # Port 587 + starttls = TLS encryption; port 465 hota toh SMTP_SSL use karte
    with smtplib.SMTP("smtp.gmail.com", 587) as server:
        server.starttls()
        server.login(GMAIL_USER, GMAIL_PASSWORD)
        server.sendmail(GMAIL_USER, to_email, msg.as_string())

def unique_username():
    # Collision extremely rare hai but loop isliye hai ki agar ho toh infinite loop na ban jaye
    for _ in range(20):
        uname = generate_username()
        if not users_col.find_one({"username": uname}):
            return uname
    raise Exception("Could not generate unique username")


@app.route("/auth/google", methods=["POST"])
def auth_google():
    try:
        data  = request.get_json()
        email = data.get("email","").strip()
        if not email: return jsonify({"message":"Email required"}),400
        otp = generate_otp()
        otp_store[email] = {"otp":otp,"expires":time.time()+600}
        send_email_otp(email, otp)
        return jsonify({"message":"OTP sent to your email"}),200
    except Exception as e:
        return jsonify({"message":str(e)}),500

@app.route("/auth/send-otp/phone", methods=["POST"])
def send_phone_otp():
    try:
        data  = request.get_json()
        phone = data.get("phone","").strip()
        if not phone: return jsonify({"message":"Phone required"}),400
        otp = generate_otp()
        otp_store[phone] = {"otp":otp,"expires":time.time()+600}
        # SMS service integrate nahi hai — sirf console par print ho raha hai dev ke liye
        print(f"\n📱 OTP for {phone}: {otp}\n", flush=True)
        return jsonify({"message":"OTP sent","dev_otp":otp}),200
    except Exception as e:
        return jsonify({"message":str(e)}),500

@app.route("/auth/verify-otp", methods=["POST"])
def verify_otp():
    try:
        data       = request.get_json()
        identifier = data.get("identifier","").strip()
        otp        = data.get("otp","").strip()
        # keep=True tab use hota hai jab OTP verify karne ke baad agle step mein bhi us OTP session ki zaroorat ho
        # (e.g. signup flow mein: pehle verify karo, phir account banao — dono alag requests hain)
        keep       = data.get("keep", False)
        stored     = otp_store.get(identifier)
        if not stored: return jsonify({"message":"OTP not found"}),400
        if time.time() > stored["expires"]:
            del otp_store[identifier]
            return jsonify({"message":"OTP expired"}),400
        if stored["otp"] != otp: return jsonify({"message":"Incorrect OTP"}),400
        if not keep: del otp_store[identifier]
        return jsonify({"message":"Verified","success":True}),200
    except Exception as e:
        return jsonify({"message":str(e)}),500

@app.route("/signup/otp-complete", methods=["POST"])
def signup_otp_complete():
    try:
        data       = request.get_json()
        identifier = data.get("identifier","").strip()
        id_type    = data.get("type","email")
        if not identifier: return jsonify({"message":"Identifier required"}),400
        user = users_col.find_one({"contact":identifier})
        if user:
            # Same contact se dobara signup kiya toh naya account mat banao — seedha login kar do
            return jsonify({
                "message": "Login successful",
                "already_exists": True,
                "username": user["username"],
                "contact": user.get("contact"),
                "contact_type": user.get("contact_type")
            }), 200
        username = unique_username()
        plain    = generate_password()
        users_col.insert_one({
            "username":username,
            "password_hash":generate_password_hash(plain),
            "contact":identifier,
            "contact_type":id_type,
            "created_at":time.time()
        })
        # Plain password sirf yahan ek baar return hota hai — user isko save kare
        # Baad mein yeh retrieve nahi ho sakta kyunki hum sirf hash store karte hain
        return jsonify({"message":"Account created","username":username,"password":plain}),201
    except Exception as e:
        return jsonify({"message":str(e)}),500

@app.route("/login", methods=["POST"])
def login():
    try:
        data     = request.get_json()
        username = data.get("username","").strip()
        password = data.get("password","").strip()
        if not username or not password: return jsonify({"message":"Username and password required"}),400
        # $or query — username se bhi login ho sake aur email/phone se bhi
        user = users_col.find_one({"$or":[{"username":username},{"contact":username}]})
        if not user: return jsonify({"message":"User not found"}),404
        if not check_password_hash(user["password_hash"], password): return jsonify({"message":"Incorrect password"}),401
        return jsonify({"message":"Login successful","username":user["username"],
                        "contact":user.get("contact"),"contact_type":user.get("contact_type")}),200
    except Exception as e:
        return jsonify({"message":"Server error"}),500

@app.route("/user/<username>", methods=["GET"])
def get_user(username):
    try:
        # Projection mein 0 = field response mein mat bhejo — password_hash aur _id sensitive hain
        user = users_col.find_one({"username":username},{"password_hash":0,"_id":0})
        if not user: return jsonify({"message":"User not found"}),404
        return jsonify(user),200
    except Exception as e:
        return jsonify({"message":str(e)}),500

@app.route("/profile/update-username", methods=["POST"])
def update_username():
    try:
        data = request.get_json()
        old  = data.get("username","").strip()
        new  = data.get("new_username","").strip()
        if not old or not new: return jsonify({"message":"Both fields required"}),400
        if len(new)<3: return jsonify({"message":"Min 3 chars"}),400
        if users_col.find_one({"username":new}): return jsonify({"message":"Username taken"}),400
        r = users_col.update_one({"username":old},{"$set":{"username":new}})
        if r.matched_count==0: return jsonify({"message":"User not found"}),404
        return jsonify({"message":"Updated","new_username":new}),200
    except Exception as e:
        return jsonify({"message":str(e)}),500

@app.route("/profile/send-change-password-otp", methods=["POST"])
def send_change_password_otp():
    try:
        data     = request.get_json()
        username = data.get("username","").strip()
        user     = users_col.find_one({"username":username})
        if not user: return jsonify({"message":"User not found"}),404
        contact      = user.get("contact")
        contact_type = user.get("contact_type")
        username     = user.get("username")
        if not contact: return jsonify({"message":"No contact info"}),400
        # "pwd_change:" prefix isliye taaki yeh OTP general login OTP ke saath clash na kare otp_store mein
        key = f"pwd_change:{username}"
        otp = generate_otp()
        otp_store[key] = {"otp":otp,"expires":time.time()+600}
        if contact_type=="email":
            send_email_otp(contact,otp,subject="Cricket App — Password Change OTP")
            return jsonify({"message":f"OTP sent to {contact}"}),200
        print(f"\n📱 PWD CHANGE OTP {contact}: {otp}\n",flush=True)
        return jsonify({"message":"OTP sent","dev_otp":otp}),200
    except Exception as e:
        return jsonify({"message":str(e)}),500

@app.route("/profile/verify-and-change-password", methods=["POST"])
def verify_and_change_password():
    try:
        data     = request.get_json()
        username = data.get("username","").strip()
        otp      = data.get("otp","").strip()
        new_pwd  = data.get("new_password","").strip()
        if not all([username,otp,new_pwd]): return jsonify({"message":"All fields required"}),400
        if len(new_pwd)<6: return jsonify({"message":"Min 6 chars"}),400
        key    = f"pwd_change:{username}"
        stored = otp_store.get(key)
        if not stored: return jsonify({"message":"OTP not found"}),400
        if time.time()>stored["expires"]:
            del otp_store[key]; return jsonify({"message":"OTP expired"}),400
        if stored["otp"]!=otp: return jsonify({"message":"Incorrect OTP"}),400
        del otp_store[key]
        users_col.update_one({"username":username},{"$set":{"password_hash":generate_password_hash(new_pwd)}})
        return jsonify({"message":"Password changed"}),200
    except Exception as e:
        return jsonify({"message":str(e)}),500

@app.route("/auth/forgot-password/send-otp", methods=["POST"])
def forgot_password_send_otp():
    try:
        data       = request.get_json()
        identifier = data.get("identifier","").strip()
        if not identifier: return jsonify({"message":"Identifier required"}),400
        user = users_col.find_one({"$or":[{"username":identifier},{"contact":identifier}]})
        if not user: return jsonify({"message":"No account found"}),404
        contact      = user.get("contact")
        contact_type = user.get("contact_type")
        username     = user.get("username")
        if not contact: return jsonify({"message":"No contact linked"}),400
        # Alag prefix — "forgot_pwd:" — taaki change-password flow ke OTPs se alag rahe
        key = f"forgot_pwd:{username}"
        otp = generate_otp()
        otp_store[key] = {"otp":otp,"expires":time.time()+600}
        if contact_type=="email":
            send_email_otp(contact,otp,subject="Cricket App — Password Reset OTP")
            # Username bhi return kiya — frontend ko next step (reset) mein username chahiye hoga
            return jsonify({"message":f"OTP sent to {contact}","username":username}),200
        print(f"\n📱 FORGOT OTP {contact}: {otp}\n",flush=True)
        return jsonify({"message":"OTP sent","username":username,"dev_otp":otp}),200
    except Exception as e:
        return jsonify({"message":str(e)}),500

@app.route("/auth/forgot-password/reset", methods=["POST"])
def forgot_password_reset():
    try:
        data     = request.get_json()
        username = data.get("username","").strip()
        otp      = data.get("otp","").strip()
        new_pwd  = data.get("new_password","").strip()
        if not all([username,otp,new_pwd]): return jsonify({"message":"All fields required"}),400
        if len(new_pwd)<6: return jsonify({"message":"Min 6 chars"}),400
        key    = f"forgot_pwd:{username}"
        stored = otp_store.get(key)
        if not stored: return jsonify({"message":"OTP not found"}),400
        if time.time()>stored["expires"]:
            del otp_store[key]; return jsonify({"message":"OTP expired"}),400
        if stored["otp"]!=otp: return jsonify({"message":"Incorrect OTP"}),400
        del otp_store[key]
        users_col.update_one({"username":username},{"$set":{"password_hash":generate_password_hash(new_pwd)}})
        return jsonify({"message":"Password reset successful"}),200
    except Exception as e:
        return jsonify({"message":str(e)}),500



def get_match_type(match_info):
    series = (match_info.get("seriesName") or "").lower()
    fmt    = (match_info.get("matchFormat") or "").lower()
    if "women" in series: return "Women"
    if match_info.get("isInternational") or fmt in ["test","odi","t20i"]: return "International"
    if any(k in series for k in ["ipl","premier league","league","bbl","cpl","psl","sa20","lpl","t20 blast"]): return "League"
    return "Domestic"

def normalize_cricbuzz_match(item):
    mi = item.get("matchInfo",{})
    ms = item.get("matchScore",{})
    return {"matchInfo":mi,"matchScore":ms,"matchType":get_match_type(mi)}

def _extract_matches_from_raw(raw):
    """ typeMatches > seriesMatches > seriesAdWrapper > matches"""
    matches = []
    for tg in raw.get("typeMatches",[]):
        for sw in tg.get("seriesMatches",[]):
            # Kabhi seriesAdWrapper hota hai kabhi directly data milta hai — dono handle karo
            sc = sw.get("seriesAdWrapper") or sw
            for m in sc.get("matches",[]): matches.append(normalize_cricbuzz_match(m))
    return matches

@app.route("/matches/live", methods=["GET"])
def get_live_matches():
    raw = fetch_with_cache(f"{CRICBUZZ_BASE}/matches/v1/live", cricbuzz_headers(), 15)
    return jsonify({"matches": _extract_matches_from_raw(raw)})

@app.route("/matches/recent", methods=["GET"])
def get_recent_matches():
    raw = fetch_with_cache(f"{CRICBUZZ_BASE}/matches/v1/recent", cricbuzz_headers(), 120)
    return jsonify({"matches": _extract_matches_from_raw(raw)})

@app.route("/matches/upcoming", methods=["GET"])
def get_upcoming_matches():
    raw = fetch_with_cache(f"{CRICBUZZ_BASE}/matches/v1/upcoming", cricbuzz_headers(), 300)
    return jsonify({"matches": _extract_matches_from_raw(raw)})

@app.route("/match/<match_id>", methods=["GET"])
def get_match_detail(match_id):
    url = f"{CRICBUZZ_BASE}/mcenter/v1/{match_id}"
    raw = fetch_with_cache(url, cricbuzz_headers(), 30)
    if isinstance(raw, dict):
        mh = raw.get("matchInfo", raw.get("matchHeader", {}))
        # Cricbuzz kabhi kabhi seriesId sirf matchHeader ke andar deta hai top-level pe nahi —
        # frontend ke liye isse hoist karo taaki har jagah raw.seriesId kaam kare
        if isinstance(mh, dict) and "seriesId" not in raw:
            raw = dict(raw)
            raw["seriesId"] = str(mh.get("seriesId", ""))
    return jsonify(raw)

@app.route("/match/<match_id>/scorecard", methods=["GET"])
def get_match_scorecard(match_id):
    url = f"{CRICBUZZ_BASE}/mcenter/v1/{match_id}/hscard"
    return jsonify(fetch_with_cache(url, cricbuzz_headers(), 10))

@app.route("/match/<match_id>/commentary", methods=["GET"])
def get_match_commentary(match_id):
    url = f"{CRICBUZZ_BASE}/mcenter/v1/{match_id}/comm"
    return jsonify(fetch_with_cache(url, cricbuzz_headers(), 15))

@app.route("/match/<match_id>/leanback", methods=["GET"])
def get_match_leanback(match_id):
    url = f"{CRICBUZZ_BASE}/mcenter/v1/{match_id}/leanback"
    return jsonify(fetch_with_cache(url, cricbuzz_headers(), 15))

@app.route("/match/<match_id>/overs", methods=["GET"])
def get_match_overs(match_id):
    url = f"{CRICBUZZ_BASE}/mcenter/v1/{match_id}/overs"
    raw = fetch_with_cache(url, cricbuzz_headers(), 30)
    print(f"🔍 RAW OVERS for {match_id}:", str(raw)[:500])
    return jsonify(raw)

@app.route("/match/<match_id>/squads", methods=["GET"])
def get_match_squads(match_id):
    url = f"{CRICBUZZ_BASE}/mcenter/v1/{match_id}/squads"
    return jsonify(fetch_with_cache(url, cricbuzz_headers(), 300))


# Cricbuzz par dedicated /squads endpoint available nahi hai is API tier mein.
# Workaround: scorecard (hscard) se batsman + bowler lists extract karke Playing XI reconstruct karte hain.
# Limitation: bench players nahi milte — sirf jo khele woh milte hain.
@app.route("/match/<match_id>/squads/clean", methods=["GET"])
def get_match_squads_clean(match_id):
    sc_url = f"{CRICBUZZ_BASE}/mcenter/v1/{match_id}/hscard"
    sc_raw = fetch_with_cache(sc_url, cricbuzz_headers(), 60)
    print(f"🔍 SQUADS-FROM-SCORECARD for {match_id}: keys={list(sc_raw.keys()) if isinstance(sc_raw, dict) else 'N/A'}")

    md_url = f"{CRICBUZZ_BASE}/mcenter/v1/{match_id}"
    md_raw = fetch_with_cache(md_url, cricbuzz_headers(), 60)

    # API response mein key "scorecard" ya "scoreCard" dono ho sakti hai — dono try karo
    innings = sc_raw.get("scorecard", sc_raw.get("scoreCard", []))

    if not innings:
        return jsonify({"success": False, "squads": [], "matchId": match_id})

    team1_info = md_raw.get("team1", {})
    team2_info = md_raw.get("team2", {})

    teams = {}

    for inn in innings:
        bat_team  = inn.get("batteamname", "")
        bat_sname = inn.get("batteamsname", "")

        if bat_sname not in teams:
            teams[bat_sname] = {"teamName": bat_team, "teamSName": bat_sname, "players": {}}

        batsmen  = inn.get("batsman", {})
        bat_list = list(batsmen.values()) if isinstance(batsmen, dict) else batsmen
        for b in bat_list:
            pid = str(b.get("id", ""))
            if pid and pid not in teams[bat_sname]["players"]:
                # "IN" value = impact substitute ke roop mein maidan mein aaya — original XI ka hissa nahi tha
                is_impact = (b.get("playingxichange", "") or "").upper() == "IN"
                teams[bat_sname]["players"][pid] = {
                    "id": pid,
                    "name": b.get("name", b.get("nickname", "Unknown")),
                    "role": "",
                    "isCaptain": bool(b.get("iscaptain", False)),
                    "isKeeper":  bool(b.get("iskeeper", False)),
                    "isImpact":  is_impact,
                }

        bowlers   = inn.get("bowler", {})
        bowl_list = list(bowlers.values()) if isinstance(bowlers, dict) else bowlers

        # Bowling team = dusri team; match detail se short name aur full name dono chahiye
        bowl_sname = ""
        if bat_sname == team1_info.get("teamsname"):
            bowl_sname = team2_info.get("teamsname", "")
            bowl_name  = team2_info.get("teamname", "")
        elif bat_sname == team2_info.get("teamsname"):
            bowl_sname = team1_info.get("teamsname", "")
            bowl_name  = team1_info.get("teamname", "")
        else:
            # Short names match nahi kiye — fallback: jo team batting nahi kar rahi woh bowling team hai
            for t in [team1_info, team2_info]:
                if t.get("teamsname") != bat_sname:
                    bowl_sname = t.get("teamsname", "")
                    bowl_name  = t.get("teamname", "")
                    break

        if bowl_sname and bowl_sname not in teams:
            teams[bowl_sname] = {"teamName": bowl_name, "teamSName": bowl_sname, "players": {}}

        if bowl_sname:
            for b in bowl_list:
                pid = str(b.get("id", ""))
                if pid and pid not in teams[bowl_sname]["players"]:
                    is_impact = (b.get("playingxichange", "") or "").upper() == "IN"
                    teams[bowl_sname]["players"][pid] = {
                        "id": pid,
                        "name": b.get("name", b.get("nickname", "Unknown")),
                        "role": "",
                        "isCaptain": bool(b.get("iscaptain", False)),
                        "isKeeper":  bool(b.get("iskeeper", False)),
                        "isImpact":  is_impact,
                    }

    squads = []
    for sname, team_data in teams.items():
        all_players  = list(team_data["players"].values())
        playing11    = [p for p in all_players if not p.get("isImpact")]
        impact_subs  = [p for p in all_players if p.get("isImpact")]
        squads.append({
            "teamName":   team_data["teamName"],
            "teamSName":  team_data["teamSName"],
            "playing11":  playing11,
            "impactSubs": impact_subs,
            "bench":      [],  # scorecard se bench nahi milta
        })

    return jsonify({"success": bool(squads), "matchId": match_id, "squads": squads[:2]})


@app.route("/teams/<category>", methods=["GET"])
def get_teams(category):
    url = f"{CRICBUZZ_BASE}/teams/v1/{category}"
    return jsonify(fetch_with_cache(url, cricbuzz_headers(), 3600))

@app.route("/series/list/<category>", methods=["GET"])
def get_series_list(category):
    url = f"{CRICBUZZ_BASE}/series/v1/{category}"
    return jsonify(fetch_with_cache(url, cricbuzz_headers(), 3600))

@app.route("/series/<series_id>", methods=["GET"])
def get_series_detail(series_id):
    url = f"{CRICBUZZ_BASE}/series/v1/{series_id}"
    return jsonify(fetch_with_cache(url, cricbuzz_headers(), 3600))

@app.route("/series/<series_id>/points-table", methods=["GET"])
def get_points_table(series_id):
    url  = f"{CRICBUZZ_BASE}/stats/v1/series/{series_id}/points-table"
    data = fetch_with_cache(url, cricbuzz_headers(), 300)
    print(f"🔍 POINTS TABLE series={series_id}: keys={list(data.keys()) if isinstance(data,dict) else type(data)}")
    if isinstance(data, dict):
        for group in data.get("pointsTable", []):
            for row in group.get("pointsTableInfo", []):
                played = row.get("matchesPlayed", 0) or 0
                won    = row.get("matchesWon", 0) or 0
                nr     = row.get("matchesNR") or 0
                # Agar teamName sirf 2-3 letter abbreviation hai toh full naam use karo, abbreviation alag field mein bachao
                if row.get("teamFullName") and len(row.get("teamName", "")) <= 5:
                    row["teamShortName"] = row.get("teamName", "")
                    row["teamName"]      = row["teamFullName"]
                # Cricbuzz kabhi matchesLost field nahi deta — khud calculate karo
                if row.get("matchesLost") is None:
                    row["matchesLost"] = played - won - nr
                if row.get("matchesNR") is None:
                    row["matchesNR"] = 0
    return jsonify(data)

@app.route("/player/<player_id>", methods=["GET"])
def get_player(player_id):
    url = f"{CRICBUZZ_BASE}/stats/v1/player/{player_id}"
    return jsonify(fetch_with_cache(url, cricbuzz_headers(), 3600))

@app.route("/player/<player_id>/batting", methods=["GET"])
def get_player_batting(player_id):
    url = f"{CRICBUZZ_BASE}/stats/v1/player/{player_id}/batting"
    return jsonify(fetch_with_cache(url, cricbuzz_headers(), 3600))

@app.route("/player/<player_id>/bowling", methods=["GET"])
def get_player_bowling(player_id):
    url = f"{CRICBUZZ_BASE}/stats/v1/player/{player_id}/bowling"
    return jsonify(fetch_with_cache(url, cricbuzz_headers(), 3600))

@app.route("/search/players", methods=["GET"])
def search_players():
    q = request.args.get("q","").strip()
    if not q: return jsonify({"message":"Provide ?q=<name>"}),400
    url = f"{CRICBUZZ_BASE}/stats/v1/player/search?plrN={q}"
    return jsonify(fetch_with_cache(url, cricbuzz_headers(), 300))

@app.route("/schedules/<category>", methods=["GET"])
def get_schedules(category):
    url = f"{CRICBUZZ_BASE}/schedule/v1/{category}"
    return jsonify(fetch_with_cache(url, cricbuzz_headers(), 600))

@app.route("/rankings/<category>", methods=["GET"])
def get_rankings(category):
    fmt = request.args.get("formatType", "odi").lower()
    url = f"{CRICBUZZ_BASE}/stats/v1/rankings/{category}?formatType={fmt}"
    return jsonify(fetch_with_cache(url, cricbuzz_headers(), 3600))

@app.route("/check")
def check():
    return "OK"

@app.route("/debug-cricbuzz")
def debug_cricbuzz():
    path = request.args.get("path")
    if not path: return jsonify({"message":"Provide ?path=<endpoint>"}),400
    resp = requests.get(f"{CRICBUZZ_BASE}/{path}", headers=cricbuzz_headers())
    return jsonify(resp.json())

@app.route("/match/<match_id>/commentary/innings/<int:inngs_id>", methods=["GET"])
def get_innings_commentary(match_id, inngs_id):
    last_updated = request.args.get("lastUpdated", "")
    url = f"{CRICBUZZ_BASE}/mcenter/v1/{match_id}/comm?inningsId={inngs_id}&commentaryType=ALL"
    # lastTimestamp parameter se sirf naya commentary fetch hota hai — poora data dobara nahi aata (incremental polling)
    if last_updated:
        url += f"&lastTimestamp={last_updated}"
    return jsonify(fetch_with_cache(url, cricbuzz_headers(), 15))

@app.route("/search/music")
def search_music():
    query = request.args.get("q", "")
    if not query:
        return jsonify({"error": "No query provided"}), 400

    url         = "https://spotify81.p.rapidapi.com/search"
    querystring = {"q": query, "type": "multi", "offset": "0", "limit": "5"}
    headers     = {
        "X-RapidAPI-Key":  os.environ.get("RAPID_API_KEY"),
        "X-RapidAPI-Host": "spotify81.p.rapidapi.com"
    }

    try:
        r = requests.get(url, headers=headers, params=querystring, timeout=10)
        if r.status_code != 200:
            return jsonify({"error": f"API returned {r.status_code}", "details": r.text}), r.status_code
        data   = r.json()
        tracks = []
        t_list = data.get("tracks", {}).get("items", [])
        for item in t_list:
            d        = item.get("data", {})
            t_id     = d.get("id")
            t_name   = d.get("name", "Unknown Track")
            # Nested path: artists > items[0] > profile > name
            t_artist = d.get("artists", {}).get("items", [{}])[0].get("profile", {}).get("name", "Unknown Artist")
            # Album art ka pehla (largest) source URL lo
            t_art    = d.get("albumOfTrack", {}).get("coverArt", {}).get("sources", [{}])[0].get("url", "")
            if t_id:
                tracks.append({"id": t_id, "name": f"{t_name} - {t_artist}", "image": t_art})
        return jsonify({"tracks": tracks})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route("/search/youtube")
def search_youtube():
    query = request.args.get("q", "")
    if not query:
        return jsonify({"error": "No query"}), 400
    try:
        # YouTube directly scrape nahi karne deta — DuckDuckGo Lite se YouTube results nikaalte hain
        # site:youtube.com filter se sirf YouTube links aate hain result mein
        url     = "https://lite.duckduckgo.com/lite/"
        headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}
        data    = {"q": f'site:youtube.com "{query}"'}
        r       = requests.post(url, headers=headers, data=data, timeout=5)
        # v= ke baad exactly 11 characters = YouTube video ID format
        vids = re.findall(r'v=([a-zA-Z0-9_-]{11})', r.text)
        if vids:
            return jsonify({"videoId": vids[0]})
        return jsonify({"error": "Not found"}), 404
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == "__main__":
    app.run(debug=True, port=5000)