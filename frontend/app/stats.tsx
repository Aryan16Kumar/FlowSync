import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || "";

interface ImpactStats {
  total_time_saved: number;
  fuel_saved: number;
  co2_reduced: number;
  trips_optimized: number;
}

export default function Stats() {
  const router = useRouter();
  const [stats, setStats] = useState<ImpactStats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      const response = await fetch(`${API_URL}/api/stats/impact`);
      const data = await response.json();
      setStats(data);
    } catch (error) {
      console.error("Error fetching stats:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4C6FFF" />
          <Text style={styles.loadingText}>Loading impact stats...</Text>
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
            <Text style={styles.headerTitle}>Your Impact</Text>
            <Text style={styles.headerSubtitle}>Making a difference together</Text>
          </View>
          <View style={styles.placeholder} />
        </View>

        {/* Hero Card */}
        <View style={styles.heroCard}>
          <View style={styles.heroIcon}>
            <Ionicons name="leaf" size={48} color="#10B981" />
          </View>
          <Text style={styles.heroTitle}>Saving Time, Fuel & Planet</Text>
          <Text style={styles.heroSubtitle}>
            FlowSync helps you make smarter decisions that benefit everyone
          </Text>
        </View>

        {/* Stats Grid */}
        {stats && (
          <View style={styles.statsGrid}>
            {/* Time Saved */}
            <View style={[styles.statCard, styles.statCardLarge]}>
              <View style={[styles.statIconContainer, { backgroundColor: "#DBEAFE" }]}>
                <Ionicons name="time" size={32} color="#3B82F6" />
              </View>
              <Text style={styles.statValue}>{stats.total_time_saved}</Text>
              <Text style={styles.statUnit}>minutes saved</Text>
              <Text style={styles.statDescription}>
                That's {Math.floor(stats.total_time_saved / 60)} hours back in your life!
              </Text>
            </View>

            {/* Trips Optimized */}
            <View style={[styles.statCard, styles.statCardSmall]}>
              <View style={[styles.statIconContainer, { backgroundColor: "#F3E8FF" }]}>
                <Ionicons name="car" size={24} color="#8B5CF6" />
              </View>
              <Text style={styles.statValue}>{stats.trips_optimized}</Text>
              <Text style={styles.statUnit}>trips optimized</Text>
            </View>

            {/* Fuel Saved */}
            <View style={[styles.statCard, styles.statCardSmall]}>
              <View style={[styles.statIconContainer, { backgroundColor: "#FEF3C7" }]}>
                <Ionicons name="water" size={24} color="#F59E0B" />
              </View>
              <Text style={styles.statValue}>{stats.fuel_saved}</Text>
              <Text style={styles.statUnit}>liters fuel saved</Text>
            </View>

            {/* CO2 Reduced */}
            <View style={[styles.statCard, styles.statCardLarge]}>
              <View style={[styles.statIconContainer, { backgroundColor: "#D1FAE5" }]}>
                <Ionicons name="leaf" size={32} color="#10B981" />
              </View>
              <Text style={styles.statValue}>{stats.co2_reduced}</Text>
              <Text style={styles.statUnit}>kg CO₂ reduced</Text>
              <Text style={styles.statDescription}>
                Equivalent to planting {Math.floor(stats.co2_reduced / 20)} trees!
              </Text>
            </View>
          </View>
        )}

        {/* Info Cards */}
        <View style={styles.infoSection}>
          <Text style={styles.sectionTitle}>How We Calculate Impact</Text>
          
          <View style={styles.infoCard}>
            <View style={styles.infoIconContainer}>
              <Ionicons name="calculator-outline" size={20} color="#4C6FFF" />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>Time Savings</Text>
              <Text style={styles.infoText}>
                Based on smart routing recommendations and actual wait time reductions
              </Text>
            </View>
          </View>

          <View style={styles.infoCard}>
            <View style={styles.infoIconContainer}>
              <Ionicons name="water-outline" size={20} color="#F59E0B" />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>Fuel Efficiency</Text>
              <Text style={styles.infoText}>
                Average 0.5L per 10 minutes of idling avoided
              </Text>
            </View>
          </View>

          <View style={styles.infoCard}>
            <View style={styles.infoIconContainer}>
              <Ionicons name="leaf-outline" size={20} color="#10B981" />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>Carbon Footprint</Text>
              <Text style={styles.infoText}>
                2.3 kg CO₂ per liter of fuel saved
              </Text>
            </View>
          </View>
        </View>

        {/* CTA Banner */}
        <View style={styles.ctaBanner}>
          <View style={styles.ctaIcon}>
            <Ionicons name="people" size={28} color="#4C6FFF" />
          </View>
          <View style={styles.ctaContent}>
            <Text style={styles.ctaTitle}>Share FlowSync</Text>
            <Text style={styles.ctaText}>
              Help others save time and reduce emissions
            </Text>
          </View>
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
  placeholder: {
    width: 40,
  },
  heroCard: {
    backgroundColor: "#FFFFFF",
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 20,
    padding: 32,
    alignItems: "center",
    ...Platform.select({
      ios: {
        shadowColor: "#10B981",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  heroIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#D1FAE5",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 8,
    textAlign: "center",
  },
  heroSubtitle: {
    fontSize: 14,
    color: "#6B7280",
    textAlign: "center",
    lineHeight: 20,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 20,
    marginTop: 24,
    gap: 12,
  },
  statCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 20,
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
  statCardLarge: {
    width: "100%",
  },
  statCardSmall: {
    width: "48%",
  },
  statIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  statValue: {
    fontSize: 36,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 4,
  },
  statUnit: {
    fontSize: 14,
    fontWeight: "600",
    color: "#6B7280",
    marginBottom: 8,
  },
  statDescription: {
    fontSize: 13,
    color: "#9CA3AF",
    lineHeight: 18,
  },
  infoSection: {
    paddingHorizontal: 20,
    marginTop: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 16,
  },
  infoCard: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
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
  infoIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#111827",
    marginBottom: 4,
  },
  infoText: {
    fontSize: 13,
    color: "#6B7280",
    lineHeight: 18,
  },
  ctaBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EEF2FF",
    marginHorizontal: 20,
    marginTop: 24,
    padding: 20,
    borderRadius: 16,
  },
  ctaIcon: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 16,
  },
  ctaContent: {
    flex: 1,
  },
  ctaTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 4,
  },
  ctaText: {
    fontSize: 13,
    color: "#6B7280",
  },
});
