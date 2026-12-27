import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '../theme';

type Props = {
  /** Current step, 1-based */
  step: number;
  total?: number;
  /** One name per step, shown under the circles (e.g. Account · Verify · Profile) */
  labels?: string[];
};

/**
 * Sign-up progress: numbered circles joined by a line. Done steps get a check, the current one
 * is dark green with a soft ring, the next ones are outlined.
 */
export function StepBar({ step, total = 3, labels }: Props) {
  return (
    <View style={styles.wrap} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: total, now: step }}>
      {/* Lines between the circle centres (drawn first, circles cover their ends) */}
      {Array.from({ length: total - 1 }, (_, i) => (
        <View
          key={`line-${i}`}
          style={[
            styles.line,
            { left: `${((2 * i + 1) * 100) / (2 * total)}%` as const, width: `${100 / total}%` as const },
            i < step - 1 && styles.lineDone,
          ]}
        />
      ))}
      {Array.from({ length: total }, (_, i) => {
        const n = i + 1;
        const done = n < step;
        const current = n === step;
        return (
          <View key={n} style={styles.column}>
            <View style={[styles.circle, done && styles.circleDone, current && styles.circleCurrent]}>
              {done ? (
                <Ionicons name="checkmark" size={15} color="#FFFFFF" />
              ) : (
                <Text style={[styles.number, current && styles.numberCurrent]}>{n}</Text>
              )}
            </View>
            {labels?.[i] ? (
              <Text
                style={[styles.label, done && styles.labelDone, current && styles.labelCurrent]}
                numberOfLines={1}
              >
                {labels[i]}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const CIRCLE = 28;

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row' },
  line: { position: 'absolute', top: CIRCLE / 2 - 1.5, height: 3, borderRadius: 2, backgroundColor: colors.border },
  lineDone: { backgroundColor: colors.primary },
  column: { flex: 1, alignItems: 'center', gap: 6 },
  circle: {
    width: CIRCLE,
    height: CIRCLE,
    borderRadius: CIRCLE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.border,
  },
  circleDone: { backgroundColor: colors.primary, borderColor: colors.primary },
  circleCurrent: {
    backgroundColor: colors.primaryDark,
    borderColor: colors.primaryDark,
    boxShadow: '0 0 0 5px rgba(31,77,64,0.14)',
  },
  number: { fontFamily: fonts.bold, fontSize: 13, color: colors.muted },
  numberCurrent: { color: '#FFFFFF' },
  label: { fontFamily: fonts.medium, fontSize: 12, color: colors.muted, maxWidth: '96%' },
  labelDone: { color: colors.primary },
  labelCurrent: { fontFamily: fonts.bold, color: colors.primaryDark },
});
