import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import mobileAds, {
  BannerAd,
  BannerAdSize,
  TestIds,
} from 'react-native-google-mobile-ads';

const TERM_OPTIONS = [15, 30] as const;
const DEMO_BANNER_UNIT_ID = __DEV__
  ? TestIds.BANNER
  : 'ca-app-pub-3940256099942544/6300978111';

type MortgageResult = {
  monthlyPayment: number;
  totalInterest: number;
  totalCost: number;
  firstYearInterest: number;
  firstYearPrincipal: number;
};

function formatCurrency(value: number | null): string {
  if (value === null || Number.isNaN(value)) {
    return '$0.00';
  }

  return `$${value.toFixed(2)}`;
}

function calculateMortgage(params: {
  downPayment: string;
  homePrice: string;
  interestRate: string;
  loanTerm: 15 | 30;
}): MortgageResult | null {
  const price = Number(params.homePrice);
  const down = Number(params.downPayment);
  const rate = Number(params.interestRate);

  if (
    !Number.isFinite(price) ||
    !Number.isFinite(down) ||
    !Number.isFinite(rate) ||
    price <= 0 ||
    down < 0 ||
    down >= price ||
    rate < 0
  ) {
    return null;
  }

  const principal = price - down;
  const months = params.loanTerm * 12;
  const monthlyRate = rate / 100 / 12;
  const monthlyPayment =
    monthlyRate === 0
      ? principal / months
      : (principal * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -months));

  let remainingBalance = principal;
  let totalInterest = 0;
  let firstYearInterest = 0;
  let firstYearPrincipal = 0;

  for (let month = 1; month <= months; month += 1) {
    const interestPayment = monthlyRate === 0 ? 0 : remainingBalance * monthlyRate;
    const principalPayment = monthlyPayment - interestPayment;
    remainingBalance = Math.max(0, remainingBalance - principalPayment);
    totalInterest += interestPayment;

    if (month <= 12) {
      firstYearInterest += interestPayment;
      firstYearPrincipal += principalPayment;
    }
  }

  const totalCost = principal + totalInterest;

  return {
    monthlyPayment,
    totalInterest,
    totalCost,
    firstYearInterest,
    firstYearPrincipal,
  };
}

type ChoiceButtonProps = {
  active: boolean;
  label: string;
  onPress: () => void;
};

function ChoiceButton({ active, label, onPress }: ChoiceButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.choiceButton,
        active && styles.choiceButtonActive,
        pressed && styles.choiceButtonPressed,
      ]}
    >
      <Text style={[styles.choiceButtonText, active && styles.choiceButtonTextActive]}>{label}</Text>
    </Pressable>
  );
}

type LabeledInputProps = {
  label: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  value: string;
};

function LabeledInput({ label, onChangeText, placeholder, value }: LabeledInputProps) {
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        keyboardType="decimal-pad"
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#64748B"
        selectionColor="#F97316"
        style={styles.input}
        value={value}
      />
    </View>
  );
}

export default function App() {
  const [homePrice, setHomePrice] = useState('');
  const [downPayment, setDownPayment] = useState('');
  const [interestRate, setInterestRate] = useState('');
  const [loanTerm, setLoanTerm] = useState<15 | 30>(30);

  useEffect(() => {
    mobileAds().initialize().catch(() => {
      // Keep the calculator working if ad services are unavailable.
    });
  }, []);

  const result = useMemo(
    () =>
      calculateMortgage({
        downPayment,
        homePrice,
        interestRate,
        loanTerm,
      }),
    [downPayment, homePrice, interestRate, loanTerm]
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <View style={styles.screen}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.heroCard}>
              <Text style={styles.kicker}>Home financing</Text>
              <Text style={styles.title}>Mortgage Calc Pro</Text>
              <Text style={styles.subtitle}>
                Estimate your monthly payment, total interest, total cost, and how the first year
                splits between principal and interest.
              </Text>
            </View>

            <View style={styles.card}>
              <LabeledInput
                label="Home Price"
                onChangeText={setHomePrice}
                placeholder="450000"
                value={homePrice}
              />
              <LabeledInput
                label="Down Payment"
                onChangeText={setDownPayment}
                placeholder="90000"
                value={downPayment}
              />
              <LabeledInput
                label="Interest Rate (%)"
                onChangeText={setInterestRate}
                placeholder="6.25"
                value={interestRate}
              />

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Loan Term</Text>
                <View style={styles.choiceRow}>
                  {TERM_OPTIONS.map((term) => (
                    <ChoiceButton
                      active={loanTerm === term}
                      key={term}
                      label={`${term} years`}
                      onPress={() => setLoanTerm(term)}
                    />
                  ))}
                </View>
              </View>
            </View>

            <View style={styles.resultsCard}>
              <Text style={styles.sectionTitle}>Loan Summary</Text>

              <View style={styles.metricTile}>
                <Text style={styles.metricLabel}>Monthly Payment</Text>
                <Text style={styles.metricValue}>{formatCurrency(result?.monthlyPayment ?? null)}</Text>
              </View>

              <View style={styles.metricRow}>
                <View style={styles.smallMetricTile}>
                  <Text style={styles.metricLabel}>Total Interest Paid</Text>
                  <Text style={styles.smallMetricValue}>
                    {formatCurrency(result?.totalInterest ?? null)}
                  </Text>
                </View>
                <View style={styles.smallMetricTile}>
                  <Text style={styles.metricLabel}>Total Cost</Text>
                  <Text style={styles.smallMetricValue}>{formatCurrency(result?.totalCost ?? null)}</Text>
                </View>
              </View>

              <View style={styles.breakdownCard}>
                <Text style={styles.breakdownTitle}>First-Year Amortization</Text>
                <View style={styles.breakdownRow}>
                  <Text style={styles.breakdownLabel}>Principal Paid</Text>
                  <Text style={styles.breakdownValue}>
                    {formatCurrency(result?.firstYearPrincipal ?? null)}
                  </Text>
                </View>
                <View style={styles.breakdownRow}>
                  <Text style={styles.breakdownLabel}>Interest Paid</Text>
                  <Text style={styles.breakdownValue}>
                    {formatCurrency(result?.firstYearInterest ?? null)}
                  </Text>
                </View>
              </View>

              <Text style={styles.helperText}>
                Enter a valid home price, down payment below the purchase price, and an annual rate
                to generate the estimate.
              </Text>
            </View>
          </ScrollView>

          <View style={styles.adContainer}>
            <Text style={styles.adLabel}>AdMob banner placeholder</Text>
            <BannerAd
              requestOptions={{ requestNonPersonalizedAdsOnly: true }}
              size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
              unitId={DEMO_BANNER_UNIT_ID}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  adContainer: {
    backgroundColor: '#0F172A',
    borderTopColor: '#1E293B',
    borderTopWidth: 1,
    gap: 10,
    paddingBottom: 12,
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  adLabel: {
    color: '#94A3B8',
    fontSize: 12,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  breakdownCard: {
    backgroundColor: '#1C1917',
    borderColor: '#431407',
    borderRadius: 20,
    borderWidth: 1,
    gap: 12,
    padding: 18,
  },
  breakdownLabel: {
    color: '#FDBA74',
    fontSize: 14,
  },
  breakdownRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  breakdownTitle: {
    color: '#FFEDD5',
    fontSize: 16,
    fontWeight: '700',
  },
  breakdownValue: {
    color: '#FFF7ED',
    fontSize: 18,
    fontWeight: '800',
  },
  card: {
    backgroundColor: '#111827',
    borderColor: '#1F2937',
    borderRadius: 24,
    borderWidth: 1,
    gap: 18,
    padding: 20,
  },
  choiceButton: {
    alignItems: 'center',
    backgroundColor: '#020617',
    borderColor: '#1F2937',
    borderRadius: 18,
    borderWidth: 1,
    flex: 1,
    paddingVertical: 14,
  },
  choiceButtonActive: {
    backgroundColor: '#431407',
    borderColor: '#F97316',
  },
  choiceButtonPressed: {
    opacity: 0.85,
  },
  choiceButtonText: {
    color: '#CBD5E1',
    fontSize: 15,
    fontWeight: '700',
  },
  choiceButtonTextActive: {
    color: '#FFEDD5',
  },
  choiceRow: {
    flexDirection: 'row',
    gap: 10,
  },
  flex: {
    flex: 1,
  },
  helperText: {
    color: '#94A3B8',
    fontSize: 13,
    lineHeight: 20,
  },
  heroCard: {
    backgroundColor: '#0F172A',
    borderColor: '#1E293B',
    borderRadius: 28,
    borderWidth: 1,
    gap: 10,
    padding: 24,
  },
  input: {
    backgroundColor: '#020617',
    borderColor: '#1F2937',
    borderRadius: 16,
    borderWidth: 1,
    color: '#F8FAFC',
    fontSize: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  inputGroup: {
    gap: 8,
  },
  inputLabel: {
    color: '#CBD5E1',
    fontSize: 14,
    fontWeight: '600',
  },
  kicker: {
    color: '#F97316',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  metricLabel: {
    color: '#94A3B8',
    fontSize: 14,
    marginBottom: 6,
  },
  metricRow: {
    flexDirection: 'row',
    gap: 12,
  },
  metricTile: {
    backgroundColor: '#020617',
    borderColor: '#1F2937',
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
  },
  metricValue: {
    color: '#F8FAFC',
    fontSize: 34,
    fontWeight: '800',
  },
  resultsCard: {
    backgroundColor: '#101826',
    borderColor: '#22314A',
    borderRadius: 24,
    borderWidth: 1,
    gap: 18,
    padding: 20,
  },
  safeArea: {
    backgroundColor: '#020617',
    flex: 1,
  },
  screen: {
    backgroundColor: '#020617',
    flex: 1,
  },
  scrollContent: {
    gap: 18,
    padding: 20,
    paddingBottom: 28,
  },
  sectionTitle: {
    color: '#F8FAFC',
    fontSize: 20,
    fontWeight: '700',
  },
  smallMetricTile: {
    backgroundColor: '#020617',
    borderColor: '#1F2937',
    borderRadius: 20,
    borderWidth: 1,
    flex: 1,
    padding: 18,
  },
  smallMetricValue: {
    color: '#F8FAFC',
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    color: '#94A3B8',
    fontSize: 15,
    lineHeight: 23,
  },
  title: {
    color: '#F8FAFC',
    fontSize: 30,
    fontWeight: '800',
    lineHeight: 36,
  },
});
