import { Ionicons } from '@expo/vector-icons';
import { useRouter } from "expo-router";
import { useState, useEffect } from "react";
import { FlatList, SafeAreaView, StyleSheet, Text, TouchableOpacity, View, ActivityIndicator } from "react-native";
import { fetchWithAuth } from './lib/api';
import * as SecureStore from 'expo-secure-store';

export default function Activities() {
  const router = useRouter();
  
  // State to track the active tab: "ALERTS" or "CHATS"
  const [activeTab, setActiveTab] = useState("ALERTS");
  const [alerts, setAlerts] = useState([]);
  const [chats, setChats] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        const robotId = await SecureStore.getItemAsync('ANEAR_ROBOT_ID');
        if (!robotId) {
          console.warn('No robot_id found in storage');
          setLoading(false);
          return;
        }

        const [alertsResp, chatsResp] = await Promise.all([
          fetchWithAuth(`/alerts/${robotId}`),
          fetchWithAuth(`/chats/${robotId}`)
        ]);

        if (alertsResp.ok) {
          const alertsData = await alertsResp.json();
          // Normalize API data to UI format
          setAlerts(alertsData.data.map(item => ({
            id: item.id.toString(),
            type: "DANGER",
            title: item.log_type,
            description: item.message,
            time: new Date(item.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
            date: new Date(item.created_at).toLocaleDateString(),
            severity: "high" // default for now
          })));
        }

        if (chatsResp.ok) {
          const chatsData = await chatsResp.json();
          setChats(chatsData.messages.map(item => ({
            id: item.id.toString(),
            type: "CHAT",
            title: item.speaker === "human" ? "Voice Interaction" : "LLM Response",
            description: item.message_text,
            time: new Date(item.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
            date: new Date(item.created_at).toLocaleDateString(),
            severity: "info"
          })));
        }
      } catch (err) {
        console.error("Error loading activities", err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const getSeverityStyle = (severity) => {
    switch (severity) {
      case "high": return { color: "#FF3B30", icon: "warning", bg: "#FFEBEA" };
      case "medium": return { color: "#FF9500", icon: "alert-circle", bg: "#FFF4E5" };
      case "info": return { color: "#34C759", icon: "chatbubbles", bg: "#EAF9EE" };
      case "low": return { color: "#5AC8FA", icon: "information-circle", bg: "#EEF8FF" };
      default: return { color: "#8E8E93", icon: "time", bg: "#F2F2F7" };
    }
  };

  // Filter the logs based on the currently selected tab (Alerts or Chats only)
  const getFilteredLogs = () => {
    if (activeTab === "ALERTS") return alerts;
    if (activeTab === "CHATS") return chats;
    return [];
  };

  const renderItem = ({ item }) => {
    const styleConfig = getSeverityStyle(item.severity);

    return (
      <View style={styles.card}>
        <View style={[styles.iconContainer, { backgroundColor: styleConfig.bg }]}>
          <Ionicons name={styleConfig.icon} size={28} color={styleConfig.color} />
        </View>
        
        <View style={styles.cardContent}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>{item.title}</Text>
            <Text style={styles.cardTime}>{item.time}</Text>
          </View>
          <Text style={styles.cardDesc}>{item.description}</Text>
          <Text style={styles.cardDate}>{item.date}</Text>
        </View>
      </View>
    );
  };

  // Helper component for rendering a single tab button
  const TabButton = ({ title, tabValue }) => {
    const isActive = activeTab === tabValue;
    return (
      <TouchableOpacity 
        style={[styles.tabButton, isActive && styles.tabButtonActive]} 
        onPress={() => setActiveTab(tabValue)}
        activeOpacity={0.7}
      >
        <Text style={[styles.tabText, isActive && styles.tabTextActive]}>
          {title}
        </Text>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* HEADER SECTION */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Activity Logs</Text>
          <View style={{ width: 24 }} /> 
        </View>

        {/* TAB CONTROLS - Now only 2 tabs */}
        <View style={styles.tabContainer}>
          <TabButton title="Alerts" tabValue="ALERTS" />
          <TabButton title="Chats" tabValue="CHATS" />
        </View>
      </View>

      {/* LIST SECTION */}
      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <ActivityIndicator size="large" color="#308eb3" />
        </View>
      ) : (
        <FlatList
          data={getFilteredLogs()}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          // Empty state in case a tab has no logs
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="folder-open-outline" size={48} color="#BDC3C7" />
              <Text style={styles.emptyText}>No logs found for this category.</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FA", 
  },
  header: {
    backgroundColor: "#308eb3", 
    paddingTop: 40,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    paddingBottom: 15,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#FFFFFF",
    letterSpacing: 1,
  },
  tabContainer: {
    flexDirection: "row",
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    marginHorizontal: 20,
    borderRadius: 12,
    padding: 4,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 10,
  },
  tabButtonActive: {
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#E0F7FA",
  },
  tabTextActive: {
    color: "#308eb3",
  },
  listContainer: {
    padding: 20,
    gap: 15, 
  },
  card: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  iconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  cardContent: {
    flex: 1,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 5,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#2C3E50",
  },
  cardTime: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#8E8E93",
  },
  cardDesc: {
    fontSize: 14,
    color: "#7F8C8D",
    lineHeight: 20,
    marginBottom: 8,
  },
  cardDate: {
    fontSize: 11,
    color: "#BDC3C7",
    fontWeight: "500",
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 50,
  },
  emptyText: {
    marginTop: 10,
    color: "#7F8C8D",
    fontSize: 15,
  }
});