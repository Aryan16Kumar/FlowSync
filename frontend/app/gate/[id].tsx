import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || "";
const { width } = Dimensions.get("window");

interface Prediction {
  gate_id: string;
  gate_name: string;
  current_wait_time: number;
  predictions: Array<{
    minutes_ahead: number;
    wait_time: number;
    confidence: number;
    vehicle_count: number;
    congestion_level: string;
  }>;
  recommendation: string;
  confidence_score: number;
}

interface HistoricalData {
  gate_id: string;
  data: Array<{
    timestamp: string;
    vehicle_count: number;
    congestion_level: string;
    wait_time: number;
  }>;
  hours: number;
}

export default function GateDetail() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [historical, setHistorical] = useState<HistoricalData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchGateData = async () => {
    try {
      // Fetch prediction
      const predictionResponse = await fetch(`${API_URL}/api/traffic/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gate_id: id, minutes_ahead: 15 }),
      });
      const predictionData = await predictionResponse.json();
      setPrediction(predictionData);

      // Fetch historical data (last 12 hours)
      const historicalResponse = await fetch(
        `${API_URL}/api/analytics/historical/${id}?hours=12`
      );
      const historicalData = await historicalResponse.json();
      setHistorical(historicalData);
    } catch (error) {
      console.error("Error fetching gate data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchGateData();
    }
  }, [id]);

  const getCongestionColor = (level: string) => {
    switch (level.toLowerCase()) {
      case "low":
        return "#10B981";
      case "medium":
        return "#F59E0B";
      case "high":
        return "#EF4444";
      case "critical":
        return "#DC2626";
      default:
        return "#6B7280";
    }
  };

  const getCongestionBgColor = (level: string) => {
    switch (level.toLowerCase()) {
      case "low":
        return "#D1FAE5";
      case "medium":
        return "#FEF3C7";
      case "high":
        return "#FEE2E2";
      case "critical":
        return "#FEE2E2";
      default:
        return "#F3F4F6";
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return "#10B981";
    if (confidence >= 0.6) return "#F59E0B";
    return "#EF4444";
  };

  if (loading || !prediction) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4C6FFF" />
          <Text style={styles.loadingText}>Analyzing traffic patterns...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="chevron-back" size={24} color="#111827" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>{prediction.gate_name}</Text>
            <Text style={styles.headerSubtitle}>Traffic Analysis</Text>
          </View>
          <TouchableOpacity style={styles.refreshButton} onPress={fetchGateData}>
            <Ionicons name="refresh-outline" size={20} color="#4C6FFF" />
          </TouchableOpacity>
        </View>

        {/* Current Status */}
        <View style={styles.currentStatusCard}>
          <Text style={styles.sectionLabel}>Current Wait Time</Text>
          <View style={styles.currentStatusContent}>
            <Text style={styles.currentWaitTime}>{prediction.current_wait_time}</Text>
            <Text style={styles.currentWaitTimeLabel}>minutes</Text>
          </View>
          <View style={styles.confidenceBadge}>
            <View
              style={[
                styles.confidenceDot,
                { backgroundColor: getConfidenceColor(prediction.confidence_score) },
              ]}
            />
            <Text style={styles.confidenceText}>
              {Math.round(prediction.confidence_score * 100)}% Confidence
            </Text>
          </View>
        </View>

        {/* Predictions */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Predictions</Text>
            <View style={styles.aiIndicator}>
              <Ionicons name="sparkles" size={14} color="#8B5CF6" />
              <Text style={styles.aiText}>AI Powered</Text>
            </View>
          </View>

          <View style={styles.predictionsGrid}>
            {prediction.predictions.map((pred, index) => (
              <View key={index} style={styles.predictionCard}>
                <Text style={styles.predictionTime}>+{pred.minutes_ahead} min</Text>
                <Text style={styles.predictionWait}>{pred.wait_time} min</Text>
                <View
                  style={[
                    styles.predictionBadge,
                    { backgroundColor: getCongestionBgColor(pred.congestion_level) },
                  ]}
                >
                  <Text
                    style={[
                      styles.predictionBadgeText,
                      { color: getCongestionColor(pred.congestion_level) },
                    ]}
                  >
                    {pred.congestion_level}
                  </Text>
                </View>
                <View style={styles.confidenceBar}>
                  <View
                    style={[
                      styles.confidenceFill,
                      {
                        width: `${pred.confidence * 100}%`,
                        backgroundColor: getConfidenceColor(pred.confidence),
                      },
                    ]}
                  />
                </View>
                <Text style={styles.predictionConfidence}>
                  {Math.round(pred.confidence * 100)}%
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Recommendation */}
        <View style={styles.recommendationCard}>
          <View style={styles.recommendationHeader}>
            <Ionicons name="information-circle" size={24} color="#4C6FFF" />
            <Text style={styles.recommendationTitle}>Recommendation</Text>
          </View>
          <Text style={styles.recommendationText}>{prediction.recommendation}</Text>
        </View>

        {/* Historical Trends */}
        {historical && historical.data.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Traffic Pattern (Last 12h)</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.chartContainer}>
                {historical.data
                  .filter((_, index) => index % 3 === 0)
                  .map((dataPoint, index) => {
                    const time = new Date(dataPoint.timestamp);
                    const hour = time.getHours();
                    const maxWait = 20;
                    const height = (dataPoint.wait_time / maxWait) * 100;

                    return (
                      <View key={index} style={styles.chartBar}>
                        <View
                          style={[
                            styles.bar,
                            {
                              height: `${Math.max(height, 10)}%`,
                              backgroundColor: getCongestionColor(
                                dataPoint.congestion_level
                              ),
                            },
                          ]}
                        />
                        <Text style={styles.chartLabel}>{hour}:00</Text>
                      </View>
                    );
                  })}
              </View>
            </ScrollView>
          </View>
        )}

        {/* Action Button */}
        <TouchableOpacity
          style={styles.reportButton}
          onPress={() => router.push("/report")}
        >
          <Ionicons name="chatbox-ellipses-outline" size={20} color="#FFFFFF" />
          <Text style={styles.reportButtonText}>Report Actual Wait Time</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  scrollContent: {
    paddingBottom: 32,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: "#6B7280",
    fontWeight: "500",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F3F4F6",
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
  },
  headerCenter: {
    flex: 1,
    marginHorizontal: 16,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  headerSubtitle: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 2,
  },
  refreshButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#EEF2FF",
    justifyContent: "center",
    alignItems: "center",
  },
  currentStatusCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    ...Platform.select({
      ios: {
        shadowColor: "#4C6FFF",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  sectionLabel: {
    fontSize: 14,
    color: "#6B7280",
    fontWeight: "600",
    marginBottom: 12,
  },
  currentStatusContent: {
    flexDirection: "row",
    alignItems: "baseline",
  },
  currentWaitTime: {
    fontSize: 64,
    fontWeight: "800",
    color: "#4C6FFF",
  },
  currentWaitTimeLabel: {
    fontSize: 20,
    fontWeight: "600",
    color: "#6B7280",
    marginLeft: 8,
  },
  confidenceBadge: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 16,
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  confidenceDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  confidenceText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#374151",
  },
  section: {
    marginTop: 24,
    paddingHorizontal: 20,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
  },
  aiIndicator: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F3E8FF",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  aiText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#8B5CF6",
  },
  predictionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  predictionCard: {
    width: (width - 52) / 2,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  predictionTime: {
    fontSize: 13,
    fontWeight: "600",
    color: "#6B7280",
    marginBottom: 8,
  },
  predictionWait: {
    fontSize: 28,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 8,
  },
  predictionBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 8,
  },
  predictionBadgeText: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  confidenceBar: {
    height: 4,
    backgroundColor: "#F3F4F6",
    borderRadius: 2,
    marginBottom: 6,
    overflow: "hidden",
  },
  confidenceFill: {
    height: "100%",
    borderRadius: 2,
  },
  predictionConfidence: {
    fontSize: 11,
    color: "#6B7280",
    fontWeight: "600",
  },
  recommendationCard: {
    backgroundColor: "#EEF2FF",
    marginHorizontal: 20,
    marginTop: 24,
    borderRadius: 16,
    padding: 20,
  },
  recommendationHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  recommendationTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
    marginLeft: 8,
  },
  recommendationText: {
    fontSize: 14,
    color: "#4B5563",
    lineHeight: 22,
  },
  chartContainer: {
    flexDirection: "row",
    height: 150,
    alignItems: "flex-end",
    paddingVertical: 16,
    gap: 8,
  },
  chartBar: {
    alignItems: "center",
    justifyContent: "flex-end",
    height: "100%",
  },
  bar: {
    width: 24,
    borderRadius: 4,
    minHeight: 10,
  },
  chartLabel: {
    fontSize: 10,
    color: "#6B7280",
    marginTop: 8,
    fontWeight: "600",
  },
  reportButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#4C6FFF",
    marginHorizontal: 20,
    marginTop: 24,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
    ...Platform.select({
      ios: {
        shadowColor: "#4C6FFF",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  reportButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
  },
});
