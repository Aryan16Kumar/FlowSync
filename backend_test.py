#!/usr/bin/env python3
"""
FlowSync Backend API Testing Suite
Tests all backend endpoints for the traffic intelligence system
"""

import requests
import json
from datetime import datetime, timedelta
import time
import sys
from typing import Dict, List, Any

# Backend URL from environment
BACKEND_URL = "https://edgeflow-ai.preview.emergentagent.com/api"

class FlowSyncTester:
    def __init__(self):
        self.base_url = BACKEND_URL
        self.campus_id = None
        self.gate_ids = []
        self.test_results = []
        
    def log_test(self, test_name: str, success: bool, details: str = ""):
        """Log test result"""
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}")
        if details:
            print(f"   Details: {details}")
        
        self.test_results.append({
            "test": test_name,
            "success": success,
            "details": details,
            "timestamp": datetime.now().isoformat()
        })
    
    def make_request(self, method: str, endpoint: str, data: Dict = None, params: Dict = None) -> tuple:
        """Make HTTP request and return (success, response_data, status_code)"""
        url = f"{self.base_url}{endpoint}"
        
        try:
            if method.upper() == "GET":
                response = requests.get(url, params=params, timeout=30)
            elif method.upper() == "POST":
                response = requests.post(url, json=data, timeout=30)
            else:
                return False, f"Unsupported method: {method}", 0
            
            return response.status_code < 400, response.json() if response.content else {}, response.status_code
            
        except requests.exceptions.RequestException as e:
            return False, f"Request failed: {str(e)}", 0
        except json.JSONDecodeError as e:
            return False, f"Invalid JSON response: {str(e)}", response.status_code if 'response' in locals() else 0
    
    def test_root_endpoint(self):
        """Test API root endpoint"""
        success, data, status = self.make_request("GET", "/")
        
        if success and "message" in data and "FlowSync" in data["message"]:
            self.log_test("Root Endpoint", True, f"API responding: {data['message']}")
        else:
            self.log_test("Root Endpoint", False, f"Status: {status}, Data: {data}")
    
    def test_demo_initialization(self):
        """Test demo data initialization - CRITICAL for other tests"""
        success, data, status = self.make_request("POST", "/init/demo")
        
        if success and "campus_id" in data:
            self.campus_id = data["campus_id"]
            # Note: gate_ids might not be in response, we'll get them from gates endpoint
            self.gate_ids = data.get("gate_ids", [])
            self.log_test("Demo Data Initialization", True, 
                         f"Campus ID: {self.campus_id}, Status: {data.get('status')}")
        else:
            self.log_test("Demo Data Initialization", False, 
                         f"Status: {status}, Data: {data}")
            return False
        return True
    
    def test_campus_management(self):
        """Test campus management endpoints"""
        
        # Test get all campuses
        success, data, status = self.make_request("GET", "/campus")
        if success and isinstance(data, list) and len(data) > 0:
            self.log_test("Get All Campuses", True, f"Found {len(data)} campuses")
        else:
            self.log_test("Get All Campuses", False, f"Status: {status}, Data: {data}")
        
        # Test get specific campus
        if self.campus_id:
            success, data, status = self.make_request("GET", f"/campus/{self.campus_id}")
            if success and "name" in data and "location" in data:
                self.log_test("Get Specific Campus", True, f"Campus: {data.get('name')}")
            else:
                self.log_test("Get Specific Campus", False, f"Status: {status}, Data: {data}")
        
        # Test create new campus
        new_campus_data = {
            "name": "Test Campus for API Testing",
            "location": {
                "latitude": 40.7128,
                "longitude": -74.0060,
                "address": "New York, NY"
            },
            "total_gates": 4
        }
        
        success, data, status = self.make_request("POST", "/campus", new_campus_data)
        if success and ("id" in data or "_id" in data) and "name" in data:
            campus_id = data.get("id") or data.get("_id")
            self.log_test("Create New Campus", True, f"Created campus: {data.get('name')} (ID: {campus_id})")
        else:
            self.log_test("Create New Campus", False, f"Status: {status}, Data: {data}")
    
    def test_gate_management(self):
        """Test gate management endpoints"""
        if not self.campus_id:
            self.log_test("Gate Management", False, "No campus ID available")
            return
        
        success, data, status = self.make_request("GET", f"/gates/{self.campus_id}")
        
        if success and isinstance(data, list):
            if len(data) >= 4:  # Should have 4 default gates
                # Handle both "id" and "_id" fields
                self.gate_ids = [gate.get("id") or gate.get("_id") for gate in data]
                gate_names = [gate["name"] for gate in data]
                self.log_test("Get Campus Gates", True, 
                             f"Found {len(data)} gates: {', '.join(gate_names)}")
            else:
                self.log_test("Get Campus Gates", False, 
                             f"Expected 4 gates, got {len(data)}")
        else:
            self.log_test("Get Campus Gates", False, f"Status: {status}, Data: {data}")
    
    def test_traffic_data_ingestion(self):
        """Test traffic data ingestion endpoint"""
        if not self.gate_ids:
            self.log_test("Traffic Data Ingestion", False, "No gate IDs available")
            return
        
        traffic_data = {
            "gate_id": self.gate_ids[0],
            "timestamp": datetime.utcnow().isoformat(),
            "vehicle_count": 15,
            "avg_speed": 25.5,
            "congestion_level": "medium",
            "device_id": "test_device_001"
        }
        
        success, data, status = self.make_request("POST", "/traffic/ingest", traffic_data)
        
        if success and data.get("status") == "success":
            self.log_test("Traffic Data Ingestion", True, "Traffic data ingested successfully")
        else:
            self.log_test("Traffic Data Ingestion", False, f"Status: {status}, Data: {data}")
    
    def test_live_traffic_status(self):
        """Test live traffic status endpoint"""
        if not self.campus_id:
            self.log_test("Live Traffic Status", False, "No campus ID available")
            return
        
        success, data, status = self.make_request("GET", f"/traffic/live/{self.campus_id}")
        
        if success and isinstance(data, list) and len(data) > 0:
            # Validate response structure
            valid_structure = True
            required_fields = ["gate_id", "gate_name", "current_wait_time", "congestion_level", 
                             "vehicle_count", "last_updated", "trend"]
            
            for gate_status in data:
                for field in required_fields:
                    if field not in gate_status:
                        valid_structure = False
                        break
                
                # Validate congestion levels
                if gate_status.get("congestion_level") not in ["low", "medium", "high", "critical"]:
                    valid_structure = False
                
                # Validate trend
                if gate_status.get("trend") not in ["increasing", "stable", "decreasing"]:
                    valid_structure = False
            
            if valid_structure:
                congestion_levels = [g["congestion_level"] for g in data]
                self.log_test("Live Traffic Status", True, 
                             f"Got {len(data)} gate statuses. Congestion: {', '.join(congestion_levels)}")
            else:
                self.log_test("Live Traffic Status", False, "Invalid response structure")
        else:
            self.log_test("Live Traffic Status", False, f"Status: {status}, Data: {data}")
    
    def test_ai_traffic_predictions(self):
        """Test AI traffic prediction engine"""
        if not self.gate_ids:
            self.log_test("AI Traffic Predictions", False, "No gate IDs available")
            return
        
        prediction_request = {
            "gate_id": self.gate_ids[0],
            "minutes_ahead": 15
        }
        
        success, data, status = self.make_request("POST", "/traffic/predict", prediction_request)
        
        if success and "predictions" in data:
            predictions = data["predictions"]
            
            # Validate prediction structure
            valid_predictions = True
            expected_intervals = [5, 10, 15, 30]
            
            if len(predictions) != 4:
                valid_predictions = False
            else:
                for i, pred in enumerate(predictions):
                    required_fields = ["minutes_ahead", "wait_time", "confidence", "vehicle_count", "congestion_level"]
                    for field in required_fields:
                        if field not in pred:
                            valid_predictions = False
                            break
                    
                    # Validate confidence scores (should be between 0.5 and 1.0)
                    confidence = pred.get("confidence", 0)
                    if not (0.5 <= confidence <= 1.0):
                        valid_predictions = False
                    
                    # Validate minutes_ahead matches expected
                    if pred.get("minutes_ahead") != expected_intervals[i]:
                        valid_predictions = False
            
            if valid_predictions:
                confidences = [p["confidence"] for p in predictions]
                wait_times = [p["wait_time"] for p in predictions]
                self.log_test("AI Traffic Predictions", True, 
                             f"Got 4 predictions. Wait times: {wait_times}, Confidences: {confidences}")
            else:
                self.log_test("AI Traffic Predictions", False, "Invalid prediction structure")
        else:
            self.log_test("AI Traffic Predictions", False, f"Status: {status}, Data: {data}")
    
    def test_smart_routing_recommendations(self):
        """Test smart routing recommendation system"""
        if not self.campus_id:
            self.log_test("Smart Routing Recommendations", False, "No campus ID available")
            return
        
        success, data, status = self.make_request("GET", f"/gates/recommend/{self.campus_id}")
        
        if success and "recommended_gate_id" in data:
            required_fields = ["recommended_gate_id", "recommended_gate_name", "estimated_wait_time", 
                             "time_saved", "all_gates", "reason"]
            
            valid_structure = True
            for field in required_fields:
                if field not in data:
                    valid_structure = False
                    break
            
            # Validate all_gates structure
            if valid_structure and isinstance(data["all_gates"], list):
                for gate in data["all_gates"]:
                    gate_fields = ["gate_id", "gate_name", "current_wait_time", "congestion_level"]
                    for field in gate_fields:
                        if field not in gate:
                            valid_structure = False
                            break
            
            if valid_structure:
                recommended_gate = data["recommended_gate_name"]
                time_saved = data["time_saved"]
                self.log_test("Smart Routing Recommendations", True, 
                             f"Recommended: {recommended_gate}, Time saved: {time_saved} min")
            else:
                self.log_test("Smart Routing Recommendations", False, "Invalid response structure")
        else:
            self.log_test("Smart Routing Recommendations", False, f"Status: {status}, Data: {data}")
    
    def test_user_reporting(self):
        """Test user feedback submission"""
        if not self.gate_ids:
            self.log_test("User Reporting", False, "No gate IDs available")
            return
        
        user_report = {
            "gate_id": self.gate_ids[0],
            "actual_wait_time": 8,
            "feedback": "The prediction was quite accurate, waited about 8 minutes as expected."
        }
        
        success, data, status = self.make_request("POST", "/reports/user", user_report)
        
        if success and data.get("status") == "success":
            self.log_test("User Reporting", True, "User feedback submitted successfully")
        else:
            self.log_test("User Reporting", False, f"Status: {status}, Data: {data}")
    
    def test_impact_statistics(self):
        """Test impact statistics endpoint"""
        success, data, status = self.make_request("GET", "/stats/impact")
        
        if success and "total_time_saved" in data:
            required_fields = ["total_time_saved", "fuel_saved", "co2_reduced", "trips_optimized"]
            
            valid_structure = True
            for field in required_fields:
                if field not in data:
                    valid_structure = False
                    break
            
            if valid_structure:
                stats = f"Time: {data['total_time_saved']}min, Fuel: {data['fuel_saved']}L, CO2: {data['co2_reduced']}kg, Trips: {data['trips_optimized']}"
                self.log_test("Impact Statistics", True, f"Stats: {stats}")
            else:
                self.log_test("Impact Statistics", False, "Invalid response structure")
        else:
            self.log_test("Impact Statistics", False, f"Status: {status}, Data: {data}")
    
    def test_historical_analytics(self):
        """Test historical analytics endpoint"""
        if not self.gate_ids:
            self.log_test("Historical Analytics", False, "No gate IDs available")
            return
        
        # Test with 12 hours of data
        success, data, status = self.make_request("GET", f"/analytics/historical/{self.gate_ids[0]}", 
                                                 params={"hours": 12})
        
        if success and "data" in data:
            historical_data = data["data"]
            
            if isinstance(historical_data, list) and len(historical_data) > 0:
                # Validate data structure
                valid_structure = True
                required_fields = ["timestamp", "vehicle_count", "congestion_level", "wait_time"]
                
                for record in historical_data[:5]:  # Check first 5 records
                    for field in required_fields:
                        if field not in record:
                            valid_structure = False
                            break
                
                if valid_structure:
                    self.log_test("Historical Analytics", True, 
                                 f"Got {len(historical_data)} historical records for 12 hours")
                else:
                    self.log_test("Historical Analytics", False, "Invalid data structure")
            else:
                self.log_test("Historical Analytics", False, "No historical data returned")
        else:
            self.log_test("Historical Analytics", False, f"Status: {status}, Data: {data}")
    
    def run_all_tests(self):
        """Run all backend tests in proper sequence"""
        print("🚀 Starting FlowSync Backend API Tests")
        print(f"Backend URL: {self.base_url}")
        print("=" * 60)
        
        # Test in proper sequence
        self.test_root_endpoint()
        
        # Demo initialization is critical - other tests depend on it
        if not self.test_demo_initialization():
            print("\n❌ CRITICAL: Demo initialization failed. Cannot proceed with other tests.")
            return False
        
        # Campus and gate management
        self.test_campus_management()
        self.test_gate_management()
        
        # Traffic operations
        self.test_traffic_data_ingestion()
        self.test_live_traffic_status()
        self.test_ai_traffic_predictions()
        self.test_smart_routing_recommendations()
        
        # User interactions and analytics
        self.test_user_reporting()
        self.test_impact_statistics()
        self.test_historical_analytics()
        
        return True
    
    def print_summary(self):
        """Print test summary"""
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        
        passed = sum(1 for result in self.test_results if result["success"])
        total = len(self.test_results)
        
        print(f"Total Tests: {total}")
        print(f"Passed: {passed}")
        print(f"Failed: {total - passed}")
        print(f"Success Rate: {(passed/total)*100:.1f}%")
        
        # Show failed tests
        failed_tests = [result for result in self.test_results if not result["success"]]
        if failed_tests:
            print("\n❌ FAILED TESTS:")
            for test in failed_tests:
                print(f"  - {test['test']}: {test['details']}")
        
        return passed == total

def main():
    """Main test execution"""
    tester = FlowSyncTester()
    
    try:
        success = tester.run_all_tests()
        all_passed = tester.print_summary()
        
        if all_passed:
            print("\n🎉 All tests passed! FlowSync backend is working correctly.")
            return 0
        else:
            print("\n⚠️  Some tests failed. Check the details above.")
            return 1
            
    except Exception as e:
        print(f"\n💥 Test execution failed: {str(e)}")
        return 1

if __name__ == "__main__":
    exit(main())