#!/usr/bin/env python3
"""Generates the GoRoute datasets (cities, bus timetables, cab fleets, bike rentals).
Run:  python3 tools/gen_data.py      (deterministic - same output every time)"""
import json, math, os, random

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "data")

CITIES = [
 ("Mumbai","Maharashtra",19.076,72.878),("Delhi","Delhi",28.614,77.209),("Bengaluru","Karnataka",12.972,77.594),
 ("Hyderabad","Telangana",17.385,78.487),("Chennai","Tamil Nadu",13.083,80.271),("Kolkata","West Bengal",22.573,88.364),
 ("Pune","Maharashtra",18.520,73.857),("Ahmedabad","Gujarat",23.023,72.572),("Jaipur","Rajasthan",26.912,75.787),
 ("Lucknow","Uttar Pradesh",26.847,80.947),("Surat","Gujarat",21.170,72.831),("Kanpur","Uttar Pradesh",26.449,80.332),
 ("Nagpur","Maharashtra",21.146,79.088),("Indore","Madhya Pradesh",22.720,75.858),("Bhopal","Madhya Pradesh",23.259,77.413),
 ("Visakhapatnam","Andhra Pradesh",17.687,83.219),("Patna","Bihar",25.594,85.138),("Vadodara","Gujarat",22.307,73.181),
 ("Ludhiana","Punjab",30.901,75.857),("Agra","Uttar Pradesh",27.177,78.008),("Nashik","Maharashtra",19.998,73.790),
 ("Vijayawada","Andhra Pradesh",16.506,80.648),("Coimbatore","Tamil Nadu",11.017,76.956),("Kochi","Kerala",9.931,76.267),
 ("Thiruvananthapuram","Kerala",8.524,76.937),("Chandigarh","Chandigarh",30.733,76.779),("Guwahati","Assam",26.144,91.736),
 ("Bhubaneswar","Odisha",20.296,85.824),("Ranchi","Jharkhand",23.344,85.310),("Raipur","Chhattisgarh",21.251,81.630),
 ("Dehradun","Uttarakhand",30.316,78.032),("Amritsar","Punjab",31.634,74.873),("Jodhpur","Rajasthan",26.238,73.024),
 ("Udaipur","Rajasthan",24.585,73.712),("Varanasi","Uttar Pradesh",25.317,82.974),("Madurai","Tamil Nadu",9.925,78.120),
 ("Mysuru","Karnataka",12.296,76.639),("Mangaluru","Karnataka",12.914,74.856),("Goa","Goa",15.491,73.828),
 ("Tirupati","Andhra Pradesh",13.629,79.419),("Anantapur","Andhra Pradesh",14.681,77.600),("Kurnool","Andhra Pradesh",15.829,78.037),
 ("Warangal","Telangana",17.969,79.594),("Rajkot","Gujarat",22.304,70.802),("Jabalpur","Madhya Pradesh",23.182,79.987),
 ("Gwalior","Madhya Pradesh",26.218,78.182),("Shimla","Himachal Pradesh",31.105,77.173),("Srinagar","Jammu & Kashmir",34.084,74.797),
 ("Jammu","Jammu & Kashmir",32.727,74.857),("Prayagraj","Uttar Pradesh",25.435,81.846),("Meerut","Uttar Pradesh",28.984,77.706),
 ("Noida","Uttar Pradesh",28.535,77.391),("Gurugram","Haryana",28.459,77.027),("Faridabad","Haryana",28.408,77.317),
 ("Aurangabad","Maharashtra",19.876,75.343),("Solapur","Maharashtra",17.660,75.906),("Kolhapur","Maharashtra",16.705,74.243),
 ("Salem","Tamil Nadu",11.664,78.146),("Tiruchirappalli","Tamil Nadu",10.791,78.705),("Puducherry","Puducherry",11.941,79.808),
]
STATE_CODE = {"Maharashtra":"MH","Delhi":"DL","Karnataka":"KA","Telangana":"TS","Tamil Nadu":"TN","West Bengal":"WB","Gujarat":"GJ",
 "Rajasthan":"RJ","Uttar Pradesh":"UP","Madhya Pradesh":"MP","Andhra Pradesh":"AP","Bihar":"BR","Punjab":"PB","Kerala":"KL",
 "Chandigarh":"CH","Assam":"AS","Odisha":"OD","Jharkhand":"JH","Chhattisgarh":"CG","Uttarakhand":"UK","Goa":"GA",
 "Himachal Pradesh":"HP","Jammu & Kashmir":"JK","Haryana":"HR","Puducherry":"PY"}

def slug(n): return n.lower().replace(" ", "-").replace("&", "and")

def hav(a, b):
    R = 6371.0
    p1, p2 = math.radians(a[2]), math.radians(b[2])
    dp, dl = p2 - p1, math.radians(b[3] - a[3])
    h = math.sin(dp/2)**2 + math.cos(p1)*math.cos(p2)*math.sin(dl/2)**2
    return 2 * R * math.asin(math.sqrt(h)) * 1.22   # road factor

def write(path, var, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write('window.GR_DATA = window.GR_DATA || {};\nwindow.GR_DATA["%s"] = ' % var)
        json.dump(obj, f, indent=2, ensure_ascii=False)
        f.write(";\n")

# ---------- cities ----------
with open(os.path.join(DATA, "cities.js"), "w", encoding="utf-8") as f:
    f.write("window.CITIES = ")
    json.dump([{"name": n, "slug": slug(n), "state": s, "lat": la, "lng": lo} for n, s, la, lo in CITIES], f, indent=1, ensure_ascii=False)
    f.write(";\n")

# ---------- buses ----------
OPERATORS = ["VRL Travels","SRS Travels","Orange Tours","KPN Travels","Neeta Tours","Parveen Travels","IntrCity SmartBus","Zingbus",
 "Kallada Travels","Jabbar Travels","National Travels","Raj Express","Sharma Transports","Greenline","Paulo Travels","Morning Star","Seabird Tourists","Hans Travels"]
TYPES = [("Seater",1.05,44,6),("Sleeper",1.45,36,5),("AC Seater",1.6,40,5),("AC Sleeper",2.0,32,4),("Volvo Multi-Axle AC",2.4,40,4)]
AMEN = ["WiFi","Charging point","Water bottle","Blanket","Reading light","Live tracking","Snacks","Entertainment","Toilet","Emergency exit"]
PLACES = ["Central Bus Stand","Railway Station","Airport Road","Bypass Junction","City Centre","Tech Park Gate"]
SLOTS = [(5,0),(6,30),(8,0),(10,15),(13,0),(15,30),(17,45),(19,0),(20,30),(21,15),(22,0),(22,45),(23,30)]

def hhmm(m): m %= 1440; return "%02d:%02d" % (m // 60, m % 60)

for o in CITIES:
    os_ = slug(o[0]); rnd = random.Random("bus-" + os_); out = {}
    for t in CITIES:
        if t is o: continue
        ts = slug(t[0]); dist = hav(o, t); buses = []
        for i in range(6):
            ty, rate, seats, _ = rnd.choice(TYPES)
            if dist > 700 and ty == "Seater": ty, rate, seats, _ = TYPES[2]
            dep_h, dep_m = rnd.choice(SLOTS if dist > 180 else SLOTS[:10])
            dep = dep_h * 60 + dep_m
            dur = max(80, int(dist / rnd.uniform(44, 58) * 60))
            price = int(round(max(120, dist * rate * rnd.uniform(0.85, 1.2) + 30) / 10.0) * 10)
            buses.append({
                "id": "%s-%s-%d" % (os_, ts, i + 1), "operator": rnd.choice(OPERATORS), "type": ty,
                "dep": hhmm(dep), "arr": hhmm(dep + dur), "dayOffset": (dep + dur) // 1440, "durMin": dur,
                "distKm": int(dist), "price": price, "seats": seats, "occ": rnd.randint(25, 65),
                "rating": round(rnd.uniform(3.6, 4.9), 1), "reviews": rnd.randint(40, 4800),
                "amenities": rnd.sample(AMEN, rnd.randint(3, 5)),
                "boarding": ["%s %s" % (o[0], p) for p in rnd.sample(PLACES, 2)],
                "dropping": ["%s %s" % (t[0], p) for p in rnd.sample(PLACES, 2)],
            })
        out[ts] = buses
    write(os.path.join(DATA, "bus", os_ + ".js"), "bus/" + os_, out)

# ---------- cabs ----------
FIRST = ["Ravi","Suresh","Anil","Mahesh","Imran","Karthik","Vikram","Deepak","Sanjay","Rajesh","Manoj","Arjun","Naveen","Prakash","Sunil","Faisal","Harish","Gopal","Irfan","Balaji","Mohan","Nitin","Pradeep","Yusuf"]
LAST = ["Kumar","Reddy","Singh","Sharma","Khan","Patel","Naidu","Yadav","Das","Iyer","Nair","Verma","Gowda","Rao","Joshi","Mishra","Shaikh","Pillai"]
MODELS = {"Auto":["Bajaj RE","Piaggio Ape"],"Mini":["Maruti WagonR","Tata Tiago","Hyundai Santro","Maruti Celerio"],
 "Sedan":["Maruti Dzire","Honda Amaze","Hyundai Aura","Toyota Etios"],"SUV":["Toyota Innova Crysta","Maruti Ertiga","Mahindra XUV700","Kia Carens"],
 "Premium":["Toyota Camry","Honda City","Skoda Slavia","Hyundai Verna"]}
SEATS = {"Auto":3,"Mini":4,"Sedan":4,"SUV":6,"Premium":4}
AREAS = ["City Centre","Railway Station","Airport Road","Bus Stand","Tech Park","Old Town","Mall Road","University Area"]

for c in CITIES:
    cs = slug(c[0]); rnd = random.Random("cab-" + cs); code = STATE_CODE[c[1]]; drivers = []
    for i in range(50):
        ty = rnd.choices(list(MODELS), weights=[14, 26, 26, 22, 12])[0]
        drivers.append({
            "id": "%s-cab-%02d" % (cs, i + 1), "driver": rnd.choice(FIRST) + " " + rnd.choice(LAST), "vehicle": rnd.choice(MODELS[ty]),
            "type": ty, "plate": "%s %02d %s %04d" % (code, rnd.randint(1, 40), rnd.choice(["AB","CD","EF","GH","JK","MN"]), rnd.randint(1, 9999)),
            "rating": round(rnd.uniform(4.0, 5.0), 1), "trips": rnd.randint(120, 9000), "etaMin": rnd.randint(2, 14),
            "seats": SEATS[ty], "ac": ty != "Auto", "area": rnd.choice(AREAS),
        })
    write(os.path.join(DATA, "cab", cs + ".js"), "cab/" + cs, {"drivers": drivers})

# ---------- bikes ----------
BIKES = [("Honda","Activa 6G","Scooter",110,"Petrol",40,400),("TVS","Jupiter","Scooter",110,"Petrol",38,380),("Suzuki","Access 125","Scooter",125,"Petrol",45,450),
 ("Hero","Pleasure+","Scooter",110,"Petrol",35,350),("Yamaha","Fascino","Scooter",125,"Petrol",40,400),("Hero","Splendor+","Commuter",100,"Petrol",35,350),
 ("Bajaj","Platina","Commuter",110,"Petrol",33,330),("Honda","Shine","Commuter",125,"Petrol",40,420),("TVS","Raider 125","Commuter",125,"Petrol",45,450),
 ("Yamaha","R15 V4","Sports",155,"Petrol",90,900),("KTM","Duke 200","Sports",200,"Petrol",100,1000),("Bajaj","Pulsar NS200","Sports",200,"Petrol",85,850),
 ("TVS","Apache RTR 160","Sports",160,"Petrol",70,700),("Royal Enfield","Classic 350","Cruiser",350,"Petrol",80,1000),("Royal Enfield","Himalayan 450","Adventure",450,"Petrol",120,1400),
 ("Royal Enfield","Hunter 350","Cruiser",350,"Petrol",75,900),("Jawa","42","Cruiser",294,"Petrol",85,950),("Ola","S1 Pro","Electric",0,"Electric",50,500),
 ("Ather","450X","Electric",0,"Electric",55,550),("TVS","iQube","Electric",0,"Electric",48,480),("Bajaj","Chetak","Electric",0,"Electric",50,500)]

for idx, c in enumerate(CITIES):
    cs = slug(c[0]); rnd = random.Random("bike-" + cs); mult = 1.3 if idx < 8 else (1.1 if idx < 25 else 0.95); bikes = []
    for i in range(60):
        b = rnd.choice(BIKES)
        bikes.append({
            "id": "%s-bike-%02d" % (cs, i + 1), "brand": b[0], "model": b[1], "type": b[2], "cc": b[3], "fuel": b[4],
            "pricePerHour": int(round(b[5] * mult * rnd.uniform(0.95, 1.1))), "pricePerDay": int(round(b[6] * mult * rnd.uniform(0.95, 1.1) / 10) * 10),
            "deposit": 1000 if b[2] in ("Scooter","Commuter","Electric") else 3000, "rating": round(rnd.uniform(4.0, 5.0), 1), "trips": rnd.randint(10, 1800),
            "helmet": True, "kmLimit": 60 if b[2] != "Electric" else 80, "area": rnd.choice(AREAS),
        })
    write(os.path.join(DATA, "bike", cs + ".js"), "bike/" + cs, {"bikes": bikes})
print("data generated")
