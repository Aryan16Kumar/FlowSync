from fastapi import FastAPI, APIRouter, HTTPException, Query
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta
import random
import math
from bson import ObjectId

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI(title="FlowSync API", version="1.0.0")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Helper function to convert ObjectId to string
def serialize_doc(doc):
    if doc and "_id" in doc:
        doc["_id"] = str(doc["_id"])
    return doc

# ============= MODELS =============

class Location(BaseModel):
    latitude: float
    longitude: float
    address: Optional[str] = None

class GateStatus(BaseModel):
    gate_id: str
    gate_name: str
    current_wait_time: int  # in minutes
    congestion_level: str  # "low", "medium", "high", "critical"
    vehicle_count: int
    last_updated: datetime
    trend: str  # "increasing", "stable", "decreasing"

class CampusCreate(BaseModel):
    name: str
    location: Location
    total_gates: int = 4

class Campus(BaseModel):
    id: str = Field(alias="_id")
    name: str
    location: Location
    total_gates: int
    created_at: datetime

    class Config:
        populate_by_name = True

class GateCreate(BaseModel):
    campus_id: str
    name: str
    location: Location
    capacity: int = 100  # vehicles per hour

class Gate(BaseModel):
    id: str = Field(alias="_id")
    campus_id: str
    name: str
    location: Location
    capacity: int
    created_at: datetime

    class Config:
        populate_by_name = True

class TrafficReading(BaseModel):
    gate_id: str
    timestamp: datetime
    vehicle_count: int
    avg_speed: float  # km/h
    congestion_level: str
    device_id: str

class PredictionRequest(BaseModel):
    gate_id: str
    minutes_ahead: int = 15  # 5, 10, 15, 30

class Prediction(BaseModel):
    gate_id: str
    gate_name: str
    current_wait_time: int
    predictions: List[Dict[str, Any]]  # [{"minutes_ahead": 5, "wait_time": 8, "confidence": 0.85}]
    recommendation: str
    confidence_score: float

class RoutingRecommendation(BaseModel):
    recommended_gate_id: str
    recommended_gate_name: str
    estimated_wait_time: int
    time_saved: int  # compared to worst gate
    all_gates: List[GateStatus]
    reason: str

class UserReport(BaseModel):
    gate_id: str
    actual_wait_time: int
    feedback: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class ImpactStats(BaseModel):
    total_time_saved: int  # minutes
    fuel_saved: float  # liters
    co2_reduced: float  # kg
    trips_optimized: int

# ============= PREDICTION ENGINE =============

class TrafficPredictor:
    """Simulates ML-based traffic prediction using temporal patterns and external factors"""
    
    @staticmethod
    def get_time_factor(timestamp: datetime) -> float:
        """Returns congestion multiplier based on time of day"""
        hour = timestamp.hour
        # Morning rush: 7-9 AM
        if 7 <= hour <= 9:
            return 1.8
        # Evening rush: 5-7 PM
        elif 17 <= hour <= 19:
            return 2.0
        # Lunch time: 12-2 PM
        elif 12 <= hour <= 14:
            return 1.3
        # Night time: 10 PM - 6 AM
        elif hour >= 22 or hour <= 6:
            return 0.3
        # Normal hours
        else:
            return 1.0
    
    @staticmethod
    def get_day_factor(timestamp: datetime) -> float:
        """Returns congestion multiplier based on day of week"""
        weekday = timestamp.weekday()
        # Weekend (Sat=5, Sun=6)
        if weekday >= 5:
            return 0.5
        # Friday
        elif weekday == 4:
            return 1.2
        # Monday
        elif weekday == 0:
            return 1.3
        # Regular weekday
        else:
            return 1.0
    
    @staticmethod
    async def predict_traffic(gate_id: str, minutes_ahead: int, current_count: int) -> Dict[str, Any]:
        """Predicts traffic for a specific gate at minutes_ahead interval"""
        future_time = datetime.utcnow() + timedelta(minutes=minutes_ahead)
        
        # Temporal component (simulates LSTM)
        base_prediction = current_count
        temporal_trend = random.uniform(-0.1, 0.2)  # Slight upward trend
        temporal_component = base_prediction * (1 + temporal_trend)
        
        # External factors (simulates XGBoost)
        time_factor = TrafficPredictor.get_time_factor(future_time)
        day_factor = TrafficPredictor.get_day_factor(future_time)
        
        # Ensemble prediction
        predicted_count = temporal_component * time_factor * day_factor
        predicted_count = max(0, int(predicted_count))
        
        # Calculate wait time (simple model: count / capacity * base_wait)
        base_wait_time = 2  # 2 minutes per vehicle in queue
        predicted_wait = int(predicted_count * base_wait_time / 10)  # normalized
        
        # Confidence score (higher for near-term predictions)
        confidence = max(0.5, 1.0 - (minutes_ahead / 60))
        confidence += random.uniform(-0.1, 0.05)  # Add some variance
        confidence = min(0.99, max(0.5, confidence))
        
        return {
            "minutes_ahead": minutes_ahead,
            "wait_time": predicted_wait,
            "confidence": round(confidence, 2),
            "vehicle_count": predicted_count,
            "congestion_level": TrafficPredictor.get_congestion_level(predicted_wait)
        }
    
    @staticmethod
    def get_congestion_level(wait_time: int) -> str:
        """Determines congestion level based on wait time"""
        if wait_time <= 3:
            return "low"
        elif wait_time <= 7:
            return "medium"
        elif wait_time <= 12:
            return "high"
        else:
            return "critical"

# ============= API ENDPOINTS =============

@api_router.get("/")
async def root():
    return {"message": "FlowSync API - Traffic Intelligence System", "version": "1.0.0"}

# Campus Management
@api_router.post("/campus", response_model=Campus)
async def create_campus(campus: CampusCreate):
    """Create a new campus"""
    campus_dict = campus.dict()
    campus_dict["created_at"] = datetime.utcnow()
    
    result = await db.campuses.insert_one(campus_dict)
    campus_dict["_id"] = str(result.inserted_id)
    
    # Create default gates for the campus
    gate_names = ["North Gate", "South Gate", "East Gate", "West Gate"]
    for i in range(min(campus.total_gates, 4)):
        gate_dict = {
            "campus_id": campus_dict["_id"],
            "name": gate_names[i],
            "location": {
                "latitude": campus.location.latitude + random.uniform(-0.01, 0.01),
                "longitude": campus.location.longitude + random.uniform(-0.01, 0.01),
                "address": f"{gate_names[i]} Entrance"
            },
            "capacity": 100,
            "created_at": datetime.utcnow()
        }
        await db.gates.insert_one(gate_dict)
    
    return Campus(**campus_dict)

@api_router.get("/campus", response_model=List[Campus])
async def get_campuses():
    """Get all campuses"""
    campuses = await db.campuses.find().to_list(1000)
    return [Campus(**serialize_doc(c)) for c in campuses]

@api_router.get("/campus/{campus_id}", response_model=Campus)
async def get_campus(campus_id: str):
    """Get a specific campus"""
    try:
        campus = await db.campuses.find_one({"_id": ObjectId(campus_id)})
    except:
        campus = await db.campuses.find_one({"_id": campus_id})
    
    if not campus:
        raise HTTPException(status_code=404, detail="Campus not found")
    return Campus(**serialize_doc(campus))

# Gate Management
@api_router.get("/gates/{campus_id}", response_model=List[Gate])
async def get_campus_gates(campus_id: str):
    """Get all gates for a campus"""
    gates = await db.gates.find({"campus_id": campus_id}).to_list(1000)
    return [Gate(**serialize_doc(g)) for g in gates]

# Traffic Data Ingestion (from edge devices)
@api_router.post("/traffic/ingest")
async def ingest_traffic_data(reading: TrafficReading):
    """Ingest traffic data from edge devices"""
    reading_dict = reading.dict()
    reading_dict["timestamp"] = datetime.utcnow()
    await db.traffic_readings.insert_one(reading_dict)
    return {"status": "success", "message": "Traffic data ingested"}

# Live Traffic Status
@api_router.get("/traffic/live/{campus_id}")
async def get_live_traffic(campus_id: str):
    """Get live traffic status for all gates in a campus"""
    gates = await db.gates.find({"campus_id": campus_id}).to_list(1000)
    
    if not gates:
        raise HTTPException(status_code=404, detail="No gates found for this campus")
    
    gate_statuses = []
    for gate in gates:
        gate_id = str(gate["_id"])
        
        # Get latest traffic reading
        latest_reading = await db.traffic_readings.find_one(
            {"gate_id": gate_id},
            sort=[("timestamp", -1)]
        )
        
        # If no reading, simulate data
        if not latest_reading:
            current_time = datetime.utcnow()
            time_factor = TrafficPredictor.get_time_factor(current_time)
            day_factor = TrafficPredictor.get_day_factor(current_time)
            vehicle_count = int(random.randint(5, 30) * time_factor * day_factor)
            congestion_level = TrafficPredictor.get_congestion_level(vehicle_count // 5)
            trend = random.choice(["increasing", "stable", "decreasing"])
        else:
            vehicle_count = latest_reading.get("vehicle_count", 10)
            congestion_level = latest_reading.get("congestion_level", "low")
            trend = "stable"
        
        wait_time = max(1, vehicle_count // 5)
        
        gate_statuses.append(GateStatus(
            gate_id=gate_id,
            gate_name=gate["name"],
            current_wait_time=wait_time,
            congestion_level=congestion_level,
            vehicle_count=vehicle_count,
            last_updated=datetime.utcnow(),
            trend=trend
        ))
    
    return gate_statuses

# Traffic Prediction
@api_router.post("/traffic/predict", response_model=Prediction)
async def predict_traffic(request: PredictionRequest):
    """Predict traffic for a specific gate"""
    # Get gate info
    try:
        gate = await db.gates.find_one({"_id": ObjectId(request.gate_id)})
    except:
        gate = await db.gates.find_one({"_id": request.gate_id})
    
    if not gate:
        raise HTTPException(status_code=404, detail="Gate not found")
    
    # Get current traffic
    latest_reading = await db.traffic_readings.find_one(
        {"gate_id": request.gate_id},
        sort=[("timestamp", -1)]
    )
    
    current_count = latest_reading.get("vehicle_count", 10) if latest_reading else 10
    current_wait = max(1, current_count // 5)
    
    # Generate predictions for 5, 10, 15, 30 minutes
    prediction_intervals = [5, 10, 15, 30]
    predictions = []
    
    for interval in prediction_intervals:
        pred = await TrafficPredictor.predict_traffic(request.gate_id, interval, current_count)
        predictions.append(pred)
    
    # Generate recommendation
    avg_wait = sum(p["wait_time"] for p in predictions) / len(predictions)
    if avg_wait <= 3:
        recommendation = "Excellent time to visit - minimal wait expected"
    elif avg_wait <= 7:
        recommendation = "Good time to visit - moderate traffic"
    elif avg_wait <= 12:
        recommendation = "Consider waiting or using alternative gate"
    else:
        recommendation = "High congestion - strongly recommend alternative gate"
    
    avg_confidence = sum(p["confidence"] for p in predictions) / len(predictions)
    
    return Prediction(
        gate_id=request.gate_id,
        gate_name=gate["name"],
        current_wait_time=current_wait,
        predictions=predictions,
        recommendation=recommendation,
        confidence_score=round(avg_confidence, 2)
    )

# Smart Routing Recommendation
@api_router.get("/gates/recommend/{campus_id}", response_model=RoutingRecommendation)
async def recommend_gate(campus_id: str):
    """Recommend the best gate to use based on current and predicted traffic"""
    gates = await db.gates.find({"campus_id": campus_id}).to_list(1000)
    
    if not gates:
        raise HTTPException(status_code=404, detail="No gates found for this campus")
    
    gate_scores = []
    gate_statuses = []
    
    for gate in gates:
        gate_id = str(gate["_id"])
        
        # Get current traffic
        latest_reading = await db.traffic_readings.find_one(
            {"gate_id": gate_id},
            sort=[("timestamp", -1)]
        )
        
        current_count = latest_reading.get("vehicle_count", 10) if latest_reading else random.randint(5, 30)
        current_wait = max(1, current_count // 5)
        congestion = TrafficPredictor.get_congestion_level(current_wait)
        
        # Get 15-min prediction
        pred = await TrafficPredictor.predict_traffic(gate_id, 15, current_count)
        predicted_wait = pred["wait_time"]
        
        # Score gate (lower is better)
        score = (current_wait * 0.6) + (predicted_wait * 0.4)
        gate_scores.append((gate, score, current_wait, congestion))
        
        gate_statuses.append(GateStatus(
            gate_id=gate_id,
            gate_name=gate["name"],
            current_wait_time=current_wait,
            congestion_level=congestion,
            vehicle_count=current_count,
            last_updated=datetime.utcnow(),
            trend="stable"
        ))
    
    # Sort by score
    gate_scores.sort(key=lambda x: x[1])
    best_gate, best_score, best_wait, best_congestion = gate_scores[0]
    worst_gate, worst_score, worst_wait, worst_congestion = gate_scores[-1]
    
    time_saved = worst_wait - best_wait
    
    reason = f"{best_gate['name']} has the lowest congestion ({best_congestion}). "
    if time_saved > 5:
        reason += f"Save approximately {time_saved} minutes compared to {worst_gate['name']}."
    else:
        reason += "All gates have similar wait times."
    
    return RoutingRecommendation(
        recommended_gate_id=str(best_gate["_id"]),
        recommended_gate_name=best_gate["name"],
        estimated_wait_time=best_wait,
        time_saved=max(0, time_saved),
        all_gates=gate_statuses,
        reason=reason
    )

# User Reporting
@api_router.post("/reports/user")
async def submit_user_report(report: UserReport):
    """Submit user feedback on actual wait times"""
    report_dict = report.dict()
    await db.user_reports.insert_one(report_dict)
    return {"status": "success", "message": "Thank you for your feedback!"}

# Impact Statistics
@api_router.get("/stats/impact", response_model=ImpactStats)
async def get_impact_stats():
    """Get user impact statistics"""
    # Simulate impact stats (in real system, calculated from user data)
    total_reports = await db.user_reports.count_documents({})
    
    trips_optimized = max(total_reports, random.randint(150, 500))
    time_saved_per_trip = 8  # average minutes saved
    total_time_saved = trips_optimized * time_saved_per_trip
    
    # Fuel calculation: ~0.5L per 10 min of idling
    fuel_saved = (total_time_saved / 10) * 0.5
    
    # CO2: ~2.3 kg per liter of fuel
    co2_reduced = fuel_saved * 2.3
    
    return ImpactStats(
        total_time_saved=total_time_saved,
        fuel_saved=round(fuel_saved, 1),
        co2_reduced=round(co2_reduced, 1),
        trips_optimized=trips_optimized
    )

# Historical Analytics
@api_router.get("/analytics/historical/{gate_id}")
async def get_historical_data(gate_id: str, hours: int = Query(24, ge=1, le=168)):
    """Get historical traffic data for a gate"""
    start_time = datetime.utcnow() - timedelta(hours=hours)
    
    readings = await db.traffic_readings.find({
        "gate_id": gate_id,
        "timestamp": {"$gte": start_time}
    }).sort("timestamp", 1).to_list(1000)
    
    # If no real data, generate simulated historical data
    if len(readings) < 10:
        readings = []
        for i in range(hours * 4):  # 4 readings per hour
            timestamp = start_time + timedelta(minutes=i * 15)
            time_factor = TrafficPredictor.get_time_factor(timestamp)
            day_factor = TrafficPredictor.get_day_factor(timestamp)
            vehicle_count = int(random.randint(5, 25) * time_factor * day_factor)
            
            readings.append({
                "timestamp": timestamp.isoformat(),
                "vehicle_count": vehicle_count,
                "congestion_level": TrafficPredictor.get_congestion_level(vehicle_count // 5),
                "wait_time": max(1, vehicle_count // 5)
            })
    else:
        readings = [{
            "timestamp": r["timestamp"].isoformat(),
            "vehicle_count": r.get("vehicle_count", 0),
            "congestion_level": r.get("congestion_level", "low"),
            "wait_time": max(1, r.get("vehicle_count", 10) // 5)
        } for r in readings]
    
    return {"gate_id": gate_id, "data": readings, "hours": hours}

# Initialize demo data
@api_router.post("/init/demo")
async def initialize_demo_data():
    """Initialize demo campus and gates for testing"""
    # Check if demo campus already exists
    existing = await db.campuses.find_one({"name": "Tech Valley Campus"})
    if existing:
        return {"status": "already_initialized", "campus_id": str(existing["_id"])}
    
    # Create demo campus
    campus_dict = {
        "name": "Tech Valley Campus",
        "location": {
            "latitude": 37.7749,
            "longitude": -122.4194,
            "address": "123 Innovation Drive, Tech Valley, CA 94102"
        },
        "total_gates": 4,
        "created_at": datetime.utcnow()
    }
    
    result = await db.campuses.insert_one(campus_dict)
    campus_id = str(result.inserted_id)
    
    # Create gates
    gate_names = ["North Gate", "South Gate", "East Gate", "West Gate"]
    gate_ids = []
    
    for i, name in enumerate(gate_names):
        gate_dict = {
            "campus_id": campus_id,
            "name": name,
            "location": {
                "latitude": 37.7749 + (i * 0.005),
                "longitude": -122.4194 + (i * 0.005),
                "address": f"{name} Entrance"
            },
            "capacity": 100,
            "created_at": datetime.utcnow()
        }
        gate_result = await db.gates.insert_one(gate_dict)
        gate_ids.append(str(gate_result.inserted_id))
    
    # Generate some sample traffic data
    for gate_id in gate_ids:
        for i in range(20):  # Last 5 hours of data
            timestamp = datetime.utcnow() - timedelta(minutes=i * 15)
            time_factor = TrafficPredictor.get_time_factor(timestamp)
            vehicle_count = int(random.randint(5, 25) * time_factor)
            
            reading = {
                "gate_id": gate_id,
                "timestamp": timestamp,
                "vehicle_count": vehicle_count,
                "avg_speed": random.uniform(15, 45),
                "congestion_level": TrafficPredictor.get_congestion_level(vehicle_count // 5),
                "device_id": f"edge_device_{gate_id[-4:]}"
            }
            await db.traffic_readings.insert_one(reading)
    
    return {
        "status": "success",
        "campus_id": campus_id,
        "gate_ids": gate_ids,
        "message": "Demo data initialized successfully"
    }

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
