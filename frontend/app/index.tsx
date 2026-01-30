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
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || "";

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

export default function Index() {
  const router = useRouter();
  const [campuses, setCampuses] = useState<Campus[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [initialized, setInitialized] = useState(false);

  const initializeDemoData = async () => {
    try {
      const response = await fetch(`${API_URL}/api/init/demo`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const data = await response.json();
      console.log("Demo data initialized:", data);
      setInitialized(true);
      await fetchCampuses();
    } catch (error) {
      console.error("Error initializing demo data:", error);
    }
  };

  const fetchCampuses = async () => {
    try {
      const response = await fetch(`${API_URL}/api/campus`);
      const data = await response.json();
      setCampuses(data);
      
      if (data.length === 0 && !initialized) {
        await initializeDemoData();
      }
    } catch (error) {
      console.error("Error fetching campuses:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchCampuses();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchCampuses();
  };

  const navigateToCampus = (campusId: string) => {
    router.push(`/campus/${campusId}`);
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4C6FFF" />
          <Text style={styles.loadingText}>Loading FlowSync...</Text>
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
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.greeting}>Welcome to</Text>
              <Text style={styles.title}>FlowSync</Text>
            </View>
            <TouchableOpacity style={styles.statsButton} onPress={() => router.push("/stats")}>
              <Ionicons name="stats-chart" size={24} color="#4C6FFF" />
            </TouchableOpacity>
          </View>
          <Text style={styles.subtitle}>AI-Powered Traffic Intelligence</Text>
        </View>

        {/* Feature Cards */}
        <View style={styles.featuresContainer}>
          <View style={styles.featureCard}>
            <View style={styles.featureIconContainer}>
              <Ionicons name="speedometer-outline" size={24} color="#4C6FFF" />
            </View>
            <Text style={styles.featureTitle}>Live Traffic</Text>
            <Text style={styles.featureDescription}>Real-time gate status</Text>
          </View>

          <View style={styles.featureCard}>
            <View style={styles.featureIconContainer}>
              <Ionicons name="trending-up-outline" size={24} color="#10B981" />
            </View>
            <Text style={styles.featureTitle}>Predictions</Text>
            <Text style={styles.featureDescription}>5-30 min forecasts</Text>
          </View>

          <View style={styles.featureCard}>
            <View style={styles.featureIconContainer}>
              <Ionicons name="navigate-outline" size={24} color="#F59E0B" />
            </View>
            <Text style={styles.featureTitle}>Smart Routes</Text>
            <Text style={styles.featureDescription}>Optimal gate selection</Text>
          </View>
        </View>

        {/* Campuses Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Your Campuses</Text>
          <Text style={styles.sectionCount}>{campuses.length}</Text>
        </View>

        {campuses.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="business-outline" size={64} color="#9CA3AF" />
            <Text style={styles.emptyText}>No campuses available</Text>
            <TouchableOpacity style={styles.initButton} onPress={initializeDemoData}>
              <Text style={styles.initButtonText}>Initialize Demo Campus</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.campusList}>
            {campuses.map((campus) => (
              <TouchableOpacity
                key={campus._id}
                style={styles.campusCard}
                onPress={() => navigateToCampus(campus._id)}
                activeOpacity={0.7}
              >
                <View style={styles.campusCardLeft}>
                  <View style={styles.campusIconContainer}>
                    <Ionicons name="business" size={28} color="#4C6FFF" />
                  </View>
                  <View style={styles.campusInfo}>
                    <Text style={styles.campusName}>{campus.name}</Text>
                    <View style={styles.campusMetaRow}>
                      <Ionicons name="location-outline" size={14} color="#6B7280" />
                      <Text style={styles.campusLocation} numberOfLines={1}>
                        {campus.location.address || "Campus Location"}
                      </Text>
                    </View>
                    <View style={styles.campusMetaRow}>
                      <Ionicons name="enter-outline" size={14} color="#6B7280" />
                      <Text style={styles.campusMeta}>
                        {campus.total_gates} gates
                      </Text>
                    </View>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={24} color="#9CA3AF" />
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Info Banner */}
        <View style={styles.infoBanner}>
          <Ionicons name="information-circle" size={20} color="#4C6FFF" />
          <Text style={styles.infoBannerText}>
            Powered by AI predictions and real-time edge device data
          </Text>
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
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
    backgroundColor: "#FFFFFF",
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    ...Platform.select({
      ios: {
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  greeting: {
    fontSize: 14,
    color: "#6B7280",
    fontWeight: "500",
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#111827",
    marginTop: 4,
  },
  subtitle: {
    fontSize: 14,
    color: "#6B7280",
    marginTop: 4,
  },
  statsButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#EEF2FF",
    justifyContent: "center",
    alignItems: "center",
  },
  featuresContainer: {
    flexDirection: "row",
    paddingHorizontal: 20,
    marginTop: 24,
    gap: 12,
  },
  featureCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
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
  featureIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 4,
  },
  featureDescription: {
    fontSize: 12,
    color: "#6B7280",
    textAlign: "center",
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
  sectionCount: {
    fontSize: 14,
    fontWeight: "600",
    color: "#6B7280",
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 64,
    paddingHorizontal: 32,
  },
  emptyText: {
    fontSize: 16,
    color: "#6B7280",
    marginTop: 16,
    marginBottom: 24,
  },
  initButton: {
    backgroundColor: "#4C6FFF",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  initButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
  campusList: {
    paddingHorizontal: 20,
    gap: 12,
  },
  campusCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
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
  campusCardLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  campusIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: "#EEF2FF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  campusInfo: {
    flex: 1,
  },
  campusName: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 6,
  },
  campusMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },
  campusLocation: {
    fontSize: 13,
    color: "#6B7280",
    marginLeft: 4,
    flex: 1,
  },
  campusMeta: {
    fontSize: 13,
    color: "#6B7280",
    marginLeft: 4,
  },
  infoBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EEF2FF",
    marginHorizontal: 20,
    marginTop: 24,
    padding: 16,
    borderRadius: 12,
  },
  infoBannerText: {
    fontSize: 13,
    color: "#4C6FFF",
    marginLeft: 8,
    flex: 1,
    fontWeight: "500",
  },
});
