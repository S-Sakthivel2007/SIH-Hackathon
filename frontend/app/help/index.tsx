import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ScreenContainer } from "@/src/components/ScreenContainer";
import { Header } from "@/src/components/Header";
import { Button } from "@/src/components/Button";
import { HelplineService } from "@/src/services/HelplineAndOtherServices";
import { useLanguage } from "@/src/contexts/LanguageContext";
import { colors, spacing, borderRadius } from "@/src/constants/theme";

export default function HelpScreen() {
  const { t, language } = useLanguage();
  const [helplineNumber, setHelplineNumber] = useState("+91 98765 43210");
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);

  useEffect(() => {
    HelplineService.getHelplineNumber().then(setHelplineNumber);
  }, []);

  const handleCall = async () => {
    await HelplineService.callHelpline();
  };

  const faqs = [
    {
      q: language === "ta" ? "கொள்முதல் நேரத்தை எவ்வாறு பதிவு செய்வது?" : language === "hi" ? "खरीद स्लॉट कैसे बुक करें?" : "How do I book a procurement slot?",
      a: language === "ta"
        ? "முகப்பு பக்கத்தில் 'கொள்முதல் பதிவு செய்' என்பதை அழுத்தி மையம், தேதி, நேரம், பயிர் மற்றும் அளவை தேர்வு செய்து உறுதிப்படுத்தவும்."
        : language === "hi"
        ? "होम स्क्रीन पर 'फसल खरीद बुक करें' दबाएं, केंद्र, तारीख, स्लॉट, फसल और मात्रा चुनें और पुष्टि करें।"
        : "Tap 'Book Procurement' on the Home dashboard, choose your nearest centre, preferred date, slot, crop, and quantity to get an instant verified token.",
    },
    {
      q: language === "ta" ? "டோக்கன் எவ்வாறு உருவாக்கப்படுகிறது?" : language === "hi" ? "टोकन कैसे उत्पन्न होता है?" : "How are procurement tokens assigned?",
      a: language === "ta"
        ? "டோக்கன்கள் நிலையத்தின் குறியீட்டுடன் தொடர்ச்சியாக தரவுத்தளத்தில் ஒதுக்கப்படுகின்றன (எ.கா: KOV-001, THJ-002)."
        : language === "hi"
        ? "टोकन केंद्र कोड के साथ सुरक्षित रूप से क्रमिक रूप से उत्पन्न होते हैं (उदा: KOV-001, THJ-002)।"
        : "Tokens are generated sequentially in PostgreSQL transactions with unique centre prefixes (e.g., KOV-001, THJ-002) ensuring zero collision.",
    },
    {
      q: language === "ta" ? "வரிசை காத்திருப்பு நேரம் எவ்வாறு கணக்கிடப்படுகிறது?" : language === "hi" ? "कतार प्रतीक्षा समय की गणना कैसे की जाती है?" : "How is live queue waiting time calculated?",
      a: language === "ta"
        ? "உங்களுக்கு முன்னால் உள்ள விவசாயிகளின் எண்ணிக்கை × சராசரி 15 நிமிடங்கள் என்ற அடிப்படையில் கணக்கிடப்படுகிறது."
        : language === "hi"
        ? "आपके आगे के किसानों की संख्या × 15 मिनट औसत प्रसंस्करण समय के आधार पर गणना की जाती है।"
        : "Queue waiting time is calculated as (Farmers Ahead × 15 mins average processing time) dynamically updated in real-time.",
    },
    {
      q: language === "ta" ? "குரல் உதவியாளரை எவ்வாறு பயன்படுத்துவது?" : language === "hi" ? "आवाज सहायक का उपयोग कैसे करें?" : "How do I use the multilingual Voice Assistant?",
      a: language === "ta"
        ? "குரல் உதவி பக்கத்தில் மைக் அல்லது வினாக்களை அழுத்தி உங்கள் டோக்கன் அல்லது வருகை நேரத்தை அறியலாம்."
        : language === "hi"
        ? "वॉइस सहायक टैब खोलें और अपने टोकन, कतार स्थिति या फसल बुकिंग के बारे में पूछने के लिए माइक दबाएं।"
        : "Open the Voice tab and speak or tap quick prompts in English, Tamil, or Hindi to query your real database token, queue position, or arrival slot.",
    },
  ];

  return (
    <ScreenContainer scrollable={false}>
      <Header title={t.help.title} showBack />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Helpline Hero Card */}
        <View style={styles.helplineCard}>
          <View style={styles.phoneCircle}>
            <MaterialCommunityIcons name="phone-in-talk" size={32} color="#FFFFFF" />
          </View>
          <Text style={styles.helplineTitle}>{t.help.helplineTitle}</Text>
          <Text style={styles.helplineSub}>{t.help.helplineSubtitle}</Text>
          <Text style={styles.numberDisplay}>{helplineNumber}</Text>

          <Button
            title={t.help.callButton}
            onPress={handleCall}
            icon="phone"
            size="lg"
            style={styles.callBtn}
          />
        </View>

        {/* Guidelines Section */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>{t.help.emergencyTitle}</Text>
          <View style={styles.bulletRow}>
            <MaterialCommunityIcons name="check-circle" size={18} color={colors.brandPrimary} />
            <Text style={styles.bulletText}>Bring your Farmer ID & Assigned Token number when visiting.</Text>
          </View>
          <View style={styles.bulletRow}>
            <MaterialCommunityIcons name="check-circle" size={18} color={colors.brandPrimary} />
            <Text style={styles.bulletText}>Arrive 10 minutes before your recommended arrival time.</Text>
          </View>
          <View style={styles.bulletRow}>
            <MaterialCommunityIcons name="check-circle" size={18} color={colors.brandPrimary} />
            <Text style={styles.bulletText}>Ensure grain moisture is within prescribed government limits.</Text>
          </View>
        </View>

        {/* FAQ Accordion */}
        <View style={styles.faqSection}>
          <Text style={styles.sectionTitle}>{t.help.faqTitle}</Text>
          {faqs.map((faq, idx) => {
            const isExpanded = expandedFaq === idx;
            return (
              <TouchableOpacity
                key={idx}
                style={styles.faqItem}
                onPress={() => setExpandedFaq(isExpanded ? null : idx)}
                activeOpacity={0.7}
              >
                <View style={styles.faqHeader}>
                  <Text style={styles.faqQ}>{faq.q}</Text>
                  <MaterialCommunityIcons
                    name={isExpanded ? "chevron-up" : "chevron-down"}
                    size={22}
                    color={colors.onSurfaceTertiary}
                  />
                </View>
                {isExpanded && <Text style={styles.faqA}>{faq.a}</Text>}
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingBottom: spacing["2xl"],
  },
  helplineCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.xl,
    alignItems: "center",
    borderWidth: 2,
    borderColor: colors.brandPrimary,
    marginBottom: spacing.lg,
    shadowColor: colors.brandPrimary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  phoneCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.brandPrimary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  helplineTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.onSurface,
    textAlign: "center",
  },
  helplineSub: {
    fontSize: 13,
    color: colors.onSurfaceTertiary,
    textAlign: "center",
    marginTop: 2,
    marginBottom: spacing.sm,
  },
  numberDisplay: {
    fontSize: 22,
    fontWeight: "800",
    color: colors.brandPrimary,
    marginBottom: spacing.md,
    letterSpacing: 1,
  },
  callBtn: {
    width: "100%",
  },
  sectionCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.onSurfaceSecondary,
    textTransform: "uppercase",
    marginBottom: spacing.xs,
  },
  bulletRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  bulletText: {
    fontSize: 13,
    color: colors.onSurface,
    flex: 1,
    lineHeight: 18,
  },
  faqSection: {
    gap: spacing.sm,
  },
  faqItem: {
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  faqHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  faqQ: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.onSurface,
    flex: 1,
    paddingRight: spacing.sm,
  },
  faqA: {
    fontSize: 13,
    color: colors.onSurfaceSecondary,
    marginTop: spacing.sm,
    lineHeight: 18,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
});