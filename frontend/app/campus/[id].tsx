import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || "";

interface GateStatus {
  gate_id: string;
  gate_name: string;
  current_wait_time: number;
  congestion_level: string;
  vehicle_count: number;
  last_updated: string;
  trend: string;
}

interface Campus {
  _id: string;
  name: string;
  location: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  total_gates: number;
}

interface Recommendation {
  recommended_gate_id: string;
  recommended_gate_name: string;
  estimated_wait_time: number;
  time_saved: number;
  all_gates: GateStatus[];
  reason: string;
}

export default function CampusDetail() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [campus, setCampus] = useState<Campus | null>(null);
  const [gates, setGates] = useState<GateStatus[]>([]);
  const [recommendation, setRecommendation] = useState<Recommendation | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchCampusData = async () => {
    try {
      // Fetch campus details
      const campusResponse = await fetch(`${API_URL}/api/campus/${id}`);
      const campusData = await campusResponse.json();
      setCampus(campusData);

      // Fetch live traffic
      const trafficResponse = await fetch(`${API_URL}/api/traffic/live/${id}`);
      const trafficData = await trafficResponse.json();
      setGates(trafficData);

      // Fetch recommendation
      const recommendResponse = await fetch(`${API_URL}/api/gates/recommend/${id}`);
      const recommendData = await recommendResponse.json();
      setRecommendation(recommendData);
    } catch (error) {
      console.error("Error fetching campus data:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchCampusData();
    }
  }, [id]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchCampusData();
  };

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

  const getTrendIcon = (trend: string) => {
    switch (trend.toLowerCase()) {
      case "increasing":
        return "trending-up";
      case "decreasing":
        return "trending-down";
      default:
        return "remove";
    }
  };

  const navigateToGateDetail = (gateId: string) => {
    router.push(`/gate/${gateId}`);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4C6FFF" />
          <Text style={styles.loadingText}>Loading traffic data...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4C6FFF" />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="chevron-back" size={24} color="#111827" />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>{campus?.name}</Text>
            <Text style={styles.headerSubtitle}>Live Traffic Status</Text>
          </View>
          <TouchableOpacity style={styles.mapButton}>
            <Ionicons name="map-outline" size={20} color="#4C6FFF" />
          </TouchableOpacity>
        </View>

        {/* Recommendation Card */}
        {recommendation && (
          <View style={styles.recommendationCard}>
            <View style={styles.recommendationHeader}>
              <View style={styles.recommendationIcon}>
                <Ionicons name="navigate" size={24} color="#4C6FFF" />
              </View>
              <View style={styles.recommendationHeaderText}>
                <Text style={styles.recommendationTitle}>Smart Route</Text>
                <Text style={styles.recommendationSubtitle}>Best gate right now</Text>
              </View>
            </View>
            
            <View style={styles.recommendationContent}>
              <View style={styles.recommendationGate}>
                <Text style={styles.recommendedGateName}>
                  {recommendation.recommended_gate_name}
                </Text>
                <View style={styles.recommendationStats}>
                  <View style={styles.statItem}>
                    <Ionicons name="time-outline" size={16} color="#6B7280" />
                    <Text style={styles.statValue}>{recommendation.estimated_wait_time} min</Text>
                  </View>
                  {recommendation.time_saved > 0 && (
                    <View style={[styles.statItem, styles.savingsItem]}>
                      <Ionicons name="checkmark-circle" size={16} color="#10B981" />
                      <Text style={styles.savingsText}>Save {recommendation.time_saved} min</Text>
                    </View>
                  )}
                </View>
              </View>
              <Text style={styles.recommendationReason}>{recommendation.reason}</Text>
            </View>
          </View>
        )}

        {/* Gates Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>All Gates</Text>
          <View style={styles.liveIndicator}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>Live</Text>
          </View>
        </View>

        <View style={styles.gatesList}>
          {gates.map((gate) => (
            <TouchableOpacity
              key={gate.gate_id}
              style={styles.gateCard}
              onPress={() => navigateToGateDetail(gate.gate_id)}
              activeOpacity={0.7}
            >
              <View style={styles.gateCardTop}>
                <View style={styles.gateCardLeft}>
                  <View
                    style={[
                      styles.gateStatus,
                      { backgroundColor: getCongestionBgColor(gate.congestion_level) },
                    ]}
                  >
                    <View
                      style={[
                        styles.gateStatusDot,
                        { backgroundColor: getCongestionColor(gate.congestion_level) },
                      ]}
                    />
                  </View>
                  <View style={styles.gateInfo}>
                    <Text style={styles.gateName}>{gate.gate_name}</Text>
                    <View style={styles.gateMetaRow}>
                      <Ionicons name="car-outline" size={14} color="#6B7280" />
                      <Text style={styles.gateMeta}>{gate.vehicle_count} vehicles</Text>
                    </View>
                  </View>
                </View>
                <View style={styles.gateCardRight}>
                  <Text style={styles.waitTime}>{gate.current_wait_time}</Text>
                  <Text style={styles.waitTimeLabel}>min</Text>
                </View>
              </View>

              <View style={styles.gateCardBottom}>
                <View
                  style={[
                    styles.congestionBadge,
                    { backgroundColor: getCongestionBgColor(gate.congestion_level) },
                  ]}
                >
                  <Text
                    style={[
                      styles.congestionText,
                      { color: getCongestionColor(gate.congestion_level) },
                    ]}
                  >
                    {gate.congestion_level.toUpperCase()}
                  </Text>
                </View>
                <View style={styles.trendContainer}>
                  <Ionicons
                    name={getTrendIcon(gate.trend)}
                    size={16}
                    color="#6B7280"
                  />
                  <Text style={styles.trendText}>{gate.trend}</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => router.push("/report")}
          >
            <Ionicons name="chatbox-outline" size={20} color="#4C6FFF" />
            <Text style={styles.actionButtonText}>Report Wait Time</Text>
          </TouchableOpacity>
        </View>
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
  mapButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#EEF2FF",
    justifyContent: "center",
    alignItems: "center",
  },
  recommendationCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 16,
    padding: 20,
    ...Platform.select({
      ios: {
        shadowColor: "#4C6FFF",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  recommendationHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
  },
  recommendationIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#EEF2FF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  recommendationHeaderText: {
    flex: 1,
  },
  recommendationTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
  },
  recommendationSubtitle: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 2,
  },
  recommendationContent: {
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
    paddingTop: 16,
  },
  recommendationGate: {
    marginBottom: 12,
  },
  recommendedGateName: {
    fontSize: 20,
    fontWeight: "700",
    color: "#4C6FFF",
    marginBottom: 8,
  },
  recommendationStats: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  statValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#6B7280",
  },
  savingsItem: {
    backgroundColor: "#D1FAE5",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  savingsText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#10B981",
  },
  recommendationReason: {
    fontSize: 13,
    color: "#6B7280",
    lineHeight: 20,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginTop: 32,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#111827",
  },
  liveIndicator: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FEE2E2",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#EF4444",
    marginRight: 6,
  },
  liveText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#EF4444",
  },
  gatesList: {
    paddingHorizontal: 20,
    gap: 12,
  },
  gateCard: {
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
  gateCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  gateCardLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  gateStatus: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  gateStatusDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  gateInfo: {
    flex: 1,
  },
  gateName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 4,
  },
  gateMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  gateMeta: {
    fontSize: 13,
    color: "#6B7280",
  },
  gateCardRight: {
    alignItems: "flex-end",
  },
  waitTime: {
    fontSize: 28,
    fontWeight: "700",
    color: "#111827",
  },
  waitTimeLabel: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 2,
  },
  gateCardBottom: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  congestionBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginRight: 12,
  },
  congestionText: {
    fontSize: 11,
    fontWeight: "700",
  },
  trendContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    flex: 1,
  },
  trendText: {
    fontSize: 13,
    color: "#6B7280",
    textTransform: "capitalize",
  },
  quickActions: {
    paddingHorizontal: 20,
    marginTop: 24,
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EEF2FF",
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 8,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#4C6FFF",
  },
});
