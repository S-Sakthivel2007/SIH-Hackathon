import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import { useRouter } from "expo-router";
import { ScreenContainer } from "@/src/components/ScreenContainer";
import { Header } from "@/src/components/Header";
import { Button } from "@/src/components/Button";
import { BookingDraftService } from "@/src/utils/bookingDraft";
import { useLanguage } from "@/src/contexts/LanguageContext";
import { colors, spacing, borderRadius } from "@/src/constants/theme";

export default function BookingDateScreen() {
  const router = useRouter();
  const { t } = useLanguage();

  const [selectedDate, setSelectedDate] = useState<string>("");
  const [dateList, setDateList] = useState<{ date: string; displayDay: string; displayMonth: string; dayName: string }[]>([]);

  useEffect(() => {
    const dates = [];
    const now = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date();
      d.setDate(now.getDate() + i);
      const isoDate = d.toISOString().split("T")[0];
      const dayNum = d.getDate().toString().padStart(2, "0");
      const monthName = d.toLocaleString("default", { month: "short" });
      const dayName = i === 0 ? "Today" : i === 1 ? "Tomorrow" : d.toLocaleString("default", { weekday: "short" });
      dates.push({
        date: isoDate,
        displayDay: dayNum,
        displayMonth: monthName,
        dayName,
      });
    }
    setDateList(dates);
    setSelectedDate(dates[0].date);
  }, []);

  const handleNext = async () => {
    if (!selectedDate) return;
    await BookingDraftService.updateDraft({ date: selectedDate });
    router.push("/booking/slot" as any);
  };

  return (
    <ScreenContainer scrollable={false}>
      <Header title="Step 2: Select Date" subtitle={t.booking.selectDateTitle} showBack />

      <View style={styles.cardList}>
        {dateList.map((item) => {
          const isSelected = item.date === selectedDate;
          return (
            <TouchableOpacity
              key={item.date}
              style={[styles.dateCard, isSelected && styles.dateCardSelected]}
              onPress={() => setSelectedDate(item.date)}
              activeOpacity={0.8}
            >
              <View style={[styles.calBox, isSelected && styles.calBoxSelected]}>
                <Text style={[styles.calMonth, isSelected && styles.calMonthSelected]}>
                  {item.displayMonth}
                </Text>
                <Text style={[styles.calDay, isSelected && styles.calDaySelected]}>
                  {item.displayDay}
                </Text>
              </View>

              <View style={styles.dateInfo}>
                <Text style={[styles.dayLabel, isSelected && styles.dayLabelSelected]}>
                  {item.dayName}
                </Text>
                <Text style={styles.fullDateStr}>{item.date}</Text>
              </View>

              <View style={[styles.radio, isSelected && styles.radioSelected]}>
                {isSelected && <View style={styles.radioDot} />}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={styles.footer}>
        <Button
          title={`${t.common.next}: Select Time Slot`}
          onPress={handleNext}
          disabled={!selectedDate}
          size="lg"
          icon="arrow-right"
          iconPosition="right"
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  cardList: {
    gap: spacing.sm,
    flex: 1,
  },
  dateCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 2,
    borderColor: colors.border,
  },
  dateCardSelected: {
    borderColor: colors.brandPrimary,
    backgroundColor: "#F4FAF0",
  },
  calBox: {
    width: 52,
    height: 52,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceSecondary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: spacing.md,
  },
  calBoxSelected: {
    backgroundColor: colors.brandPrimary,
  },
  calMonth: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.onSurfaceTertiary,
    textTransform: "uppercase",
  },
  calMonthSelected: {
    color: "#FFFFFF",
  },
  calDay: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.onSurface,
  },
  calDaySelected: {
    color: "#FFFFFF",
  },
  dateInfo: {
    flex: 1,
  },
  dayLabel: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.onSurface,
  },
  dayLabelSelected: {
    color: colors.brandPrimary,
  },
  fullDateStr: {
    fontSize: 13,
    color: colors.onSurfaceTertiary,
    marginTop: 2,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.border,
    justifyContent: "center",
    alignItems: "center",
  },
  radioSelected: {
    borderColor: colors.brandPrimary,
  },
  radioDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.brandPrimary,
  },
  footer: {
    paddingVertical: spacing.md,
  },
});