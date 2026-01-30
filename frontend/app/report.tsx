import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL || "";

export default function Report() {
  const router = useRouter();
  const [waitTime, setWaitTime] = useState("");
  const [feedback, setFeedback] = useState("");
  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const moods = [
    { id: "excellent", icon: "happy-outline", label: "Excellent", color: "#10B981" },
    { id: "good", icon: "thumbs-up-outline", label: "Good", color: "#3B82F6" },
    { id: "okay", icon: "remove-outline", label: "Okay", color: "#F59E0B" },
    { id: "poor", icon: "sad-outline", label: "Poor", color: "#EF4444" },
  ];

  const handleSubmit = async () => {
    if (!waitTime || parseInt(waitTime) < 0) {
      Alert.alert("Invalid Input", "Please enter a valid wait time");
      return;
    }

    setSubmitting(true);
    try {
      // For demo, use a placeholder gate_id
      // In a real app, you'd pass the actual gate_id
      const response = await fetch(`${API_URL}/api/reports/user`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gate_id: "demo_gate_id",
          actual_wait_time: parseInt(waitTime),
          feedback: `Mood: ${selectedMood || "N/A"}, Comment: ${feedback || "No comment"}`,
        }),
      });

      if (response.ok) {
        Alert.alert(
          "Thank You!",
          "Your feedback helps us improve predictions for everyone",
          [{ text: "OK", onPress: () => router.back() }]
        );
        setWaitTime("");
        setFeedback("");
        setSelectedMood(null);
      } else {
        throw new Error("Failed to submit");
      }
    } catch (error) {
      console.error("Error submitting report:", error);
      Alert.alert("Error", "Failed to submit report. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardAvoid}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <Ionicons name="chevron-back" size={24} color="#111827" />
            </TouchableOpacity>
            <View style={styles.headerCenter}>
              <Text style={styles.headerTitle}>Report Wait Time</Text>
              <Text style={styles.headerSubtitle}>Help improve predictions</Text>
            </View>
            <View style={styles.placeholder} />
          </View>

          {/* Info Banner */}
          <View style={styles.infoBanner}>
            <Ionicons name="information-circle" size={24} color="#4C6FFF" />
            <Text style={styles.infoBannerText}>
              Your feedback helps our AI learn and provide better predictions for everyone
            </Text>
          </View>

          {/* Wait Time Input */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Actual Wait Time</Text>
            <Text style={styles.sectionSubtitle}>How long did you actually wait?</Text>
            <View style={styles.inputContainer}>
              <TextInput
                style={styles.input}
                placeholder="Enter minutes"
                placeholderTextColor="#9CA3AF"
                keyboardType="number-pad"
                value={waitTime}
                onChangeText={setWaitTime}
              />
              <Text style={styles.inputLabel}>minutes</Text>
            </View>
          </View>

          {/* Mood Selection */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>How was your experience?</Text>
            <View style={styles.moodGrid}>
              {moods.map((mood) => (
                <TouchableOpacity
                  key={mood.id}
                  style={[
                    styles.moodCard,
                    selectedMood === mood.id && {
                      backgroundColor: mood.color + "20",
                      borderColor: mood.color,
                      borderWidth: 2,
                    },
                  ]}
                  onPress={() => setSelectedMood(mood.id)}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name={mood.icon as any}
                    size={32}
                    color={selectedMood === mood.id ? mood.color : "#6B7280"}
                  />
                  <Text
                    style={[
                      styles.moodLabel,
                      selectedMood === mood.id && { color: mood.color, fontWeight: "700" },
                    ]}
                  >
                    {mood.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Additional Feedback */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Additional Comments (Optional)</Text>
            <TextInput
              style={styles.textArea}
              placeholder="Any additional feedback..."
              placeholderTextColor="#9CA3AF"
              multiline
              numberOfLines={4}
              value={feedback}
              onChangeText={setFeedback}
              textAlignVertical="top"
            />
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={[styles.submitButton, submitting && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={submitting}
            activeOpacity={0.8}
          >
            {submitting ? (
              <Text style={styles.submitButtonText}>Submitting...</Text>
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
                <Text style={styles.submitButtonText}>Submit Report</Text>
              </>
            )}
          </TouchableOpacity>

          {/* Thank You Message */}
          <View style={styles.thankYouCard}>
            <Ionicons name="heart" size={24} color="#EF4444" />
            <Text style={styles.thankYouText}>
              Thank you for helping make FlowSync better for everyone!
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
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
  infoBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EEF2FF",
    marginHorizontal: 20,
    marginTop: 20,
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 13,
    color: "#4C6FFF",
    lineHeight: 18,
    fontWeight: "500",
  },
  section: {
    paddingHorizontal: 20,
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: "#6B7280",
    marginBottom: 16,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    paddingHorizontal: 20,
    borderWidth: 2,
    borderColor: "#E5E7EB",
  },
  input: {
    flex: 1,
    fontSize: 32,
    fontWeight: "700",
    color: "#111827",
    paddingVertical: 16,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#6B7280",
    marginLeft: 8,
  },
  moodGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  moodCard: {
    width: "48%",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 20,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#E5E7EB",
  },
  moodLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#6B7280",
    marginTop: 12,
  },
  textArea: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    fontSize: 14,
    color: "#111827",
    borderWidth: 2,
    borderColor: "#E5E7EB",
    minHeight: 120,
  },
  submitButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#4C6FFF",
    marginHorizontal: 20,
    marginTop: 32,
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
  submitButtonDisabled: {
    backgroundColor: "#9CA3AF",
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  thankYouCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FEE2E2",
    marginHorizontal: 20,
    marginTop: 24,
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  thankYouText: {
    flex: 1,
    fontSize: 13,
    color: "#DC2626",
    fontWeight: "500",
  },
});
